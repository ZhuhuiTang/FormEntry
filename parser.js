const by = Object.fromEntries(fields.map((f) => [f.k, f])),
  groups = Array.from(new Set(fields.map((f) => f.g)));
const pad = (x) => String(x).padStart(2, '0');
const numRx = '(?:[0-9]+(?:[.][0-9]+)?|[零〇一二两三四五六七八九十百千]+)';
function num(s) {
  if (!s) return NaN;
  if (/^\d+(\.\d+)?$/.test(s)) return Number(s);
  const chars = Array.from(s.replaceAll('两', '二').replaceAll('〇', '零')),
    idx = (c) => '零一二三四五六七八九'.indexOf(c);
  if (!/[十百千]/.test(s)) return Number(chars.map(idx).join(''));
  let n = 0,
    prev = null;
  for (const c of chars) {
    let mul = { 十: 10, 百: 100, 千: 1000 }[c];
    if (mul) {
      n += (prev ?? 1) * mul;
      prev = null;
    } else prev = idx(c);
  }
  return n + (prev || 0);
}
function valCode(s) {
  return s.match(/^[0-9](?=[\u4e00-\u9fa5]|$)/)?.[0] ?? s;
}
function valid(f, v) {
  if (v === '') return true;
  if (f.o.length) return f.o.some((s) => valCode(s) === v);
  if (f.t === 'number') {
    if (!/^\d+(?:\.\d+)?$/.test(v) || !Number.isFinite(+v)) return false;
    if (['AD', 'AK', 'AA'].includes(f.k) && !Number.isInteger(+v)) return false;
    return +v <= ({ AA: 1440, AD: 999, AK: 999, P0807: 24 }[f.k] ?? 99999);
  }
  if (f.t === 'time') return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v);
  return v.length <= 600;
}
const symptoms = [
  ['心悸|心慌', 'DU', 'DV'],
  ['胸闷|胸口发闷', 'DW', 'DX'],
  ['胸痛|胸疼|胸口疼|胸口痛', 'EC', null],
];
function parse(text) {
  const map = {},
    missing = [];
  const rx = (s) => new RegExp(s.replaceAll('#', '(' + numRx + ')'));
  function put(k, v, q, why = '', source = 'direct') {
    if (!by[k]) return;
    v = v == null || Number.isNaN(v) ? '' : String(v);
    if (!valid(by[k], v)) {
      why = '数值或格式需要核对';
      v = '';
    }
    const prev = map[k];
    if (prev?.reason.includes('冲突')) {
      prev.q += ' ｜ ' + q;
      return;
    }
    if (prev && prev.v !== v) {
      if (!v && !why) return;
      if (prev.v || prev.reason.includes('冲突')) {
        why = '有冲突，请对照原文选择或留空';
        q = prev.q + ' ｜ ' + q;
        v = '';
      }
    }
    map[k] = { v, q, reason: why, source };
  }
  for (const sentence of text.split(/[。！？;；\n!]+/)) {
    let active = null;
    for (const q of sentence
      .split(/[，,]/)
      .map((t) => t.trim())
      .filter(Boolean)) {
      const a = q.replace(/\s+/g, '').replace(/[０-９]/g, (d) => String(d.charCodeAt(0) - 65248));
      let got = false,
        m;
      const ambiguous =
        /没问|未问|未提|不详|不记得|未确认|不清楚|有无|是否|不能确定|忘了|不确定|不是|并非|不知道|好像|曾经|以前|家族|父亲|母亲|并不|没有明显|不明显|可能|不排除|不严重|不算|不重|并没有|不太|不高|不低|未见|未发现|病史|没怎么/.test(
          a,
        );
      const range = rx('#(?:到|至|[-~～])#|[一二两三四五六七八九]{2}次').test(a);
      const send = (k, v, why = '', source = 'direct') => {
        got = true;
        put(k, ambiguous ? '' : v, q, ambiguous ? '原文含未问、否定或不确定表述，请核对' : why, source);
      };
      const clock = a.match(rx('#(点|:|：)(半|[0-9]{1,2}|[一二三四五六七八九十零]+分?)?'));
      if (clock) {
        const k = /清醒|最后醒|早上.*醒|晨.*醒|点醒/.test(a)
            ? 'AB'
            : /上床|就寝|入睡时间|准备睡/.test(a) && !/睡着/.test(a)
              ? 'Z'
              : '';
        if (k) {
          let h = num(clock[1]),
            min = clock[3] === '半' ? 30 : clock[3] ? num(clock[3].replace('分', '')) : 0;
          if (/晚|下午/.test(a) && h < 12 && !/凌晨|午夜/.test(a)) h += 12;
          if (/凌晨|午夜/.test(a) && h === 12) h = 0;
          const unclear =
            /差|一刻|左右|大约|将近|晚.*十二点|晚.*12点/.test(a) ||
            range ||
            a.match(/点|[:：](?=\d{1,2}(?!\d)(?![:：]))/g)?.length > 1 ||
            (h > 0 && h < 12 && k === 'Z' && !/晨|早|上午|凌晨/.test(a) && clock[2] === '点');
          send(k, unclear ? '' : pad(h) + ':' + pad(min), unclear ? '请确认24小时时刻' : '');
        }
      }
      if (/入睡|睡着|才睡/.test(a) && !/再入睡|半夜|醒后|实际睡眠|睡了/.test(a) && /分钟|小时/.test(a)) {
        const hm = a.match(rx('#个?(半)?小时(半)?')),
          mm = a.match(rx('#分钟'));
        let mins = hm ? 60 * num(hm[1]) + (hm[2] || hm[3] ? 30 : 0) : /半小时/.test(a) ? 30 : 0;
        mins += mm ? num(mm[1]) : 0;
        const unclear = range || /左右|大约|不到|以上|超过|没有|至少|不能|差不多|每周/.test(a);
        send('AA', unclear || (!hm && !mm && !mins) ? '' : mins, unclear ? '请核对具体分钟数' : '');
      }
      if (/睡了|实际睡眠|实睡|自报睡眠/.test(a) && !range && (m = a.match(rx('#个?(半)?小时(半)?'))))
        send('P0807', num(m[1]) + (m[2] || m[3]?.length ? 0.5 : 0));
      for (const [k, r] of [
        ['AD', '夜醒|中间醒来|中间醒|半夜醒|夜间醒来|夜间醒|夜里醒'],
        ['AK', '起夜|夜尿|上厕所'],
      ]) {
        if (!new RegExp(r).test(a)) continue;
        const n = a.match(rx('(?:' + r + ')(?:了|次数为?|有)?#次')) || a.match(rx('#次(?:是)?(?:' + r + ')'));
        const zero = new RegExp('(?:没有|无|从不|没)(?:' + r + ')').test(a);
        send(k, zero ? 0 : n && !range ? num(n[1]) : '', range ? '次数是范围，请核对' : '');
      }
      const matched = symptoms.filter((s) => new RegExp(s[0]).test(a));
      if (matched.length > 1) {
        if (/^(没有|无|否认)[^但]+$|(?:均无|都没有|和胸痛没有)$/.test(a) && !ambiguous)
          matched.forEach((s) => send(s[1], 0));
        active = null;
      } else {
        if (matched.length === 1) active = matched[0];
        else if (
          !/^(?:可忍|严重|发作|出现|程度|强度|频次|频率|很轻|非常|比较|偶尔|能忍|可以忍|经常|有时|轻度|中度|重度|每周|每天)/.test(
            a,
          )
        )
          active = null;
        if (active) {
          const [s, i, j] = active;
          const neg = new RegExp('(?:没有|无|否认|从不|没)(?:' + s + ')|(?:' + s + ')(?:没有|为无|无$)').test(
            a,
          );
          const strength = a.match(
            /(?:强度|程度|症状)(?:为|是|比较)?(?:非常|很)?([0-3轻中重无])|严重|强烈|轻度|中等|中度|重度|很轻微|轻微/,
          );
          const freq = a.match(
            /(?:频率|频次|频度|发作)(?:为|是|比较|很|较)?([高低中少多无0-3]|一般)|频繁|高频|低频|经常|常有|偶尔|有时|很少|每天|每周/,
          );
          if (neg || ambiguous) {
            send(ambiguous && /频次|频率/.test(a) ? j : i, neg ? 0 : '');
            active = null;
          } else {
            if (strength) {
              const st = strength[1] ?? strength[0][0];
              send(
                i,
                /[重严强]/.test(st) ? 3 : /中/.test(st) ? 2 : /[轻很]/.test(st) ? 1 : st === '无' ? 0 : st,
              );
            } else if (matched.length && !map[i]?.v) send(i, '', '只提到症状，未明确程度');
            if (freq) {
              const ft = freq[1] || freq[0];
              send(
                j,
                /^(高|多|频繁|高频)$/.test(ft)
                  ? 3
                  : /^(低|低频)$/.test(ft)
                    ? 1
                    : /^(中|一般)$/.test(ft)
                      ? 2
                      : ft === '无'
                        ? 0
                        : /^[0-3]$/.test(ft)
                          ? ft
                          : '',
                '偶尔|有时|很少|每天|每周|经常|常有|少'.split('|').includes(ft) ? '频次分档需人工确认' : '',
              );
            }
            if (/能忍|可忍|可以忍/.test(a)) send(i, '', '口语程度需确认');
          }
        }
      }
      if (!got) missing.push(q);
    }
  }
  derive(map);
  return { map, missing };
}
function derive(map) {
  const v = (k) => map[k]?.v ?? '';
  delete map.ML;
  delete map.PB;
  if (v('AA') !== '' && valid(by.AA, v('AA'))) {
    let n = +v('AA');
    map.ML = {
      v: String(n >= 60 ? 3 : n > 30 ? 2 : n > 15 ? 1 : 0),
      q: n + ' 分钟',
      source: 'calc',
      reason: '',
    };
    if (v('Z') && v('AB') && ['Z', 'AB'].every((k) => valid(by[k], v(k)))) {
      const min = (s) => +s.slice(0, 2) * 60 + +s.slice(3);
      const diff = (min(v('AB')) - min(v('Z')) + 1440) % 1440;
      const awakes = Math.max(+v('AD'), +v('AK'));
      const estimate = diff - Math.min(n, 60) - awakes * 15;
      const warn =
        !diff || diff < n || estimate <= 0
          ? '请核对起止时刻和扣减量'
          : ['AD', 'AK'].some((k) => map[k] && !map[k].v) || (+v('AK') > +v('AD') && v('AD') !== '')
            ? '夜醒和起夜次数须核对'
            : '';
      map.PB = {
        v: warn ? '' : String(+(estimate / 60).toFixed(2)),
        q: '卧床 ' + diff + ' 分钟',
        source: 'calc',
        reason: warn,
        note:
          '卧床 ' +
          diff +
          ' 分钟 − 入睡扣减 ' +
          Math.min(n, 60) +
          ' 分钟 − 夜醒扣减 ' +
          awakes * 15 +
          ' 分钟。' +
          (!v('AD') && !v('AK')
            ? '未提供夜醒次数，暂未扣除。'
            : '夜醒与起夜按较大次数试算，每次扣 15 分钟。') +
          '这是研究估计，不覆盖自报时长。',
      };
    }
  }
}
