import ExcelJS from 'exceljs';
import { Readable } from 'node:stream';
import path from 'node:path';

const stripDiacritics = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');

const HEADER_ALIASES = {
  // SKU
  sku: 'sku',
  ma_sku: 'sku',
  ma_san_pham: 'sku',
  ma_hang: 'sku',
  'ma_san_pham_(sku)': 'sku',
  // Barcode
  barcode: 'barcode',
  ma_vach: 'barcode',
  // Name
  name: 'name',
  ten: 'name',
  ten_san_pham: 'name',
  ten_danh_muc: 'name',
  // Category
  category: 'category',
  danh_muc: 'category',
  nhom_hang: 'category',
  ten_nhom: 'category',
  // Prices
  cost_price: 'cost_price',
  gia_von: 'cost_price',
  'gia_von_(vnd)': 'cost_price',
  gia_nhap: 'cost_price',
  sale_price: 'sale_price',
  gia_ban: 'sale_price',
  gia_ban_le: 'sale_price',
  'gia_ban_(vnd)': 'sale_price',
  'gia_ban_le_(vnd)': 'sale_price',
  // Reorder level
  reorder_level: 'reorder_level',
  nguong_canh_bao_ton: 'reorder_level',
  muc_canh_bao_sap_het: 'reorder_level',
  nguong_ton: 'reorder_level',
  ton_toi_thieu: 'reorder_level',
  // Description
  description: 'description',
  mo_ta: 'description',
  mo_ta_san_pham: 'description',
  ghi_chu: 'description',
  // Active flag
  is_active: 'is_active',
  dang_kinh_doanh: 'is_active',
  dang_hoat_dong: 'is_active',
  trang_thai: 'is_active',
  trang_thai_hoat_dong: 'is_active',
  // Inventory quantity
  quantity: 'quantity',
  so_luong: 'quantity',
  so_luong_nhap_them: 'quantity',
  so_luong_nhap: 'quantity',
};

const normalizeHeader = (value, dataType = null) => {
  const slug = stripDiacritics(value)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
  if (dataType === 'products' && slug === 'ten_danh_muc') {
    return 'category';
  }
  return HEADER_ALIASES[slug] || slug;
};

const HEADER_DISPLAY_LABELS = {
  sku: 'Mã sản phẩm',
  barcode: 'Mã vạch',
  name: 'Tên',
  category: 'Danh mục',
  cost_price: 'Giá vốn',
  sale_price: 'Giá bán',
  reorder_level: 'Ngưỡng cảnh báo tồn',
  description: 'Mô tả',
  is_active: 'Đang kinh doanh',
  quantity: 'Số lượng nhập thêm',
};

const cellText = (cell) => {
  if (cell === null || cell === undefined) return '';
  if (typeof cell === 'object' && cell.text !== undefined) return String(cell.text).trim();
  if (typeof cell === 'object' && cell.richText) return cell.richText.map(part => part.text).join('').trim();
  if (typeof cell === 'object' && ('formula' in cell || 'sharedFormula' in cell)) throw new Error('File nhập không được chứa công thức Excel');
  if (cell instanceof Date) return cell.toISOString();
  return String(cell).trim();
};

export const parseSpreadsheet = async (file, dataType = null) => {
  const workbook = new ExcelJS.Workbook();
  const extension = path.extname(file.originalname).toLowerCase();
  if (extension === '.xlsx') await workbook.xlsx.load(file.buffer);
  else await workbook.csv.read(Readable.from(file.buffer), { map: value => value });
  const worksheet = workbook.worksheets[0];
  if (!worksheet) throw new Error('File không có trang dữ liệu nào');
  if (worksheet.rowCount > 10001 || worksheet.columnCount > 30) throw new Error('Mỗi file tối đa 10.000 dòng dữ liệu và 30 cột');
  const headerRow = worksheet.getRow(1);
  const headers = headerRow.values.slice(1).map((h) => normalizeHeader(h, dataType));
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
  if (new Set(headers).size !== headers.length) errors.push('File có cột bị trùng lặp');
  if (missing.length) errors.push(`Thiếu cột bắt buộc: ${missing.map((h) => HEADER_DISPLAY_LABELS[h] || h).join(', ')}`);
  if (unknown.length) errors.push(`Cột không hợp lệ trong file: ${unknown.join(', ')}`);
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
    header: col.header || col.key,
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
      { header: 'Tên cột trong bảng', key: 'column', width: 24 },
      { header: 'Bắt buộc', key: 'required', width: 15 },
      { header: 'Cách điền', key: 'rule', width: 46 },
      { header: 'Ví dụ mẫu', key: 'example', width: 28 },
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
