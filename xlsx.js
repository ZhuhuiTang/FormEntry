function makeSheets(pages) {
  const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
    rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
    pack = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const xml = (v) =>
    String(v)
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const letter = (n) =>
    n ? letter(Math.floor((n - 1) / 26)) + String.fromCharCode(65 + ((n - 1) % 26)) : '';
  const files = {},
    write = (file, s) =>
      (files[file] = fflate.strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + s));
  write(
    '[Content_Types].xml',
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${pages.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
  );
  write(
    '_rels/.rels',
    `<Relationships xmlns="${pack}"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  );
  write(
    'xl/workbook.xml',
    `<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets>${pages.map(([n], i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
  );
  write(
    'xl/_rels/workbook.xml.rels',
    `<Relationships xmlns="${pack}">${pages.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId4" Type="${rel}/styles" Target="styles.xml"/></Relationships>`,
  );
  write(
    'xl/styles.xml',
    `<styleSheet xmlns="${ns}"><fonts count="2"><font><sz val="11"/><name val="Microsoft YaHei"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Microsoft YaHei"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF453FA7"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
  );
  pages.forEach(([name, data], i) => {
    const cols = Array.from(
      { length: data[0].length },
      (_, j) =>
        `<col min="${j + 1}" max="${j + 1}" width="${i === 1 && j >= 6 ? 52 : i === 2 && !data[0][j] ? 5 : j === 0 ? 22 : 26}"${i === 2 && !data[0][j] ? ' hidden="1"' : ''} customWidth="1"/>`,
    ).join('');
    const rows = data
      .map(
        (row, y) =>
          `<row r="${y + 1}" ht="${y ? (i === 1 ? 46 : 28) : 41}" customHeight="1">${row.map((v, x) => (v == null || v === '' ? '' : `<c r="${letter(x + 1)}${y + 1}" s="${y ? 0 : 1}" ${typeof v === 'number' ? `t="n"><v>${v}</v>` : `t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is>`}</c>`)).join('')}</row>`,
      )
      .join('');
    write(
      'xl/worksheets/sheet' + (i + 1) + '.xml',
      `<worksheet xmlns="${ns}"><sheetViews><sheetView workbookViewId="0"><pane xSplit="1" ySplit="1" topLeftCell="B2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>${rows}</sheetData>${i === 2 ? '' : `<autoFilter ref="A1:${letter(data[0].length)}${data.length}"/>`}</worksheet>`,
    );
  });
  return new Blob([fflate.zipSync(files)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
