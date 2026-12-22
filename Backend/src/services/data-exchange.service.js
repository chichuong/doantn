import { AppError } from '../utils/app-error.js';
import { assertDate, assertUuid } from '../utils/validation.js';
import { importCategories, findCategoryNames, exportCategories, exportSales } from '../models/data-exchange-extra.model.js';
import { assertHeaders, buildStyledExport, buildTemplateWorkbook, parseSpreadsheet } from '../utils/spreadsheet.js';
import {
  createJob,
  exportInventory,
  exportOrders,
  exportProducts,
  findCategoriesByNames,
  findExistingProductKeys,
  findProductsForInventory,
  failJob,
  getJob,
  importInventory,
  importProducts,
  listJobs
} from '../models/data-exchange.model.js';

const isUuid = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ''));
const money = (value) => /^\d+(\.\d{1,2})?$/.test(String(value)) && Number(value) < 1e12;
const integer = (value) => /^\d+$/.test(String(value)) && Number(value) <= 2147483647;
const TRUE_VALUES = new Set(['', 'true', '1', 'yes', 'co', 'có', 'dang ban', 'đang bán', 'hoat dong', 'hoạt động', 'bat', 'bật', 'dung', 'đúng']);
const FALSE_VALUES = new Set(['false', '0', 'no', 'khong', 'không', 'ngung ban', 'ngừng bán', 'an', 'ẩn', 'tat', 'tắt', 'sai']);
const bool = (value) => {
  const normalized = String(value ?? '').trim().toLowerCase();
  return TRUE_VALUES.has(normalized) || FALSE_VALUES.has(normalized);
};
const parseBool = (value) => {
  if (value === undefined || value === null) return true;
  const normalized = String(value).trim().toLowerCase();
  return TRUE_VALUES.has(normalized);
};
const errorsFor = (rows) => rows.map((error) => `Dòng ${error.rowNumber}: ${error.message}`);

const validateProductRows = async (rows) => {
  const errors = [];
  const skuSet = new Set();
  for (const row of rows) {
    if (!row.sku) errors.push({ rowNumber: row.rowNumber, message: 'Mã sản phẩm không được để trống' });
    if (row.sku && !/^[A-Za-z0-9_-]{2,60}$/.test(row.sku)) errors.push({ rowNumber: row.rowNumber, message: 'Mã sản phẩm chỉ gồm chữ không dấu, số, dấu gạch ngang (-) hoặc gạch dưới (_), dài 2–60 ký tự' });
    if (!row.name) errors.push({ rowNumber: row.rowNumber, message: 'Tên sản phẩm không được để trống' });
    if (row.name?.length > 180) errors.push({ rowNumber: row.rowNumber, message: 'Tên sản phẩm tối đa 180 ký tự' });
    if (row.sku && skuSet.has(row.sku)) errors.push({ rowNumber: row.rowNumber, message: `Mã sản phẩm ${row.sku} bị trùng trong file` });
    if (row.sku) skuSet.add(row.sku);
    if (!row.category) errors.push({ rowNumber: row.rowNumber, message: 'Danh mục không được để trống' });
    if (!money(row.cost_price)) errors.push({ rowNumber: row.rowNumber, message: 'Giá vốn phải là số không âm (không ghi dấu phẩy hay chữ đ)' });
    if (!money(row.sale_price)) errors.push({ rowNumber: row.rowNumber, message: 'Giá bán phải là số không âm (không ghi dấu phẩy hay chữ đ)' });
    if (!integer(row.reorder_level)) errors.push({ rowNumber: row.rowNumber, message: 'Ngưỡng cảnh báo tồn phải là số nguyên từ 0 trở lên' });
    if (row.is_active !== undefined && !bool(row.is_active)) errors.push({ rowNumber: row.rowNumber, message: 'Cột Đang kinh doanh chỉ nhận "Có" hoặc "Không"' });
  }
  const existing = await findExistingProductKeys([...skuSet], []);
  const existingSku = new Set(existing.map((row) => row.sku));
  rows.forEach((row) => {
    if (existingSku.has(row.sku)) errors.push({ rowNumber: row.rowNumber, message: `SKU ${row.sku} đã tồn tại` });
  });
  const categories = await findCategoriesByNames([...new Set(rows.map((row) => String(row.category || '').toLowerCase()))]);
  const categoryNames = new Set(categories.map((row) => row.name.toLowerCase()));
  rows.forEach((row) => {
    if (row.category && !categoryNames.has(row.category.toLowerCase())) errors.push({ rowNumber: row.rowNumber, message: `Category ${row.category} không tồn tại` });
  });
  return errors;
};

const validateCategoryRows = async (rows) => {
  const errors = [];
  const seen = new Set();
  const existing = new Set((await findCategoryNames(rows.map(row => row.name.toLowerCase()))).map(row => row.name.trim().toLowerCase()));
  for (const row of rows) {
    const key = row.name.toLowerCase();
    if (!row.name || row.name.length > 120) errors.push({ rowNumber: row.rowNumber, message: 'Tên danh mục phải dài 1–120 ký tự' });
    if (row.description?.length > 255) errors.push({ rowNumber: row.rowNumber, message: 'Mô tả tối đa 255 ký tự' });
    if (seen.has(key) || existing.has(key)) errors.push({ rowNumber: row.rowNumber, message: 'Tên danh mục trùng trong file hoặc đã tồn tại' });
    if (row.is_active !== undefined && !bool(row.is_active)) errors.push({ rowNumber: row.rowNumber, message: 'Cột Đang hoạt động chỉ nhận "Có" hoặc "Không"' });
    seen.add(key);
  }
  return errors;
};

const validateInventoryRows = async (rows, warehouseId) => {
  const errors = [];
  if (!isUuid(warehouseId)) errors.push({ rowNumber: 0, message: 'warehouseId không hợp lệ' });
  const skuSet = new Set();
  rows.forEach((row) => {
    if (!row.sku) errors.push({ rowNumber: row.rowNumber, message: 'SKU không được để trống' });
    if (!integer(row.quantity)) errors.push({ rowNumber: row.rowNumber, message: 'Số lượng phải là số nguyên >= 0' });
    if (skuSet.has(row.sku)) errors.push({ rowNumber: row.rowNumber, message: `SKU ${row.sku} bị trùng trong file` });
    skuSet.add(row.sku);
  });
  if (errors.length) return errors;
  const products = await findProductsForInventory([...skuSet]);
  const productMap = new Map(products.map((row) => [row.sku, row.id]));
  rows.forEach((row) => {
    if (!productMap.has(row.sku)) errors.push({ rowNumber: row.rowNumber, message: `SKU ${row.sku} không tồn tại hoặc không hoạt động` });
    else row.productId = productMap.get(row.sku);
  });
  return errors;
};

export const importFile = async ({ file, dataType, warehouseId, userId }) => {
  if (!file) throw new AppError(400, 'Vui lòng gửi file bằng form-data key file');
  if (!['categories', 'products', 'inventory'].includes(dataType)) throw new AppError(400, 'dataType phải là categories, products hoặc inventory');
  let parsed;
  try { parsed = await parseSpreadsheet(file, dataType); }
  catch (error) { throw new AppError(400, `Không đọc được file: ${error.message}`); }
  const required = dataType === 'products'
    ? ['sku', 'name', 'category', 'cost_price', 'sale_price', 'reorder_level']
    : dataType === 'categories' ? ['name'] : ['sku', 'quantity'];
  const headerErrors = assertHeaders(parsed.headers, required, dataType === 'inventory' ? [] : dataType === 'products' ? ['description', 'is_active', 'barcode'] : ['description', 'is_active']);
  const errors = headerErrors.map((message) => ({ rowNumber: 1, message }));
  if (!parsed.rows.length) errors.push({ rowNumber: 0, message: 'File không có dòng dữ liệu' });
  if (!headerErrors.length && parsed.rows.length) errors.push(...(dataType === 'products' ? await validateProductRows(parsed.rows)
    : dataType === 'categories' ? await validateCategoryRows(parsed.rows) : await validateInventoryRows(parsed.rows, warehouseId)));
  const job = await createJob({ operation: 'import', dataType, fileName: file.originalname, fileFormat: parsed.extension, userId,
    status: errors.length ? 'failed' : 'processing', totalRows: parsed.rows.length, successRows: 0,
    errorRows: new Set(errors.filter(e => e.rowNumber > 1).map(e => e.rowNumber)).size, errors: errorsFor(errors), errorDetails: errors });
  if (errors.length) return { job, errors: errorsFor(errors), errorDetails: errors };
  try {
    if (dataType === 'products') {
      await importProducts({ rows: parsed.rows.map((row) => ({ ...row, costPrice: row.cost_price, salePrice: row.sale_price, reorderLevel: Number(row.reorder_level), isActive: parseBool(row.is_active) })), job });
    } else if (dataType === 'categories') {
      await importCategories({ rows: parsed.rows.map(row => ({ ...row,
        isActive: parseBool(row.is_active) })), job });
    } else {
      await importInventory({ rows: parsed.rows.map((row) => ({ ...row, quantity: Number(row.quantity) })), warehouseId, job, userId });
    }
    return { job: await getJob(job.id), errors: [], errorDetails: [] };
  } catch (error) {
    const detail = { rowNumber: error.rowNumber || 0, code: error.code || 'IMPORT_FAILED',
      message: error.code === '23505' ? 'Dữ liệu bị trùng khi ghi vào DB' : error.message };
    const failed = await failJob(job.id, errorsFor([detail]), parsed.rows.length, [detail]);
    return { job: await getJob(failed.id), errors: failed.errors, errorDetails: [detail] };
  }
};

const ORDER_STATUS_VI = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  ready_to_pack: 'Chờ đóng gói',
  packed: 'Đã đóng gói',
  handover: 'Bàn giao vận chuyển',
  shipping: 'Đang giao hàng',
  delivered: 'Đã giao',
  cancelled: 'Đã hủy',
  returned: 'Hoàn trả',
};

const PAYMENT_STATUS_VI = {
  unpaid: 'Chưa thanh toán',
  paid: 'Đã thanh toán',
  refunded: 'Đã hoàn tiền',
  partial: 'Thanh toán một phần',
};

const CHANNEL_VI = {
  pos: 'Tại quầy',
  web: 'Website',
  mobile: 'Ứng dụng di động',
};

const formatDateVn = (val) => {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
};

const formatDayOnlyVn = (val) => {
  if (!val) return '';
  const str = String(val).slice(0, 10);
  const m = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : str;
};

export const exportFile = async ({ dataType, format, query, userId }) => {
  if (!['categories', 'products', 'inventory', 'orders', 'sales'].includes(dataType)) throw new AppError(400, 'dataType không hợp lệ');
  if (!['xlsx', 'csv'].includes(format)) throw new AppError(400, 'format phải là xlsx hoặc csv');
  let rawRows = [];
  if (query.categoryId) assertUuid(query.categoryId, 'categoryId');
  if (query.isActive !== undefined && !['true', 'false'].includes(query.isActive)) throw new AppError(400, 'isActive không hợp lệ');
  if (dataType === 'categories') rawRows = await exportCategories();
  if (dataType === 'products') rawRows = await exportProducts({ categoryId: query.categoryId, isActive: query.isActive === undefined ? undefined : query.isActive === 'true' });
  if (dataType === 'inventory') {
    if (!isUuid(query.warehouseId)) throw new AppError(400, 'warehouseId là bắt buộc và phải là UUID');
    rawRows = await exportInventory(query.warehouseId);
  }
  if (['orders', 'sales'].includes(dataType)) {
    assertDate(query.from, 'from'); assertDate(query.to, 'to');
    if (query.from > query.to) throw new AppError(400, 'from không được lớn hơn to');
    if (query.status && !['pending','confirmed','ready_to_pack','packed','handover','shipping','delivered','cancelled','returned'].includes(query.status)) throw new AppError(400, 'status không hợp lệ');
    rawRows = dataType === 'sales' ? await exportSales({ from: query.from, to: query.to })
      : await exportOrders({ from: query.from, to: query.to, status: query.status });
  }

  let config;
  if (dataType === 'categories') {
    config = {
      title: 'BÁO CÁO DANH MỤC HÀNG HÓA',
      fileSlug: 'bao-cao-danh-muc',
      columns: [
        { key: 'stt', header: 'STT', width: 13, align: 'center' },
        { key: 'name', header: 'Tên danh mục', width: 32 },
        { key: 'description', header: 'Mô tả', width: 46, wrap: true },
        { key: 'is_active', header: 'Trạng thái', width: 18, align: 'center' },
      ],
      rows: rawRows.map((r, i) => ({
        stt: i + 1,
        name: r.name,
        description: r.description || '—',
        is_active: r.is_active ? 'Đang hoạt động' : 'Tạm ẩn',
      })),
    };
  } else if (dataType === 'products') {
    config = {
      title: 'BÁO CÁO DANH SÁCH SẢN PHẨM',
      fileSlug: 'bao-cao-san-pham',
      columns: [
        { key: 'stt', header: 'STT', width: 10, align: 'center' },
        { key: 'sku', header: 'Mã sản phẩm', width: 18, align: 'center' },
        { key: 'name', header: 'Tên sản phẩm', width: 36, wrap: true },
        { key: 'category', header: 'Danh mục', width: 22 },
        { key: 'cost_price', header: 'Giá vốn (VNĐ)', width: 16, align: 'right', numFmt: '#,##0' },
        { key: 'sale_price', header: 'Giá bán (VNĐ)', width: 16, align: 'right', numFmt: '#,##0' },
        { key: 'is_active', header: 'Trạng thái', width: 16, align: 'center' },
      ],
      rows: rawRows.map((r, i) => ({
        stt: i + 1,
        sku: r.sku,
        name: r.name,
        category: r.category || 'Chưa phân loại',
        cost_price: Number(r.cost_price || 0),
        sale_price: Number(r.sale_price || 0),
        is_active: r.is_active ? 'Đang bán' : 'Ngừng bán',
      })),
    };
  } else if (dataType === 'inventory') {
    const whLabel = rawRows[0] ? `${rawRows[0].warehouse_name} (${rawRows[0].warehouse_code})` : '';
    const sumQty = rawRows.reduce((s, r) => s + Number(r.quantity || 0), 0);
    const sumReserved = rawRows.reduce((s, r) => s + Number(r.reserved_quantity || 0), 0);
    const sumAvail = rawRows.reduce((s, r) => s + Number(r.available_quantity || 0), 0);
    config = {
      title: 'BÁO CÁO TỒN KHO HÀNG HÓA',
      subtitle: whLabel ? `Kho: ${whLabel}` : '',
      fileSlug: 'bao-cao-ton-kho',
      columns: [
        { key: 'stt', header: 'STT', width: 10, align: 'center' },
        { key: 'sku', header: 'Mã sản phẩm', width: 18, align: 'center' },
        { key: 'product_name', header: 'Tên sản phẩm', width: 38, wrap: true },
        { key: 'quantity', header: 'Tồn thực tế', width: 15, align: 'right', numFmt: '#,##0' },
        { key: 'reserved_quantity', header: 'Đang giữ chỗ', width: 15, align: 'right', numFmt: '#,##0' },
        { key: 'available_quantity', header: 'Có thể bán', width: 15, align: 'right', numFmt: '#,##0' },
      ],
      rows: rawRows.map((r, i) => ({
        stt: i + 1,
        sku: r.sku,
        product_name: r.product_name,
        quantity: Number(r.quantity || 0),
        reserved_quantity: Number(r.reserved_quantity || 0),
        available_quantity: Number(r.available_quantity || 0),
      })),
      summaryRow: {
        product_name: 'TỔNG CỘNG',
        quantity: sumQty,
        reserved_quantity: sumReserved,
        available_quantity: sumAvail,
      },
    };
  } else if (dataType === 'orders') {
    const sumAmount = rawRows.reduce((s, r) => s + Number(r.total_amount || 0), 0);
    config = {
      title: 'BÁO CÁO DANH SÁCH ĐƠN HÀNG',
      subtitle: `Từ ngày ${formatDayOnlyVn(query.from)} đến ngày ${formatDayOnlyVn(query.to)}`,
      fileSlug: 'bao-cao-don-hang',
      columns: [
        { key: 'stt', header: 'STT', width: 10, align: 'center' },
        { key: 'order_number', header: 'Mã đơn hàng', width: 22, align: 'center' },
        { key: 'created_at', header: 'Ngày đặt', width: 18, align: 'center' },
        { key: 'customer_name', header: 'Khách hàng', width: 24 },
        { key: 'customer_phone', header: 'Số điện thoại', width: 16, align: 'center' },
        { key: 'channel', header: 'Kênh bán', width: 16, align: 'center' },
        { key: 'status', header: 'Trạng thái', width: 18, align: 'center' },
        { key: 'payment_status', header: 'Thanh toán', width: 18, align: 'center' },
        { key: 'total_amount', header: 'Tổng tiền (VNĐ)', width: 18, align: 'right', numFmt: '#,##0' },
      ],
      rows: rawRows.map((r, i) => ({
        stt: i + 1,
        order_number: r.order_number,
        created_at: formatDateVn(r.created_at),
        customer_name: r.customer_name || 'Khách lẻ',
        customer_phone: r.customer_phone || '—',
        channel: CHANNEL_VI[r.channel] || r.channel,
        status: ORDER_STATUS_VI[r.status] || r.status,
        payment_status: PAYMENT_STATUS_VI[r.payment_status] || r.payment_status,
        total_amount: Number(r.total_amount || 0),
      })),
      summaryRow: {
        payment_status: 'TỔNG CỘNG',
        total_amount: sumAmount,
      },
    };
  } else {
    const sumOrders = rawRows.reduce((s, r) => s + Number(r.orders || 0), 0);
    const sumCompleted = rawRows.reduce((s, r) => s + Number(r.completed_orders || 0), 0);
    const sumRevenue = rawRows.reduce((s, r) => s + Number(r.revenue || 0), 0);
    const sumReturned = rawRows.reduce((s, r) => s + Number(r.returned_amount || 0), 0);
    config = {
      title: 'BÁO CÁO DOANH THU BÁN HÀNG',
      subtitle: `Từ ngày ${formatDayOnlyVn(query.from)} đến ngày ${formatDayOnlyVn(query.to)}`,
      fileSlug: 'bao-cao-doanh-thu',
      columns: [
        { key: 'stt', header: 'STT', width: 10, align: 'center' },
        { key: 'date', header: 'Ngày', width: 16, align: 'center' },
        { key: 'channel', header: 'Kênh bán', width: 18, align: 'center' },
        { key: 'orders', header: 'Số đơn hàng', width: 15, align: 'right', numFmt: '#,##0' },
        { key: 'completed_orders', header: 'Đơn thành công', width: 16, align: 'right', numFmt: '#,##0' },
        { key: 'revenue', header: 'Doanh thu (VNĐ)', width: 20, align: 'right', numFmt: '#,##0' },
        { key: 'returned_amount', header: 'Hoàn trả (VNĐ)', width: 18, align: 'right', numFmt: '#,##0' },
      ],
      rows: rawRows.map((r, i) => ({
        stt: i + 1,
        date: formatDayOnlyVn(r.date),
        channel: CHANNEL_VI[r.channel] || r.channel,
        orders: Number(r.orders || 0),
        completed_orders: Number(r.completed_orders || 0),
        revenue: Number(r.revenue || 0),
        returned_amount: Number(r.returned_amount || 0),
      })),
      summaryRow: {
        channel: 'TỔNG CỘNG',
        orders: sumOrders,
        completed_orders: sumCompleted,
        revenue: sumRevenue,
        returned_amount: sumReturned,
      },
    };
  }

  const now = new Date();
  const buffer = await buildStyledExport({ ...config, format, exportedAt: now });
  const dateTag = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(now).replace(/\//g, '-');
  const filename = `${config.fileSlug}_${dateTag}.${format}`;

  await createJob({ operation: 'export', dataType, fileName: filename, fileFormat: format,
    userId, status: 'completed', totalRows: rawRows.length, successRows: rawRows.length });
  return { buffer, filename, count: rawRows.length };
};

const IMPORT_TEMPLATES = {
  categories: {
    filenamePrefix: 'mau_nhap_danh_muc',
    columns: [
      { key: 'name', header: 'Tên danh mục', width: 28, required: true },
      { key: 'description', header: 'Mô tả', width: 42, required: false },
      { key: 'is_active', header: 'Đang hoạt động', width: 18, required: false },
    ],
    sampleRows: [
      { name: 'Chăm sóc cá nhân', description: 'Bàn chải, sữa tắm, dầu gội hằng ngày', is_active: 'Có' },
      { name: 'Đồ uống đóng chai', description: 'Nước suối, trà xanh, nước trái cây', is_active: 'Có' },
      { name: 'Văn phòng phẩm', description: 'Bút viết, sổ tay, kẹp giấy', is_active: 'Có' },
    ],
    guideRows: [
      { column: 'Tên danh mục', required: 'Bắt buộc', rule: 'Điền tên nhóm hàng (1–120 ký tự), không trùng với danh mục đã có', example: 'Chăm sóc cá nhân' },
      { column: 'Mô tả', required: 'Không bắt buộc', rule: 'Ghi chú ngắn gọn về nhóm hàng (tối đa 255 ký tự), có thể bỏ trống', example: 'Các sản phẩm chăm sóc hằng ngày' },
      { column: 'Đang hoạt động', required: 'Không bắt buộc', rule: 'Điền "Có" nếu đang sử dụng hoặc "Không" để ẩn (bỏ trống mặc định là Có)', example: 'Có' },
    ],
  },
  products: {
    filenamePrefix: 'mau_nhap_san_pham',
    columns: [
      { key: 'sku', header: 'Mã sản phẩm', width: 18, required: true },
      { key: 'barcode', header: 'Mã vạch', width: 18, required: false },
      { key: 'name', header: 'Tên sản phẩm', width: 32, required: true },
      { key: 'category', header: 'Danh mục', width: 24, required: true },
      { key: 'cost_price', header: 'Giá vốn', width: 15, required: true },
      { key: 'sale_price', header: 'Giá bán', width: 15, required: true },
      { key: 'reorder_level', header: 'Ngưỡng cảnh báo tồn', width: 22, required: true },
      { key: 'description', header: 'Mô tả', width: 38, required: false },
      { key: 'is_active', header: 'Đang kinh doanh', width: 18, required: false },
    ],
    sampleRows: [
      {
        sku: 'SP-MAU-001',
        barcode: '8934567890011',
        name: 'Bàn chải đánh răng lông mềm',
        category: 'Chăm sóc cá nhân',
        cost_price: 15000,
        sale_price: 29000,
        reorder_level: 10,
        description: 'Bàn chải lông tơ mềm mại dùng hằng ngày',
        is_active: 'Có',
      },
      {
        sku: 'SP-MAU-002',
        barcode: '8934567890028',
        name: 'Nước suối tinh khiết 500ml',
        category: 'Đồ uống đóng chai',
        cost_price: 3500,
        sale_price: 6000,
        reorder_level: 24,
        description: 'Thùng 24 chai nước tinh khiết đóng chai',
        is_active: 'Có',
      },
    ],
    guideRows: [
      { column: 'Mã sản phẩm', required: 'Bắt buộc', rule: 'Mã viết liền không dấu, không khoảng trắng, không trùng (2–60 ký tự)', example: 'SP-MAU-001' },
      { column: 'Mã vạch', required: 'Không bắt buộc', rule: 'Dãy số mã vạch in trên bao bì sản phẩm (có thể bỏ trống)', example: '8934567890011' },
      { column: 'Tên sản phẩm', required: 'Bắt buộc', rule: 'Tên hiển thị của sản phẩm (tối đa 180 ký tự)', example: 'Bàn chải đánh răng lông mềm' },
      { column: 'Danh mục', required: 'Bắt buộc', rule: 'Điền đúng tên danh mục đã có trong hệ thống (nhập Danh mục trước)', example: 'Chăm sóc cá nhân' },
      { column: 'Giá vốn', required: 'Bắt buộc', rule: 'Nhập số tiền không âm, viết liền không dấu phẩy hay chữ đ', example: '15000' },
      { column: 'Giá bán', required: 'Bắt buộc', rule: 'Nhập số tiền không âm, viết liền không dấu phẩy hay chữ đ', example: '29000' },
      { column: 'Ngưỡng cảnh báo tồn', required: 'Bắt buộc', rule: 'Số lượng tối thiểu để hệ thống báo sắp hết hàng (số nguyên >= 0)', example: '10' },
      { column: 'Mô tả', required: 'Không bắt buộc', rule: 'Thông tin giới thiệu sản phẩm (có thể bỏ trống)', example: 'Bàn chải lông tơ mềm mại' },
      { column: 'Đang kinh doanh', required: 'Không bắt buộc', rule: 'Điền "Có" để mở bán hoặc "Không" để tạm ngừng (bỏ trống mặc định là Có)', example: 'Có' },
    ],
  },
  inventory: {
    filenamePrefix: 'mau_nhap_ton_kho',
    columns: [
      { key: 'sku', header: 'Mã sản phẩm', width: 22, required: true },
      { key: 'quantity', header: 'Số lượng nhập thêm', width: 22, required: true },
    ],
    sampleRows: [
      { sku: 'SP-MAU-001', quantity: 50 },
      { sku: 'SP-MAU-002', quantity: 120 },
    ],
    guideRows: [
      { column: 'Mã sản phẩm', required: 'Bắt buộc', rule: 'Điền đúng mã sản phẩm đang có trong hệ thống', example: 'SP-MAU-001' },
      { column: 'Số lượng nhập thêm', required: 'Bắt buộc', rule: 'Số nguyên từ 0 trở lên. Hệ thống sẽ cộng thêm số này vào tồn kho hiện tại', example: '50' },
    ],
  },
};

export const getImportTemplate = async ({ dataType, format = 'xlsx' }) => {
  if (!['categories', 'products', 'inventory'].includes(dataType)) {
    throw new AppError(400, 'dataType phải là categories, products hoặc inventory');
  }
  const safeFormat = format === 'csv' ? 'csv' : 'xlsx';
  const def = IMPORT_TEMPLATES[dataType];
  const buffer = await buildTemplateWorkbook({
    columns: def.columns,
    sampleRows: def.sampleRows,
    guideRows: def.guideRows,
    format: safeFormat,
  });
  return {
    buffer,
    filename: `${def.filenamePrefix}.${safeFormat}`,
  };
};

export const jobs = async (query, userId) => {
  const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100);
  const page = Math.max(Number(query.page) || 1, 1);
  const result = await listJobs({ userId, limit, offset: (page - 1) * limit });
  return { data: result.rows, pagination: { page, limit, total: result.total, totalPages: Math.ceil(result.total / limit) } };
};
