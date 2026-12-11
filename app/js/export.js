/* Geração de relatórios: PDF, Excel, Word, CSV e HTML (offline, libs locais).
   © 2026 Max Lânio Martins Marinho */
(function () {
  const LIB = { xlsx: 'libs/xlsx.full.min.js', jspdf: 'libs/jspdf.umd.min.js', at: 'libs/jspdf.plugin.autotable.min.js', zip: 'libs/jszip.min.js' };
  const loaded = {};
  const loadJS = u => loaded[u] || (loaded[u] = new Promise((ok, no) => {
    const e = document.createElement('script'); e.src = u; e.onload = ok;
    e.onerror = () => { delete loaded[u]; no(new Error('lib')); };
    document.head.appendChild(e);
  }));

  const TIT = 'Relatório de situação dos processos';
  const COLS = ['Data/hora do certame', 'Nº do processo', 'Órgão', 'UF', 'Objeto', 'Situação', 'Resultado', 'Observações'];
  const SIG = 'Gerado pelo Painel de Pregões';
  const xe = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

  function resumo(R) {
    const m = new Map; R.forEach(r => m.set(r[5], (m.get(r[5]) || 0) + 1));
    return { sit: [...m].sort((a, b) => b[1] - a[1]), v: R.filter(r => r[6] === 'Vencido').length, nv: R.filter(r => r[6] === 'Não Vencido').length };
  }

  async function pdf(R, info) {
    await loadJS(LIB.jspdf); await loadJS(LIB.at);
    const { jsPDF } = window.jspdf, doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), Wp = doc.internal.pageSize.getWidth();
    doc.setFillColor(8, 56, 96); doc.rect(0, 0, Wp, 26, 'F');
    doc.setTextColor(233, 235, 240); doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text(TIT, 12, 12);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(95, 208, 240); doc.text(info, 12, 19);
    doc.autoTable({
      startY: 31, head: [COLS], body: R, theme: 'grid', margin: { left: 10, right: 10, bottom: 14 },
      styles: { font: 'helvetica', fontSize: 7.6, cellPadding: 1.8, valign: 'top', lineColor: [220, 222, 228], lineWidth: .15, textColor: [30, 32, 38], overflow: 'linebreak' },
      headStyles: { fillColor: [11, 101, 133], textColor: [240, 248, 252], fontStyle: 'bold', fontSize: 8 }, alternateRowStyles: { fillColor: [232, 242, 248] },
      columnStyles: { 0: { cellWidth: 25 }, 1: { cellWidth: 24 }, 2: { cellWidth: 46 }, 3: { cellWidth: 9, halign: 'center' }, 4: { cellWidth: 'auto' }, 5: { cellWidth: 26 }, 6: { cellWidth: 20 }, 7: { cellWidth: 48 } },
      didDrawPage: () => {
        const h = doc.internal.pageSize.getHeight(); doc.setFontSize(7.5); doc.setTextColor(120, 124, 132);
        doc.text(SIG, 10, h - 6); doc.text('Página ' + doc.internal.getNumberOfPages(), Wp - 10, h - 6, { align: 'right' });
      }
    });
    return doc.output('blob');
  }

  async function xlsx(R, info) {
    if (!window.XLSX) await loadJS(LIB.xlsx);
    const X = window.XLSX, wb = X.utils.book_new();
    const ws = X.utils.aoa_to_sheet([[TIT], [info], [], COLS, ...R]);
    ws['!cols'] = [18, 18, 42, 5, 70, 20, 14, 45].map(w => ({ wch: w }));
    ws['!autofilter'] = { ref: X.utils.encode_range({ s: { r: 3, c: 0 }, e: { r: 3 + R.length, c: 7 } }) };
    ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 7 } }, { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } }];
    X.utils.book_append_sheet(wb, ws, 'Processos');
    const z = resumo(R);
    const rs = X.utils.aoa_to_sheet([['Resumo'], [], ['Situação', 'Qtd.'], ...z.sit, [], ['Resultado', 'Qtd.'], ['Vencido', z.v], ['Não Vencido', z.nv], ['Total de processos', R.length]]);
    rs['!cols'] = [{ wch: 28 }, { wch: 8 }];
    X.utils.book_append_sheet(wb, rs, 'Resumo');
    return new Uint8Array(X.write(wb, { type: 'array', bookType: 'xlsx' }));
  }

  async function docx(R, info) {
    await loadJS(LIB.zip); const z = new JSZip();
    const run = (t, o = {}) => `<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>${o.b ? '<w:b/>' : ''}${o.c ? `<w:color w:val="${o.c}"/>` : ''}<w:sz w:val="${o.sz || 18}"/></w:rPr><w:t xml:space="preserve">${xe(t)}</w:t></w:r>`;
    const par = (t, o = {}) => `<w:p><w:pPr><w:spacing w:before="0" w:after="${o.after ?? 40}"/></w:pPr>${run(t, o)}</w:p>`;
    const wd = [1500, 1450, 2600, 500, 4200, 1500, 1150, 2900];
    const cell = (t, i, h) => `<w:tc><w:tcPr><w:tcW w:w="${wd[i]}" w:type="dxa"/>${h ? '<w:shd w:val="clear" w:color="auto" w:fill="0B6585"/>' : ''}</w:tcPr>${String(t).split('\n').map(l => par(l, { b: h, c: h ? 'E9EBF0' : '1E2026', sz: h ? 17 : 16, after: 0 })).join('')}</w:tc>`;
    const tr = (r, h) => `<w:tr>${h ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${r.map((t, i) => cell(t, i, h)).join('')}</w:tr>`;
    const brd = '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(b => `<w:${b} w:val="single" w:sz="4" w:color="D0D3DA"/>`).join('') + '</w:tblBorders>';
    const body = par(TIT, { b: 1, sz: 32, c: '083860', after: 60 }) + par(info, { c: '4A5260', sz: 18, after: 200 }) +
      `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/>${brd}<w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="70" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${wd.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${tr(COLS, 1)}${R.map(r => tr(r)).join('')}</w:tbl>` +
      par('', {}) + par(SIG, { c: '6B717C', sz: 16 });
    z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    z.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="720" w:right="560" w:bottom="720" w:left="560" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>`);
    return z.generateAsync({ type: 'blob' });
  }

  function csv(R) {
    const q = v => /[;"\n\r]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : v;
    return '﻿' + [COLS, ...R].map(r => r.map(q).join(';')).join('\r\n');
  }

  function html(R, info) {
    const z = resumo(R);
    return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${xe(TIT)}</title><style>body{margin:0;background:linear-gradient(160deg,#0c5878,#001830) fixed;color:#e9f4f8;font:14px/1.45 Inter,Segoe UI,system-ui,sans-serif;padding:24px}h1{font-weight:500;margin:0 0 4px}p{color:#5fd0f0;margin:0 0 18px}.k{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}.k span{border:1px solid rgba(150,220,240,.35);border-radius:999px;padding:4px 12px;color:#d6ecf4}.w{overflow-x:auto}table{border-collapse:collapse;width:100%;min-width:900px}th{background:#0b6585;text-align:left;font-weight:500;color:#e6f4f9}th,td{padding:8px 10px;border-bottom:1px solid rgba(150,220,240,.15);vertical-align:top}footer{margin-top:24px;color:#8fc3d5}@media print{body{background:#fff;color:#111}p{color:#333}th{background:#eee;color:#111}td,th{border-color:#ccc}}</style></head><body><h1>${xe(TIT)}</h1><p>${xe(info)}</p><div class="k">${z.sit.map(([k, v]) => `<span>${xe(k)}: ${v}</span>`).join('')}<span>Vencido: ${z.v}</span><span>Não Vencido: ${z.nv}</span></div><div class="w"><table><thead><tr>${COLS.map(c => `<th>${xe(c)}</th>`).join('')}</tr></thead><tbody>${R.map(r => `<tr>${r.map(c => `<td>${xe(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><footer>${SIG}</footer></body></html>`;
  }

  async function readXlsx(file) {
    if (!window.XLSX) await loadJS(LIB.xlsx);
    return window.XLSX.read(await file.arrayBuffer(), { cellDates: true });
  }

  /** Planilha genérica: título, linha de informação, cabeçalho com filtro e larguras. */
  async function tabela(titulo, info, cols, rows, larg, aba) {
    if (!window.XLSX) await loadJS(LIB.xlsx);
    const XL = window.XLSX, ws = XL.utils.aoa_to_sheet([[titulo], [info], [], cols, ...rows]);
    ws['!cols'] = cols.map((c, i) => ({ wch: (larg && larg[i]) || Math.max(10, Math.min(50, c.length + 4)) }));
    ws['!autofilter'] = { ref: XL.utils.encode_range({ s: { r: 3, c: 0 }, e: { r: 3 + rows.length, c: cols.length - 1 } }) };
    ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: Math.min(cols.length - 1, 6) } }, { s: { r: 1, c: 0 }, e: { r: 1, c: Math.min(cols.length - 1, 6) } }];
    const wb = XL.utils.book_new(); XL.utils.book_append_sheet(wb, ws, (aba || 'Dados').slice(0, 31));
    return new Blob([XL.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  window.EXPORT = {
    tabela,
    build: (f, R, info) => f === 'pdf' ? pdf(R, info) : f === 'xlsx' ? xlsx(R, info) : f === 'docx' ? docx(R, info) : f === 'csv' ? csv(R) : html(R, info),
    readXlsx, COLS
  };
})();
