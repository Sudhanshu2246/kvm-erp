import ExcelJS from 'exceljs';

/**
 * Create an Excel (.xlsx) Buffer from column definitions and rows.
 * @param {string} sheetName
 * @param {Array<{ header: string, key: string, width?: number }>} columns
 * @param {Array<object>} rows
 * @returns {Promise<Buffer>}
 */
export async function buildExcelBuffer(sheetName, columns, rows) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Kamla Vidya Mandir ERP';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sheetName);
  sheet.columns = columns.map((c) => ({
    header: c.header,
    key: c.key,
    width: c.width || 20,
  }));

  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0F1F4D' },
  };

  rows.forEach((row) => sheet.addRow(row));
  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

/**
 * Parse uploaded Excel (.xlsx) or CSV buffer into array of plain objects keyed by normalized headers.
 * @param {Buffer} buffer
 * @param {string} originalName
 * @returns {Promise<Array<object>>}
 */
export async function parseSpreadsheetBuffer(buffer, originalName) {
  const workbook = new ExcelJS.Workbook();
  const lower = (originalName || '').toLowerCase();

  if (lower.endsWith('.csv')) {
    const { Readable } = await import('node:stream');
    const stream = Readable.from(buffer);
    await workbook.csv.read(stream);
  } else {
    await workbook.xlsx.load(buffer);
  }

  const sheet = workbook.worksheets[0];
  if (!sheet) return [];

  const headers = [];
  const headerRow = sheet.getRow(1);
  headerRow.eachCell((cell, colNumber) => {
    headers[colNumber] = String(cell.value || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_');
  });

  const records = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const obj = {};
    let hasValue = false;
    row.eachCell((cell, colNumber) => {
      const key = headers[colNumber];
      if (!key) return;
      let val = cell.value;
      if (val && typeof val === 'object' && 'text' in val) {
        val = val.text;
      }
      if (val !== null && val !== undefined && String(val).trim() !== '') {
        hasValue = true;
      }
      obj[key] = val;
    });
    if (hasValue) records.push(obj);
  });

  return records;
}
