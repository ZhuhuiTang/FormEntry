// Both transcripts are fictional. The Mandarin strings are parsed locally.
// English translations are curated display text aligned to the source phrases.
const $ = (id) => document.getElementById(id);
const icon = (id, n = 17) =>
  `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[id]}</svg>`;
const cases = [
  [
    ['Z', '晚上十点上床', 'I go to bed at 10 pm'],
    ['AB', '早上六点清醒', 'and wake up at 6 am.'],
    ['AA', '入睡需要60分钟', 'It takes me 60 minutes to fall asleep.'],
    ['DU', '近期有心悸，程度严重', 'Lately I’ve had severe palpitations.'],
    ['DV', '发作频率高', 'They happen frequently.'],
    ['DX', '偶尔胸闷', 'I occasionally feel tightness in my chest.'],
    ['DW', '程度轻', 'It’s mild.'],
    ['EC', '没有胸痛', 'I have no chest pain.'],
  ],
  [
    ['Z', '晚上十一点上床', 'I go to bed at 11 pm'],
    ['AB', '早上七点清醒', 'and wake up at 7 am.'],
    ['AA', '入睡需要半小时', 'It takes me half an hour to fall asleep.'],
    ['AD', '夜醒两次', 'I wake up twice during the night.'],
    ['AK', '其中一次起夜', 'One of those times is to use the bathroom.'],
    ['P0807', '实际睡了六个半小时', 'I sleep six and a half hours in total.'],
  ],
];
const enNames = {
  Z: 'Bedtime',
  AB: 'Final wake time',
  AA: 'Time to fall asleep',
  ML: 'Sleep latency score',
  PB: 'Estimated sleep',
  DU: 'Palpitations · severity',
  DV: 'Palpitations · frequency',
  DW: 'Chest tightness · severity',
  DX: 'Chest tightness · frequency',
  EC: 'Chest pain · severity',
  AD: 'Night awakenings',
  AK: 'Bathroom trips',
  P0807: 'Reported sleep',
};
const quotes = {
  Z: ['10 pm', '11 pm'],
  AB: ['6 am', '7 am'],
  AA: ['60 minutes', 'half an hour'],
  DU: ['severe'],
  DV: ['frequently'],
  DW: ['mild'],
  DX: ['occasionally'],
  EC: ['no chest pain'],
  AD: ['', 'twice'],
  AK: ['', 'One of those times'],
  P0807: ['', 'six and a half hours'],
};
let zh = false,
  original = false,
  which = 0;
const tr = (a, b) => (zh ? b : a);
function init(i) {
  const text = cases[i].map((t) => t[1]).join('，') + '。';
  const data = parse(text);
  if (data.missing.length || cases[i].some((t) => !data.map[t[0]]))
    throw Error('Transcript alignment failed');
  return { map: data.map, decision: 'pending', active: 'AA', initial: data.map.AA.v };
}
const sessions = [init(0), init(1)];
const current = () => sessions[which];
const nameFor = (k) => (zh ? by[k].n : enNames[k]);
const tag = (k) => (k === 'P0807' ? 'Q4' : k);
const state = (k) =>
  k === 'DX'
    ? current().decision === 'pending'
      ? 'review'
      : current().decision === 'skip'
        ? 'skip'
        : 'manual'
    : current().map[k].source;
function status(k) {
  const st = state(k);
  return {
    review: ['warn', 'circle-alert', tr('Review', '待核对')],
    skip: ['manual', 'minus', tr('Left blank', '已留空')],
    manual: ['manual', 'pencil', tr('Reviewed', '已核对')],
    calc: ['auto', 'calculator', tr('Derived', '规则推导')],
    direct: ['', 'circle-check', tr('Extracted', '原文提取')],
  }[st];
}
function grade(k, v) {
  if (!v) return '—';
  if (['Z', 'AB'].includes(k)) return v;
  if (k === 'PB' || k === 'P0807') return v + tr(' h', ' 小时');
  if (k === 'AD' || k === 'AK') return v + tr('', ' 次');
  if (k === 'AA') return v + tr(' min', ' 分钟');
  const freq = ['DX', 'DV'].includes(k);
  const label = zh
    ? by[k].o[+v].slice(1)
    : (freq ? ['None', 'Low', 'Medium', 'High'] : ['None', 'Mild', 'Moderate', 'Severe'])[+v];
  return v + ' · ' + label;
}
function evidence(k) {
  const { map } = current();
  if (k === 'ML') return grade('AA', map.AA.v);
  if (k === 'PB') return tr('8 h in bed', '卧床 8 小时');
  return zh ? map[k].q : quotes[k][which];
}
function reason(k) {
  const { map } = current(),
    n = +map.AA.v;
  if (k === 'PB')
    return tr(
      `8 h in bed − ${n} min to fall asleep − ${which ? 30 : 0} min awake = ${map.PB.v} h. ${which ? 'The bathroom trip is one of the two awakenings. This project subtracts 15 minutes per awakening.' : 'The transcript gives no count of awakenings. This estimate omits that deduction.'} This is a project estimate.${which ? ' The reported 6.5 hours stay in a separate field.' : ''}`,
      map.PB.note,
    );
  if (k === 'ML')
    return (
      tr('Project coding for time to fall asleep (minutes)', '项目入睡需时分档（分钟）') +
      ' · 0–15 → 0, 16–30 → 1, 31–59 → 2, ≥60 → 3.'
    );
  if (k === 'DX' && current().decision === 'skip')
    return tr(
      'Left blank after review. The phrase alone does not specify a code.',
      '核对后留空，原话未指定分档。',
    );
  if (k === 'DX')
    return current().decision === 'ask'
      ? tr(
          'In this simulated follow-up, the participant selects “low” for frequency.',
          '模拟追问后，受访者选择了“低频”。',
        )
      : tr(
          '“Occasionally” has no fixed frequency code in this project.',
          '该项目没有将“偶尔”固定换算成某一频次。',
        );
  if (k === 'AA' && state(k) === 'manual')
    return tr(
      'Manual correction for this demo. The original transcript stays unchanged.',
      '本次为演示手动修改，保留原始口述。',
    );
  return tr('This value comes from the interview transcript.', '该值来自访谈原文。');
}
function mark(k) {
  current().active = k;
  const related = k === 'ML' ? ['AA'] : k === 'PB' ? ['Z', 'AB', 'AA', 'AD', 'AK'] : [k];
  document
    .querySelectorAll('[data-phrase]')
    .forEach((el) => el.classList.toggle('lit', related.includes(el.dataset.phrase)));
  document
    .querySelectorAll('[data-row]')
    .forEach((el) => el.classList.toggle('activeRow', el.dataset.row === k));
  $('live').textContent = nameFor(k) + ' ' + grade(k, current().map[k].v);
}
function info(title, content) {
  $('infoBody').innerHTML =
    `<div class="line"><h2>${title}</h2><button class="flat icon" data-act="close" aria-label="${tr('Close', '关闭')}">${icon('x')}</button></div>${content}`;
  $('explain').showModal();
}
function details(k) {
  mark(k);
  const line = cases[which].find((row) => row[0] === k);
  info(
    nameFor(k),
    `<strong>${grade(k, current().map[k].v)}</strong>${line ? `<blockquote>${line[zh ? 1 : 2]}</blockquote>` : ''}<p>${reason(k)}</p>`,
  );
}
function phrase(k, cn, en) {
  return `<button class="phrase" data-phrase="${k}">${original ? cn + (['AB', 'AA', 'DV', 'DW', 'EC', 'AK', 'P0807'].includes(k) ? '。' : '，') : en}</button>`;
}
function transcript() {
  const part = cases[which].map((t) => phrase(...t)),
    space = original ? '' : ' ';
  return [part.slice(0, 3), part.slice(3)].map((v) => '<p>' + v.join(space) + '</p>').join('');
}
function segments(a, b, id, on) {
  return `<div class="seg"><button data-act="${id}0" aria-pressed="${!on}">${a}</button><button data-act="${id}1" aria-pressed="${on}">${b}</button></div>`;
}
function action(id, label, style = '', symbol = '') {
  return `<button class="${style}" data-act="${id}">${symbol ? icon(symbol, 16) : ''}${label}</button>`;
}
function decisionBox() {
  const { decision, map } = current();
  if (which)
    return `<article class="panel note"><h2>${icon('moon')}${tr('Two answers worth keeping', '同时保留两种睡眠时长')}</h2><div class="compare"><div>${tr('Self-reported', '本人自报')}<strong>${grade('P0807', map.P0807.v)}</strong></div><div>${tr('Estimated', '项目估计')}<strong>${grade('PB', map.PB.v)}</strong></div></div><p>${tr('One awakening included a bathroom trip. Counting the trip again would shorten the estimate by another 15 minutes.', '两次夜醒已包含一次起夜，再扣一次将少算 15 分钟。')}</p>${action('formula', tr('View calculation', '查看计算过程'), 'flat small', 'calculator')}</article>`;
  const open = decision === 'pending';
  return `<article class="panel note ${open ? 'need' : 'resolved'}"><h2>${icon(open ? 'circle-alert' : 'circle-check', 19)}${open ? tr('Frequency needs review', '频次需要人工判断') : tr('Review complete', '已完成核对')}</h2>
 <p>${open ? tr('How often does chest tightness occur? “Occasionally” is too vague to assign a frequency code.', '胸闷多久发作一次？仅凭“偶尔”无法确定频次等级。') : decision === 'skip' ? tr('Frequency was left blank. The original wording is preserved.', '频次已留空，原话仍保留。') : reason('DX')}</p>
 <div class="buttons">${open ? action('ask', tr('Simulate follow-up', '模拟追问'), 'primary small', 'arrow-right') + action('skip', tr('Leave blank', '确认留空'), 'small') : action('undo', tr('Revisit decision', '重新核对'), 'small', 'rotate-ccw')}</div></article>`;
}
function row(k) {
  const { map } = current(),
    d = map[k],
    [color, symbol, label] = status(k);
  const value =
    k === 'AA'
      ? `<select id="latency" aria-label="${nameFor(k)}">${[15, 30, 45, 60].map((n) => `<option ${+d.v === n ? 'selected' : ''} value="${n}">${grade(k, '' + n)}</option>`).join('')}</select>`
      : grade(k, d.v);
  return `<div class="dgrid data ${color}" data-row="${k}"><div class="field"><button data-detail="${k}">${nameFor(k)} <small>${tag(k)}</small></button></div><button class="why" data-proof="${k}">${evidence(k)}</button><div class="result">${value}</div><button data-detail="${k}" class="flat badge ${color}">${icon(symbol, 14)}${label}</button></div>`;
}
function group(title, symbol, keys) {
  return `<div class="gtitle">${icon(symbol)} ${title}</div>` + keys.map(row).join('');
}
function draw() {
  document.documentElement.lang = zh ? 'zh-CN' : 'en';
  document.title = 'FormEntry · ' + tr('Questionnaire review', '问卷核对');
  $('language').innerHTML =
    `<span class="mode">${icon('flask-conical', 16)} ${tr('Synthetic data', '模拟数据')}</span>` +
    segments('EN', '中文', 'lang', zh);
  $('tabs').innerHTML =
    action('workspace', tr('Interactive demo', '交互演示'), 'current', 'panels-top-left') +
    action('help', tr('How it works', '工作原理'), '', 'book-open');
  $('heading').innerHTML =
    `<div><h1>${tr('Questionnaire review', '问卷核对')}</h1><p>${tr('Trace each field back to a Mandarin interview before exporting to Excel.', '核对中文口述和字段之间的对应关系，再导出 Excel。')}</p></div><div class="inline"><select id="case" aria-label="${tr('Select case', '选择案例')}"><option value="0">${tr('01   Sleep & symptoms', '01   睡眠与心胸')}</option><option value="1">${tr('02   Night awakenings', '02   夜醒与起夜')}</option></select>${action('reset', tr('Reset', '重置'), '', 'rotate-ccw')}</div>`;
  $('case').value = which;
  $('left').innerHTML =
    `<article class="panel"><div class="line"><h2>${icon('audio-lines', 20)} ${tr('Transcript', '口述原文')}</h2>${segments(tr('English', '英译'), tr('Mandarin', '中文'), 'text', original)}</div>
 <div class="passage" lang="${original ? 'zh-CN' : 'en'}">${transcript()}</div><div class="tip">${icon('mouse-pointer-click')}${tr('Select a phrase to find its field.', '点选语句，定位对应字段。')}</div></article>${decisionBox()}
 <div class="tip try">${icon('pencil')}<span>${tr('Try changing <b>Time to fall asleep</b> to ' + (which ? 60 : 30) + ' min. Watch the score and estimated sleep update together.', '试试将<b>入睡需时</b>改成' + (which ? 60 : 30) + '分钟，观察分级和估计睡眠时长如何联动。')}</span></div>`;
  const waiting = !which && current().decision === 'pending';
  $('structured').innerHTML =
    `<div class="boxHead line"><h2>${icon('clipboard-list', 19)} ${tr('Structured fields', '结构化字段')} <span class="counter">${Object.keys(current().map).length}</span></h2>${action('mapping', tr('Field guide', '字段说明'), 'flat small', 'book-open-text')}</div>
 <div class="dgrid labels"><span>${tr('Field', '字段')}</span><span>${tr('Evidence', '依据')}</span><span>${tr('Value', '数值')}</span><span>${tr('Source', '来源')}</span></div>
 ${group(tr('Sleep', '睡眠'), 'moon', which ? ['Z', 'AB', 'AA', 'AD', 'AK', 'ML', 'PB', 'P0807'] : ['Z', 'AB', 'AA', 'ML', 'PB'])}
 ${which ? '' : group(tr('Chest symptoms', '心胸症状'), 'heart-pulse', ['DU', 'DV', 'DW', 'DX', 'EC'])}
 <div class="endline line"><span class="${waiting ? 'alert' : ''}">${icon(waiting ? 'circle-alert' : 'circle-check', 16)} ${waiting ? tr('1 field needs review', '1 项待核对') : tr('Ready to export', '可以导出')}</span>${action('export', tr('Export example', '导出模拟案例'), 'primary', 'download')}</div>`;
  $('caption').innerHTML =
    `<span>${icon('shield-check', 15)} ${tr('Fictional cases · Local rules · English translations provided for this demo', '虚构案例 · 本地规则 · 英文译文仅供演示')}</span><span>FormEntry v0.5.1</span>`;
  mark(current().active);
}

function exportDemo() {
  if (which === 0 && current().decision === 'pending') {
    info(tr('Review chest tightness first', '请先核对胸闷频次'), decisionBox());
    return;
  }
  const keys = [...document.querySelectorAll('[data-row]')].map((el) => el.dataset.row);
  const { map } = current(),
    id = 'DEMO-0' + (which + 1);
  const book = makeSheets([
    [
      tr('Example', '模拟结果'),
      [
        [tr('Synthetic case', '模拟案例'), ...keys.map((k) => nameFor(k) + ' (' + tag(k) + ')')],
        [id, ...keys.map((k) => (map[k].v === '' || ['Z', 'AB'].includes(k) ? map[k].v : +map[k].v))],
      ],
    ],
    [
      tr('Evidence', '核对明细'),
      [
        [
          tr('Synthetic case', '模拟案例'),
          tr('Field', '字段'),
          tr('Code', '编号'),
          tr('Value', '值'),
          tr('Source', '来源'),
          tr('Evidence', '依据'),
          tr('Source phrase', '原文片段'),
          tr('Review note', '核对说明'),
        ],
        ...keys.map((k) => [
          id,
          nameFor(k),
          tag(k),
          grade(k, map[k].v),
          status(k)[2],
          evidence(k),
          cases[which].find((t) => t[0] === k)?.[zh ? 1 : 2] ?? '',
          reason(k),
        ]),
      ],
    ],
  ]);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(book);
  a.download = 'FormEntry_' + id + (zh ? '_ZH' : '_EN') + '.xlsx';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function guide() {
  info(
    tr('Field guide', '字段说明'),
    '<p>' +
      tr(
        'Letters identify columns in the study workbook. Q4 is a separate self-report item.',
        '字母对应研究表的列号。Q4 是独立的自报时长。',
      ) +
      '</p>' +
      [
        [
          'direct',
          tr('Extracted', '原文提取'),
          tr(
            'Local rules link Mandarin phrases to values. Select any field to see its evidence.',
            '本地规则将中文口述关联到字段。点击字段可查看依据。',
          ),
        ],
        ['calc', tr('Derived', '规则推导'), reason('ML') + ' ' + reason('PB')],
        [
          'manual',
          tr('Reviewed', '人工核对'),
          tr(
            'A reviewer can correct sleep latency, request clarification or preserve a missing value.',
            '人工可修改入睡需时、追问或保留缺失。',
          ),
        ],
      ]
        .map((x) => '<p><b>' + x[1] + '</b><br>' + x[2] + '</p>')
        .join(''),
  );
}
function how() {
  info(
    tr('How FormEntry works', '工作原理'),
    tr(
      '<p>Research staff often need to transfer spoken answers into a spreadsheet. FormEntry links each value to the words or project rule behind it.</p><p><b>1 · Inspect the source</b><br>Local rules parse two fictional Mandarin transcripts. Switch languages to compare the original with a prepared translation.</p><p><b>2 · Check the interpretation</b><br>Change the time to fall asleep. Choose whether to ask for clarification or leave a vague answer blank.</p><p><b>3 · Export the case</b><br>The example workbook keeps field values and review notes on separate sheets. This demo accepts no recordings or private records.</p>',
      '<p>FormEntry 帮助研究者把口述答案转入电子表格，并保留每个值对应的原话或推导规则。</p><p>① 点选两组虚构口述，查看本地规则对中文原文的提取结果。英文为预先整理的翻译。</p><p>② 修改入睡需时，查看推导联动。对模糊回答可以模拟追问或确认留空。</p><p>③ 导出有结果和核对明细的模拟表格。演示页不接收录音或个人记录。</p>',
    ),
  );
}
document.addEventListener('change', (e) => {
  if (e.target.id === 'case') {
    which = +e.target.value;
    draw();
    $('case').focus({ preventScroll: true });
  }
  if (e.target.id === 'latency') {
    const s = current();
    s.map.AA.v = e.target.value;
    s.map.AA.source = s.initial === s.map.AA.v ? 'direct' : 'manual';
    derive(s.map);
    s.active = 'AA';
    draw();
    $('latency').focus({ preventScroll: true });
    $('live').textContent = reason('PB');
  }
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { act, phrase, proof, detail } = b.dataset;
  if (detail) return details(detail);
  if (phrase || proof) {
    const k = phrase || proof;
    if (['ML', 'PB'].includes(k)) return details(k);
    mark(k);
    if (matchMedia('(max-width: 930px)').matches)
      document
        .querySelector(phrase ? '[data-row="' + k + '"]' : '[data-phrase="' + k + '"]')
        ?.scrollIntoView({ block: 'center' });
    return;
  }
  if (!act) return;
  if (act === 'close') return $('explain').close();
  if (act === 'workspace') return window.scrollTo(0, 0);
  if (act === 'mapping') return guide();
  if (act === 'help') return how();
  if (act === 'formula') return details('PB');
  if (act === 'export') return exportDemo();
  if (act.startsWith('lang')) original = zh = act === 'lang1';
  if (act.startsWith('text')) original = act === 'text1';
  if (act === 'reset') sessions[which] = init(which);
  if (['skip', 'ask', 'undo'].includes(act)) {
    $('explain').close();
    const s = current();
    s.active = 'DX';
    s.decision = act === 'undo' ? 'pending' : act;
    s.map.DX.v = act === 'ask' ? '1' : '';
  }
  draw();
});
draw();
