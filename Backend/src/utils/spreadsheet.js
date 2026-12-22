import ExcelJS from 'exceljs';
import { Readable } from 'node:stream';
import path from 'node:path';

const normalizeHeader = (value) => String(value ?? '').trim().toLowerCase().replace(/\s+/g, '_');
const cellText = (cell) => {
  if (cell === null || cell === undefined) return '';
  if (typeof cell === 'object' && cell.text !== undefined) return String(cell.text).trim();
  if (typeof cell === 'object' && cell.richText) return cell.richText.map(part => part.text).join('').trim();
  if (typeof cell === 'object' && ('formula' in cell || 'sharedFormula' in cell)) throw new Error('File nhập không được chứa công thức Excel');
  if (cell instanceof Date) return cell.toISOString();
  return String(cell).trim();
};

export const parseSpreadsheet = async (file) => {
  const workbook = new ExcelJS.Workbook();
  const extension = path.extname(file.originalname).toLowerCase();
  if (extension === '.xlsx') await workbook.xlsx.load(file.buffer);
  else await workbook.csv.read(Readable.from(file.buffer), { map: value => value });
  const worksheet = workbook.worksheets[0];
  if (!worksheet) throw new Error('File không có worksheet');
  if (worksheet.rowCount > 10001 || worksheet.columnCount > 30) throw new Error('Mỗi file tối đa 10.000 dòng dữ liệu và 30 cột');
  const headerRow = worksheet.getRow(1);
  const headers = headerRow.values.slice(1).map(normalizeHeader);
  const rows = [];
  for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
    const row = worksheet.getRow(rowNumber);
    const values = row.values.slice(1).map(cellText);
    if (values.every((value) => value === '')) continue;
    const record = { rowNumber };
    headers.forEach((header, index) => { if (header) record[header] = values[index] ?? ''; });
    rows.push(record);
  }
  return { headers, rows, extension: extension.slice(1) };
};

const headersFor = (rows) => Object.keys(rows[0] || {}).filter((key) => key !== 'rowNumber');

export const assertHeaders = (headers, required, optional = []) => {
  const missing = required.filter((header) => !headers.includes(header));
  const allowed = new Set([...required, ...optional]);
  const unknown = headers.filter((header) => !allowed.has(header));
  const errors = [];
  if (new Set(headers).size !== headers.length) errors.push('Tên cột bị trùng');
  if (missing.length) errors.push(`Thiếu cột bắt buộc: ${missing.join(', ')}`);
  if (unknown.length) errors.push(`Cột không được hỗ trợ: ${unknown.join(', ')}`);
  return errors;
};

export const rowsToSheet = (rows, format) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('data');
  const columns = rows.length ? Object.keys(rows[0]) : [];
  worksheet.columns = columns.map((key) => ({ header: key, key }));
  rows.forEach((row) => worksheet.addRow(Object.fromEntries(Object.entries(row).map(([key, value]) =>
    [key, typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : value]))));
  return format === 'csv' ? workbook.csv.writeBuffer() : workbook.xlsx.writeBuffer();
};

export const buildTemplateWorkbook = async ({ columns, sampleRows, guideRows, format = 'xlsx' }) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Karat Retail';
  workbook.created = new Date();

  const dataSheet = workbook.addWorksheet('Du_lieu_nhap');
  dataSheet.columns = columns.map((col) => ({
    header: col.key,
    key: col.key,
    width: col.width || 20,
  }));

  const headerRow = dataSheet.getRow(1);
  headerRow.height = 24;
  headerRow.eachCell((cell, colNumber) => {
    const colDef = columns[colNumber - 1];
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: colDef?.required ? 'FF1E293B' : 'FF475569' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });

  sampleRows.forEach((row) => {
    const added = dataSheet.addRow(row);
    added.eachCell((cell) => {
      cell.alignment = { vertical: 'middle' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
    });
  });

  if (format === 'csv') {
    const csvBuffer = await workbook.csv.writeBuffer();
    return Buffer.concat([Buffer.from('\uFEFF', 'utf8'), Buffer.from(csvBuffer)]);
  }

  if (Array.isArray(guideRows) && guideRows.length > 0) {
    const guideSheet = workbook.addWorksheet('Huong_dan_dien');
    guideSheet.columns = [
      { header: 'Tên cột (giữ nguyên dòng 1)', key: 'column', width: 24 },
      { header: 'Ý nghĩa', key: 'label', width: 24 },
      { header: 'Bắt buộc', key: 'required', width: 14 },
      { header: 'Quy tắc nhập', key: 'rule', width: 42 },
      { header: 'Ví dụ hợp lệ', key: 'example', width: 28 },
    ];
    const gHeader = guideSheet.getRow(1);
    gHeader.height = 24;
    gHeader.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB8860B' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });
    guideRows.forEach((g) => {
      const r = guideSheet.addRow(g);
      r.alignment = { vertical: 'middle', wrapText: true };
    });
  }

  return workbook.xlsx.writeBuffer();
};
