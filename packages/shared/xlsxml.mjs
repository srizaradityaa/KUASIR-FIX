// MS-9.7 (FR-DAT-01 AC1): "Excel" multi-lembar tanpa pustaka = SpreadsheetML 2003 (.xls; Excel/LibreOffice/Sheets membuka, Excel bisa memperingatkan format).
// shortcut: bukan .xlsx asli; upgrade bila perlu (butuh pustaka zip).
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const sheetName = (n, used) => { let s = n.replace(/[\[\]:*?/\\]/g, '_').slice(0, 31) || 'Sheet'; while (used.has(s)) s = s.slice(0, 28) + '_' + used.size; used.add(s); return s; };
const cell = (v) => {
  if (v == null) return '<Cell/>';
  if (typeof v === 'number' && Number.isFinite(v)) return `<Cell><Data ss:Type="Number">${v}</Data></Cell>`;
  return `<Cell><Data ss:Type="String">${esc(typeof v === 'object' ? JSON.stringify(v) : v)}</Data></Cell>`;
};
/** data: { namaLembar: [ {kolom: nilai}, ... ] } -> string XML. */
export function toWorkbookXml(data) {
  const used = new Set();
  const sheets = Object.entries(data).map(([name, rows]) => {
    const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    const body = [cols.map((c) => `<Cell><Data ss:Type="String">${esc(c)}</Data></Cell>`).join(''), ...rows.map((r) => cols.map((c) => cell(r[c])).join(''))].map((x) => `<Row>${x}</Row>`).join('');
    return `<Worksheet ss:Name="${esc(sheetName(name, used))}"><Table>${body}</Table></Worksheet>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">${sheets.join('')}</Workbook>`;
}
