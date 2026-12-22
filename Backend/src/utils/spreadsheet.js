import ExcelJS from 'exceljs';
import fs from 'node:fs';
import { Readable } from 'node:stream';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHOOL_LOGO_PATH = path.resolve(__dirname, '../../assets/logo-hcmunre.png');
const APP_LOGO_PATH = path.resolve(__dirname, '../../assets/logo-karat.jpg');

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

const sanitizeCsvValue = (value) => {
  const str = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
};

const formatVietnamNow = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value || '';
  return {
    day: get('day'),
    month: get('month'),
    year: get('year'),
    hour: get('hour'),
    minute: get('minute'),
    dateStr: `${get('day')}/${get('month')}/${get('year')}`,
    dateTimeStr: `${get('day')}/${get('month')}/${get('year')} lúc ${get('hour')}:${get('minute')}`,
    fileStamp: `${get('day')}-${get('month')}-${get('year')}`,
  };
};

export const buildStyledExport = async ({
  title,
  subtitle = '',
  columns = [],
  rows = [],
  summaryRow = null,
  format = 'xlsx',
  exportedAt = new Date(),
}) => {
  const vnTime = formatVietnamNow(exportedAt);

  if (format === 'csv') {
    const lines = [
      sanitizeCsvValue('TRƯỜNG ĐẠI HỌC TÀI NGUYÊN VÀ MÔI TRƯỜNG TP.HCM'),
      sanitizeCsvValue('HỆ THỐNG QUẢN LÝ KHO & BÁN HÀNG ĐA KÊNH - KARAT RETAIL'),
      sanitizeCsvValue(title),
      `${sanitizeCsvValue('Ngày xuất:')},${sanitizeCsvValue(vnTime.dateTimeStr)}`,
      ...(subtitle ? [`${sanitizeCsvValue('Phạm vi:')},${sanitizeCsvValue(subtitle)}`] : []),
      `${sanitizeCsvValue('Tổng số dòng:')},${rows.length}`,
      '',
      columns.map((c) => sanitizeCsvValue(c.header)).join(','),
      ...rows.map((row) => columns.map((c) => sanitizeCsvValue(row[c.key])).join(',')),
    ];
    if (summaryRow) {
      lines.push(columns.map((c) => sanitizeCsvValue(summaryRow[c.key] ?? '')).join(','));
    }
    return Buffer.from('\uFEFF' + lines.join('\r\n'), 'utf8');
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Karat Retail - HCMUNRE';
  workbook.created = exportedAt;

  const sheet = workbook.addWorksheet('Báo cáo', {
    pageSetup: {
      paperSize: 9, // A4
      orientation: columns.length > 5 ? 'landscape' : 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
    views: [{ state: 'frozen', ySplit: 6 }],
  });

  const totalCols = Math.max(columns.length, 4);
  sheet.columns = columns.map((col, idx) => ({
    key: col.key,
    width: Math.max(col.width || 16, idx === 0 || idx === columns.length - 1 ? 13 : 12),
  }));

  // Rows 1-4: Header block with School Logo (left) and Karat Retail Logo (right) - flat solid colors only
  sheet.getRow(1).height = 22;
  sheet.getRow(2).height = 20;
  sheet.getRow(3).height = 26;
  sheet.getRow(4).height = 20;
  sheet.getRow(5).height = 10;

  const textStartCol = totalCols >= 4 ? 2 : 1;
  const textEndCol = totalCols >= 4 ? totalCols - 1 : totalCols;

  for (let r = 1; r <= 4; r += 1) {
    if (textEndCol > textStartCol) {
      sheet.mergeCells(r, textStartCol, r, textEndCol);
    }
    for (let c = 1; c <= totalCols; c += 1) {
      const cell = sheet.getCell(r, c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
      if (r === 4) {
        cell.border = { bottom: { style: 'medium', color: { argb: 'FFB8860B' } } };
      }
    }
  }

  const schoolCell = sheet.getCell(1, textStartCol);
  schoolCell.value = 'TRƯỜNG ĐẠI HỌC TÀI NGUYÊN VÀ MÔI TRƯỜNG TP.HCM';
  schoolCell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF1E293B' } };
  schoolCell.alignment = { vertical: 'middle', horizontal: 'center' };

  const appCell = sheet.getCell(2, textStartCol);
  appCell.value = 'HỆ THỐNG QUẢN LÝ KHO & BÁN HÀNG ĐA KÊNH — KARAT RETAIL';
  appCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF926A09' } };
  appCell.alignment = { vertical: 'middle', horizontal: 'center' };

  const titleCell = sheet.getCell(3, textStartCol);
  titleCell.value = title;
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF0F172A' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };

  const metaCell = sheet.getCell(4, textStartCol);
  metaCell.value = [
    `Ngày xuất: ${vnTime.dateTimeStr}`,
    subtitle || null,
    `Tổng số dòng: ${rows.length}`,
  ].filter(Boolean).join('   |   ');
  metaCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } };
  metaCell.alignment = { vertical: 'middle', horizontal: 'center' };

  // Embed School Logo (left) & App Logo (right)
  if (fs.existsSync(SCHOOL_LOGO_PATH)) {
    const schoolLogoId = workbook.addImage({
      filename: SCHOOL_LOGO_PATH,
      extension: 'png',
    });
    sheet.addImage(schoolLogoId, {
      tl: { col: 0.15, row: 0.25 },
      ext: { width: 68, height: 68 },
      editAs: 'oneCell',
    });
  }

  if (fs.existsSync(APP_LOGO_PATH)) {
    const appLogoId = workbook.addImage({
      filename: APP_LOGO_PATH,
      extension: 'jpeg',
    });
    sheet.addImage(appLogoId, {
      tl: { col: Math.max(totalCols - 0.92, 0.2), row: 0.25 },
      ext: { width: 68, height: 68 },
      editAs: 'oneCell',
    });
  }

  // Row 6: Table Header (flat solid slate #1E293B, no gradient)
  const tableHeaderRow = sheet.getRow(6);
  tableHeaderRow.height = 26;
  columns.forEach((col, index) => {
    const cell = tableHeaderRow.getCell(index + 1);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF1E293B' } },
      bottom: { style: 'thin', color: { argb: 'FF1E293B' } },
      left: { style: 'thin', color: { argb: 'FF334155' } },
      right: { style: 'thin', color: { argb: 'FF334155' } },
    };
  });

  // Data Rows (Row 7+)
  rows.forEach((row, rowIdx) => {
    const excelRow = sheet.getRow(7 + rowIdx);
    excelRow.height = 21;
    const isEven = rowIdx % 2 === 1;
    columns.forEach((col, colIdx) => {
      const cell = excelRow.getCell(colIdx + 1);
      const rawVal = row[col.key];
      cell.value = typeof rawVal === 'string' && /^[=+\-@\t\r]/.test(rawVal) ? `'${rawVal}` : (rawVal ?? '');
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: isEven ? 'FFF8FAFC' : 'FFFFFFFF' },
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: col.align || 'left',
        wrapText: Boolean(col.wrap),
      };
      if (col.numFmt && typeof rawVal === 'number') {
        cell.numFmt = col.numFmt;
      }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
    });
  });

  let nextRowIndex = 7 + rows.length;

  // Optional Summary Row (flat warm cream #FDF8E6, no gradient)
  if (summaryRow && rows.length > 0) {
    const sumRow = sheet.getRow(nextRowIndex);
    sumRow.height = 24;
    columns.forEach((col, colIdx) => {
      const cell = sumRow.getCell(colIdx + 1);
      const val = summaryRow[col.key];
      cell.value = val ?? '';
      cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDF8E6' } };
      cell.alignment = { vertical: 'middle', horizontal: col.align || 'left' };
      if (col.numFmt && typeof val === 'number') {
        cell.numFmt = col.numFmt;
      }
      cell.border = {
        top: { style: 'medium', color: { argb: 'FFB8860B' } },
        bottom: { style: 'medium', color: { argb: 'FFB8860B' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
    });
    nextRowIndex += 1;
  }

  // Footer date & signature line
  const footerStart = nextRowIndex + 1;
  const sigStartCol = Math.max(totalCols - 2, 1);
  if (totalCols > sigStartCol) {
    sheet.mergeCells(footerStart, sigStartCol, footerStart, totalCols);
    sheet.mergeCells(footerStart + 1, sigStartCol, footerStart + 1, totalCols);
  }
  const dateFooterCell = sheet.getCell(footerStart, sigStartCol);
  dateFooterCell.value = `TP. Hồ Chí Minh, ngày ${vnTime.day} tháng ${vnTime.month} năm ${vnTime.year}`;
  dateFooterCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF334155' } };
  dateFooterCell.alignment = { vertical: 'middle', horizontal: 'center' };

  const sigTitleCell = sheet.getCell(footerStart + 1, sigStartCol);
  sigTitleCell.value = 'Người lập báo cáo';
  sigTitleCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
  sigTitleCell.alignment = { vertical: 'middle', horizontal: 'center' };

  // Enable AutoFilter on the table header
  sheet.autoFilter = {
    from: { row: 6, column: 1 },
    to: { row: 6, column: columns.length },
  };

  return workbook.xlsx.writeBuffer();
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
