import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  RefreshCw,
  Package,
  Tag,
  Warehouse,
  ShoppingCart,
  BarChart3,
  FileDown,
  FileUp,
  Loader2,
  Info,
} from 'lucide-react';
import { importFile, exportFile, downloadImportTemplate, listJobs } from '../api/dataExchangeApi';
import { inventoryApi } from '../api/inventoryApi';
import { useAuth } from '../context/AuthContext';

const downloadCsv = (filename, csvContent) => {
  const bom = '\uFEFF';
  const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

const COLUMN_LABELS = {
  sku: 'Mã sản phẩm',
  barcode: 'Mã vạch',
  name: 'Tên',
  category: 'Danh mục',
  cost_price: 'Giá vốn',
  sale_price: 'Giá bán',
  reorder_level: 'Mức cảnh báo sắp hết',
  description: 'Mô tả',
  is_active: 'Đang kinh doanh',
  quantity: 'Số lượng nhập thêm',
};

const DATA_TYPES = [
  {
    value: 'categories',
    label: 'Danh mục',
    stepOrder: 1,
    shortDesc: 'Tạo nhóm phân loại hàng hóa trước khi nhập sản phẩm',
    icon: Tag,
    canImport: true,
    canExport: true,
    requiredColumns: ['name'],
    optionalColumns: ['description', 'is_active'],
    templateFilename: 'mau_nhap_danh_muc',
    templateCsv: 'Tên danh mục,Mô tả,Đang hoạt động\nChăm sóc cá nhân,"Bàn chải, sữa tắm, dầu gội hằng ngày",Có\nĐồ uống đóng chai,"Nước suối, trà xanh, nước trái cây",Có',
    columnGuides: [
      { label: 'Tên danh mục', required: true, rule: 'Điền tên nhóm hàng (1–120 ký tự), không trùng với danh mục đã có', example: 'Chăm sóc cá nhân' },
      { label: 'Mô tả', required: false, rule: 'Ghi chú ngắn gọn về nhóm hàng, có thể bỏ trống', example: 'Các sản phẩm chăm sóc hằng ngày' },
      { label: 'Đang hoạt động', required: false, rule: 'Điền "Có" để sử dụng hoặc "Không" để ẩn (bỏ trống mặc định là Có)', example: 'Có' },
    ],
    previewHeaders: ['Tên danh mục', 'Mô tả', 'Đang hoạt động'],
    previewRows: [
      ['Chăm sóc cá nhân', 'Bàn chải, sữa tắm, dầu gội', 'Có'],
      ['Đồ uống đóng chai', 'Nước suối, trà xanh', 'Có'],
    ],
  },
  {
    value: 'products',
    label: 'Sản phẩm',
    stepOrder: 2,
    shortDesc: 'Nhập danh sách mã hàng, giá vốn, giá bán và danh mục',
    icon: Package,
    canImport: true,
    canExport: true,
    requiredColumns: ['sku', 'name', 'category', 'cost_price', 'sale_price', 'reorder_level'],
    optionalColumns: ['barcode', 'description', 'is_active'],
    templateFilename: 'mau_nhap_san_pham',
    templateCsv: 'Mã sản phẩm,Mã vạch,Tên sản phẩm,Danh mục,Giá vốn,Giá bán,Ngưỡng cảnh báo tồn,Mô tả,Đang kinh doanh\nSP-MAU-001,8934567890011,Bàn chải đánh răng lông mềm,Chăm sóc cá nhân,15000,29000,10,Bàn chải lông tơ mềm mại,Có\nSP-MAU-002,8934567890028,Nước suối tinh khiết 500ml,Đồ uống đóng chai,3500,6000,24,Thùng 24 chai nước tinh khiết,Có',
    columnGuides: [
      { label: 'Mã sản phẩm', required: true, rule: 'Viết liền không dấu, không khoảng trắng, không trùng nhau', example: 'SP-MAU-001' },
      { label: 'Mã vạch', required: false, rule: 'Dãy số mã vạch in trên bao bì (có thể bỏ trống)', example: '8934567890011' },
      { label: 'Tên sản phẩm', required: true, rule: 'Tên hiển thị của sản phẩm (tối đa 180 ký tự)', example: 'Bàn chải đánh răng lông mềm' },
      { label: 'Danh mục', required: true, rule: 'Điền đúng tên danh mục đã có trong hệ thống', example: 'Chăm sóc cá nhân' },
      { label: 'Giá vốn', required: true, rule: 'Nhập số tiền viết liền, không ghi dấu phẩy hay chữ đ', example: '15000' },
      { label: 'Giá bán', required: true, rule: 'Nhập số tiền viết liền, không ghi dấu phẩy hay chữ đ', example: '29000' },
      { label: 'Ngưỡng cảnh báo tồn', required: true, rule: 'Số lượng tối thiểu để báo sắp hết hàng (từ 0 trở lên)', example: '10' },
      { label: 'Mô tả', required: false, rule: 'Thông tin giới thiệu sản phẩm (có thể bỏ trống)', example: 'Bàn chải lông tơ mềm mại' },
      { label: 'Đang kinh doanh', required: false, rule: 'Điền "Có" để mở bán hoặc "Không" để tạm ngừng (mặc định là Có)', example: 'Có' },
    ],
    previewHeaders: ['Mã sản phẩm', 'Tên sản phẩm', 'Danh mục', 'Giá vốn', 'Giá bán', 'Ngưỡng cảnh báo tồn', 'Đang kinh doanh'],
    previewRows: [
      ['SP-MAU-001', 'Bàn chải đánh răng lông mềm', 'Chăm sóc cá nhân', '15000', '29000', '10', 'Có'],
      ['SP-MAU-002', 'Nước suối tinh khiết 500ml', 'Đồ uống đóng chai', '3500', '6000', '24', 'Có'],
    ],
  },
  {
    value: 'inventory',
    label: 'Tồn kho',
    stepOrder: 3,
    shortDesc: 'Cộng thêm số lượng hàng vào kho theo mã sản phẩm',
    icon: Warehouse,
    canImport: true,
    canExport: true,
    needsWarehouse: true,
    requiredColumns: ['sku', 'quantity'],
    optionalColumns: [],
    templateFilename: 'mau_nhap_ton_kho',
    templateCsv: 'Mã sản phẩm,Số lượng nhập thêm\nSP-MAU-001,50\nSP-MAU-002,120',
    columnGuides: [
      { label: 'Mã sản phẩm', required: true, rule: 'Điền đúng mã sản phẩm đang có trong hệ thống', example: 'SP-MAU-001' },
      { label: 'Số lượng nhập thêm', required: true, rule: 'Số nguyên từ 0 trở lên (sẽ cộng dồn vào tồn hiện tại của kho đã chọn)', example: '50' },
    ],
    previewHeaders: ['Mã sản phẩm', 'Số lượng nhập thêm'],
    previewRows: [
      ['SP-MAU-001', '50'],
      ['SP-MAU-002', '120'],
    ],
  },
  {
    value: 'orders',
    label: 'Đơn hàng',
    icon: ShoppingCart,
    canImport: false,
    canExport: true,
    needsDateRange: true,
  },
  {
    value: 'sales',
    label: 'Doanh thu',
    icon: BarChart3,
    canImport: false,
    canExport: true,
    needsDateRange: true,
  },
];

const fmtDate = (iso) =>
  iso
    ? new Date(iso).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

const statusLabel = (s) =>
  ({
    completed: 'Thành công',
    processing: 'Đang xử lý',
    failed: 'Thất bại',
    pending: 'Chờ xử lý',
  }[s] || s);

const statusClass = (s) =>
  ({
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    processing: 'bg-blue-50 text-blue-700 border-blue-200',
    failed: 'bg-red-50 text-red-700 border-red-200',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
  }[s] || 'bg-slate-100 text-slate-700 border-slate-200');

const DataTypeCard = ({ dt, selected, onClick }) => {
  const Icon = dt.icon;
  const isSelected = selected === dt.value;
  return (
    <button
      type="button"
      onClick={() => onClick(dt.value)}
      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left transition ${
        isSelected
          ? 'border-[#d4af37] bg-[#fdf8e6] text-[#735309]'
          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-[#b8860b]' : 'text-slate-400'}`} />
        <span className="text-xs font-semibold">{dt.label}</span>
      </div>
      {isSelected && (
        <span className="w-1.5 h-1.5 rounded-full bg-[#b8860b]" />
      )}
    </button>
  );
};

const DropZone = ({ onFile, loading, fileName }) => {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef();

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragging(false);
      const f = e.dataTransfer.files[0];
      if (f) onFile(f);
    },
    [onFile]
  );

  return (
    <div
      role="button"
      tabIndex={loading ? -1 : 0}
      aria-disabled={loading}
      aria-label={fileName ? `File đã chọn: ${fileName}` : 'Chọn file để nhập dữ liệu'}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => !loading && inputRef.current?.click()}
      onKeyDown={(e) => {
        if (!loading && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={`border-2 border-dashed rounded-xl p-8 sm:p-10 text-center cursor-pointer transition ${
        dragging
          ? 'border-blue-500 bg-blue-50/60'
          : 'border-slate-300 bg-white hover:border-blue-500 hover:bg-blue-50/30'
      } ${loading ? 'pointer-events-none opacity-60' : ''}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => onFile(e.target.files[0])}
      />
      <div className="flex flex-col items-center gap-2 text-slate-500">
        {loading ? (
          <Loader2 className="w-7 h-7 text-[#b8860b] animate-spin" />
        ) : (
          <FileUp className={`w-8 h-8 ${dragging ? 'text-[#926a09]' : 'text-[#b8860b]'}`} />
        )}
        <p className="text-xs font-semibold text-slate-700">
          {loading ? 'Đang xử lý file...' : fileName || 'Kéo thả file vào đây hoặc nhấn để chọn'}
        </p>
        {!loading && !fileName && (
          <p className="text-[11px] text-slate-400">Định dạng hỗ trợ: .xlsx, .xls, .csv (tối đa 10 MB)</p>
        )}
      </div>
    </div>
  );
};

const ImportResult = ({ result }) => {
  if (!result) return null;
  const { job, errors, errorDetails } = result;
  const success = !errors || errors.length === 0;
  const totalRows = job?.totalRows ?? job?.total_rows ?? 0;
  const successRows = job?.successRows ?? job?.success_rows ?? 0;
  const errorRows = job?.errorRows ?? job?.error_rows ?? 0;

  return (
    <div
      className={`rounded-lg border p-4 space-y-3 ${
        success ? 'border-emerald-200 bg-emerald-50/40' : 'border-red-200 bg-red-50/40'
      }`}
    >
      <div className="flex items-center gap-2">
        {success ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
        ) : (
          <XCircle className="w-4 h-4 text-red-600 shrink-0" />
        )}
        <p className={`text-xs font-bold ${success ? 'text-emerald-800' : 'text-red-800'}`}>
          {success
            ? `Nhập thành công ${successRows} dòng dữ liệu`
            : `Nhập thất bại – phát hiện ${errors?.length || 1} lỗi, không có dòng nào được lưu`}
        </p>
      </div>

      {job && (
        <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
          <div className="bg-white border border-slate-200 rounded-md p-2 text-center">
            <p className="font-bold text-slate-900 text-base">{totalRows}</p>
            <p className="text-[11px] text-slate-500">Tổng số dòng</p>
          </div>
          <div className="bg-white border border-emerald-200 rounded-md p-2 text-center">
            <p className="font-bold text-emerald-700 text-base">{successRows}</p>
            <p className="text-[11px] text-emerald-600">Thành công</p>
          </div>
          <div className="bg-white border border-red-200 rounded-md p-2 text-center">
            <p className="font-bold text-red-600 text-base">{errorRows}</p>
            <p className="text-[11px] text-red-500">Lỗi</p>
          </div>
        </div>
      )}

      {errorDetails?.length > 0 && (
        <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
          {errorDetails.map((e, i) => (
            <div
              key={i}
              className="flex items-start gap-1.5 text-xs text-red-700 bg-white border border-red-100 rounded-md px-2.5 py-1.5"
            >
              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-red-500" />
              <span>
                <strong className="font-semibold">Dòng {e.rowNumber}:</strong> {e.message}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const JobRow = ({ job }) => {
  const createdAt = job.createdAt || job.created_at;
  const dataType = job.dataType || job.data_type;
  const fileName = job.fileName || job.file_name;
  const totalRows = job.totalRows ?? job.total_rows ?? '—';
  const successRows = job.successRows ?? job.success_rows ?? '—';
  const errorRows = job.errorRows ?? job.error_rows ?? 0;

  return (
    <tr className="hover:bg-slate-50/80 transition">
      <td className="py-2.5 px-3.5 text-xs text-slate-500">{fmtDate(createdAt)}</td>
      <td className="py-2.5 px-3.5">
        <span
          className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded border font-semibold ${
            job.operation === 'import'
              ? 'bg-blue-50 text-blue-700 border-blue-200'
              : 'bg-slate-100 text-slate-700 border-slate-200'
          }`}
        >
          {job.operation === 'import' ? <FileUp className="w-3 h-3" /> : <FileDown className="w-3 h-3" />}
          {job.operation === 'import' ? 'Nhập' : 'Xuất'}
        </span>
      </td>
      <td className="py-2.5 px-3.5 text-xs font-medium text-slate-800 capitalize">
        {dataType === 'products'
          ? 'Sản phẩm'
          : dataType === 'categories'
          ? 'Danh mục'
          : dataType === 'inventory'
          ? 'Tồn kho'
          : dataType === 'orders'
          ? 'Đơn hàng'
          : dataType === 'sales'
          ? 'Doanh thu'
          : dataType}
      </td>
      <td className="py-2.5 px-3.5 text-xs text-slate-600 max-w-[160px] truncate" title={fileName}>
        {fileName || '---'}
      </td>
      <td className="py-2.5 px-3.5 text-xs text-right font-mono tabular-nums text-slate-700">{totalRows}</td>
      <td className="py-2.5 px-3.5 text-xs text-right font-mono tabular-nums text-emerald-700">{successRows}</td>
      <td className="py-2.5 px-3.5 text-xs text-right font-mono tabular-nums text-red-600">{errorRows > 0 ? errorRows : '—'}</td>
      <td className="py-2.5 px-3.5">
        <span className={`inline-flex text-[11px] px-2 py-0.5 rounded border font-semibold ${statusClass(job.status)}`}>
          {statusLabel(job.status)}
        </span>
      </td>
    </tr>
  );
};

export const DataExchangePage = () => {
  const { hasPermission } = useAuth();
  const canImport = hasPermission('data_exchange.import');
  const canExport = hasPermission('data_exchange.export');
  const canReadJobs = hasPermission('data_exchange.jobs.read');
  const firstAllowedTab = canImport ? 'import' : canExport ? 'export' : 'jobs';
  const [activeTab, setActiveTab] = useState(firstAllowedTab);
  const [selectedType, setSelectedType] = useState('products');

  // Import state
  const [importFileState, setImportFileState] = useState(null);
  const [warehouseId, setWarehouseId] = useState('');
  const [warehouses, setWarehouses] = useState([]);
  const [warehouseLoadError, setWarehouseLoadError] = useState('');
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [downloadingTemplateKey, setDownloadingTemplateKey] = useState('');

  const handleDownloadTemplate = async (typeValue, format = 'xlsx') => {
    const dt = DATA_TYPES.find((d) => d.value === typeValue);
    if (!dt) return;
    const key = `${typeValue}-${format}`;
    setDownloadingTemplateKey(key);
    try {
      const blob = await downloadImportTemplate(typeValue, format);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${dt.templateFilename || `mau_${typeValue}`}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      if (format === 'csv' && dt.templateCsv) {
        downloadCsv(`${dt.templateFilename || `mau_${typeValue}`}.csv`, dt.templateCsv);
      }
    } finally {
      setDownloadingTemplateKey('');
    }
  };

  // Export state
  const [exportType, setExportType] = useState('products');
  const [exportFormat, setExportFormat] = useState('xlsx');
  const [exWarehouseId, setExWarehouseId] = useState('');
  const [exFrom, setExFrom] = useState('');
  const [exTo, setExTo] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportMsg, setExportMsg] = useState(null);

  // Jobs state
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [jobsMeta, setJobsMeta] = useState({ page: 1, totalPages: 1 });

  const currentDT = DATA_TYPES.find((d) => d.value === selectedType);
  const currentExDT = DATA_TYPES.find((d) => d.value === exportType);

  const fetchJobs = useCallback(async (page = 1) => {
    if (!canReadJobs) return;
    setJobsLoading(true);
    try {
      const res = await listJobs({ page, limit: 15 });
      setJobs(res?.data || []);
      setJobsMeta(res?.pagination || { page: 1, totalPages: 1 });
    } catch {
      /* silent */
    } finally {
      setJobsLoading(false);
    }
  }, [canReadJobs]);

  useEffect(() => {
    inventoryApi
      .getWarehouses()
      .then((res) => {
        const list = res?.data || [];
        setWarehouses(list);
        setWarehouseLoadError('');
        if (list.length > 0) {
          setWarehouseId((prev) => prev || list[0].id);
          setExWarehouseId((prev) => prev || list[0].id);
        }
      })
      .catch(() => setWarehouseLoadError('Không tải được danh sách kho. Vui lòng tải lại trang.'));
  }, []);

  useEffect(() => {
    if (activeTab === 'jobs') fetchJobs(1);
  }, [activeTab, fetchJobs]);

  const handleFileSelect = (f) => {
    setImportFileState(f);
    setImportResult(null);
  };

  const handleImport = async () => {
    if (!canImport || !importFileState) return;
    setImporting(true);
    setImportResult(null);
    try {
      const res = await importFile(selectedType, importFileState, warehouseId || undefined);
      setImportResult(res);
    } catch (err) {
      const apiResult = err.details;
      if (apiResult && (apiResult.job || apiResult.errors || apiResult.errorDetails)) {
        setImportResult({
          job: apiResult.job || null,
          errors: apiResult.errors?.length ? apiResult.errors : [err.message],
          errorDetails: apiResult.errorDetails?.length
            ? apiResult.errorDetails
            : [{ rowNumber: 0, message: err.message }],
        });
      } else {
        setImportResult({
          errors: [err.message],
          errorDetails: [{ rowNumber: 0, message: err.message }],
          job: null,
        });
      }
    } finally {
      setImporting(false);
    }
  };

  const handleExport = async () => {
    if (!canExport) return;
    setExporting(true);
    setExportMsg(null);
    const params = { format: exportFormat };
    if (currentExDT?.needsWarehouse) params.warehouseId = exWarehouseId;
    if (currentExDT?.needsDateRange) {
      params.from = exFrom;
      params.to = exTo;
    }
    try {
      const blob = await exportFile(exportType, params);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const slugMap = {
        products: 'bao-cao-san-pham',
        categories: 'bao-cao-danh-muc',
        inventory: 'bao-cao-ton-kho',
        orders: 'bao-cao-don-hang',
        sales: 'bao-cao-doanh-thu',
      };
      const vnDate = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Ho_Chi_Minh',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(new Date()).replace(/\//g, '-');
      a.download = `${slugMap[exportType] || exportType}_${vnDate}.${exportFormat}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setExportMsg({
        ok: true,
        text: `Xuất dữ liệu ${currentExDT?.label.toLowerCase()} thành công (.${exportFormat.toUpperCase()})`,
      });
    } catch (err) {
      setExportMsg({ ok: false, text: err.message || 'Xuất dữ liệu thất bại' });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-[1680px] mx-auto p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">Trang chủ › Hệ thống › <span className="font-semibold text-slate-700">Nhập / Xuất dữ liệu</span></p>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 mt-1 flex items-center gap-2.5">
            <FileSpreadsheet className="w-6 h-6 text-[#b8860b]" />
            <span>Nhập / Xuất Dữ liệu Hàng loạt</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Đồng bộ hàng loạt danh mục sản phẩm, tồn kho và xuất báo cáo Excel/CSV
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex flex-wrap items-center gap-1 bg-white border border-slate-200 p-1 rounded-xl shadow-2xs">
          {canImport && <button
            type="button"
            onClick={() => setActiveTab('import')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === 'import'
                ? 'bg-[#fdf8e6] text-[#926a09] border border-[#f7e08f]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileUp className="w-3.5 h-3.5" />
            <span>Nhập dữ liệu</span>
          </button>}
          {canExport && <button
            type="button"
            onClick={() => setActiveTab('export')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === 'export'
                ? 'bg-[#fdf8e6] text-[#926a09] border border-[#f7e08f]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Xuất dữ liệu</span>
          </button>}
          {canReadJobs && <button
            type="button"
            onClick={() => setActiveTab('jobs')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === 'jobs'
                ? 'bg-[#fdf8e6] text-[#926a09] border border-[#f7e08f]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Lịch sử</span>
          </button>}
        </div>
      </div>

      <div className="space-y-5">
      {/* TAB 1: NHẬP DỮ LIỆU */}
      {activeTab === 'import' && (
        <div className="space-y-5">
          {/* Bộ 3 file mẫu tải nhanh cho Danh mục, Sản phẩm, Tồn kho */}
          <div className="rounded-xl border border-[#f0dfa6] bg-[#fffdf5] p-4 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#926a09] flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4 h-4 text-[#b8860b]" />
                  <span>Tải file mẫu nhập dữ liệu (Có sẵn ví dụ & sheet hướng dẫn)</span>
                </h2>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Nhập lần đầu nên làm theo thứ tự: <strong>1. Danh mục</strong> → <strong>2. Sản phẩm</strong> → <strong>3. Tồn kho</strong>. File Excel (.xlsx) có sẵn dòng mẫu và sheet hướng dẫn chi tiết từng cột.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {DATA_TYPES.filter((d) => d.canImport).map((dt) => {
                const Icon = dt.icon;
                const isCurrent = selectedType === dt.value;
                const loadingXlsx = downloadingTemplateKey === `${dt.value}-xlsx`;
                const loadingCsv = downloadingTemplateKey === `${dt.value}-csv`;
                return (
                  <div
                    key={`tpl-${dt.value}`}
                    className={`rounded-xl border p-3 bg-white flex flex-col justify-between gap-2.5 transition ${
                      isCurrent ? 'border-[#d4af37] ring-1 ring-[#d4af37]/30' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-[#fdf8e6] border border-[#f7e08f] text-[#b8860b] flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                            Bước {dt.stepOrder}
                          </span>
                          <span className="text-xs font-bold text-slate-900">Mẫu {dt.label}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{dt.shortDesc}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={Boolean(downloadingTemplateKey)}
                        onClick={() => handleDownloadTemplate(dt.value, 'xlsx')}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#b8860b] hover:bg-[#9a7009] text-white text-[11px] font-semibold transition disabled:opacity-50"
                      >
                        {loadingXlsx ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>Tải Excel (.xlsx)</span>
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(downloadingTemplateKey)}
                        onClick={() => handleDownloadTemplate(dt.value, 'csv')}
                        className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-medium transition disabled:opacity-50"
                      >
                        {loadingCsv ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Download className="w-3 h-3 text-slate-500" />
                        )}
                        <span>.csv</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 lg:gap-6">
          {/* Cột trái: Chọn loại dữ liệu & Hướng dẫn cột */}
          <div className="lg:col-span-2 space-y-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
              1. Chọn loại dữ liệu muốn nhập
            </span>
            <div className="space-y-1.5">
              {DATA_TYPES.filter((d) => d.canImport).map((dt) => (
                <DataTypeCard
                  key={dt.value}
                  dt={dt}
                  selected={selectedType}
                  onClick={(v) => {
                    setSelectedType(v);
                    setImportFileState(null);
                    setImportResult(null);
                  }}
                />
              ))}
            </div>

            {currentDT && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Info className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>Hướng dẫn điền cột — {currentDT.label}</span>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(downloadingTemplateKey)}
                    onClick={() => handleDownloadTemplate(currentDT.value, 'xlsx')}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#926a09] hover:underline"
                  >
                    <Download className="w-3 h-3" />
                    <span>Tải mẫu</span>
                  </button>
                </div>

                <div className="divide-y divide-slate-100 border border-slate-100 rounded-lg overflow-hidden">
                  {currentDT.columnGuides?.map((col) => (
                    <div key={col.label} className="p-2.5 bg-white hover:bg-slate-50/70 transition space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 truncate">{col.label}</span>
                        <span
                          className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                            col.required
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-slate-50 text-slate-500 border-slate-200'
                          }`}
                        >
                          {col.required ? 'Bắt buộc' : 'Không bắt buộc'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-snug">{col.rule}</p>
                      <p className="text-[11px] text-slate-600">
                        Ví dụ: <span className="font-semibold text-[#926a09] bg-[#fdf8e6] px-1.5 py-0.5 rounded">{col.example}</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Cột phải: Upload & Xem trước ví dụ */}
          <div className="lg:col-span-3 space-y-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
              2. Chọn file và nhập dữ liệu ({currentDT?.label})
            </span>

            {currentDT?.needsWarehouse && (
              <div>
                <label htmlFor="import-warehouse" className="block text-xs font-semibold text-slate-700 mb-1">
                  Kho áp dụng <span className="text-red-500">*</span>
                </label>
                <select
                  id="import-warehouse"
                  value={warehouseId}
                  onChange={(e) => setWarehouseId(e.target.value)}
                  disabled={!warehouses.length}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white text-slate-900 focus:outline-none focus:border-blue-600 disabled:bg-slate-100"
                >
                  {!warehouses.length && <option value="">Chưa có kho để lựa chọn</option>}
                  {warehouses.map((warehouse) => (
                    <option key={warehouse.id} value={warehouse.id}>
                      {warehouse.name} ({warehouse.code})
                    </option>
                  ))}
                </select>
                {warehouseLoadError && <p className="mt-1 text-[11px] text-red-600">{warehouseLoadError}</p>}
                <p className="mt-1 text-[11px] text-slate-500">
                  Số lượng trong file sẽ được cộng dồn vào tồn kho hiện tại tại kho này.
                </p>
              </div>
            )}

            <DropZone
              onFile={handleFileSelect}
              loading={importing}
              fileName={importFileState?.name}
            />

            {importFileState && !importing && (
              <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-3.5 py-2 shadow-2xs">
                <div className="flex items-center gap-2 min-w-0">
                  <FileSpreadsheet className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="text-xs font-medium text-slate-800 truncate">
                    {importFileState.name}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    ({(importFileState.size / 1024).toFixed(1)} KB)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setImportFileState(null);
                    setImportResult(null);
                  }}
                  className="text-xs text-slate-400 hover:text-red-600 transition"
                >
                  Xóa
                </button>
              </div>
            )}

            <button
              type="button"
              id="btn-import-submit"
              onClick={handleImport}
              disabled={
                !importFileState ||
                importing ||
                (currentDT?.needsWarehouse && !warehouseId.trim())
              }
              className="wm-btn wm-btn-primary !h-10 w-full"
            >
              {importing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang xử lý dữ liệu...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>Kiểm tra và nhập dữ liệu</span>
                </>
              )}
            </button>

            <ImportResult result={importResult} />

            {/* Xem trước ví dụ bảng mẫu */}
            {currentDT?.previewRows?.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
                <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-700">
                    Ví dụ bảng dữ liệu chuẩn trong file ({currentDT.label})
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Giữ nguyên dòng tiêu đề đầu tiên
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-[11px] text-left">
                    <thead className="bg-slate-800 text-white">
                      <tr>
                        {currentDT.previewHeaders.map((headerLabel) => (
                          <th key={headerLabel} className="px-3 py-2 font-semibold whitespace-nowrap">
                            {headerLabel}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {currentDT.previewRows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-50/70">
                          {row.map((val, cIdx) => (
                            <td key={cIdx} className="px-3 py-2 whitespace-nowrap">
                              {val}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
          </div>
        </div>
      )}

      {/* TAB 2: XUẤT DỮ LIỆU */}
      {activeTab === 'export' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 lg:gap-6">
          {/* Cột trái: Chọn loại dữ liệu */}
          <div className="lg:col-span-2 space-y-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
              1. Loại dữ liệu cần xuất
            </span>
            <div className="space-y-1.5">
              {DATA_TYPES.filter((d) => d.canExport).map((dt) => (
                <DataTypeCard
                  key={dt.value}
                  dt={dt}
                  selected={exportType}
                  onClick={setExportType}
                />
              ))}
            </div>
          </div>

          {/* Cột phải: Cấu hình và xuất */}
          <div className="lg:col-span-3 space-y-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
              2. Cấu hình & Tải file
            </span>

            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 shadow-2xs">
              {/* Định dạng file */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Định dạng xuất
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { val: 'xlsx', label: 'Excel (.xlsx)', desc: 'Định dạng bảng tính' },
                    { val: 'csv', label: 'CSV (.csv)', desc: 'Dữ liệu thuần UTF-8' },
                  ].map((f) => (
                    <button
                      key={f.val}
                      type="button"
                      onClick={() => setExportFormat(f.val)}
                      className={`p-3 rounded-lg border text-left transition ${
                        exportFormat === f.val
                          ? 'border-blue-600 bg-blue-50/50 text-blue-700'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="text-xs font-semibold">{f.label}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{f.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Warehouse selector nếu cần */}
              {currentExDT?.needsWarehouse && (
                <div>
                  <label htmlFor="export-warehouse" className="block text-xs font-semibold text-slate-700 mb-1">
                    Kho cần xuất dữ liệu <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="export-warehouse"
                    value={exWarehouseId}
                    onChange={(e) => setExWarehouseId(e.target.value)}
                    disabled={!warehouses.length}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white text-slate-900 focus:outline-none focus:border-blue-600 disabled:bg-slate-100"
                  >
                    {!warehouses.length && <option value="">Chưa có kho để lựa chọn</option>}
                    {warehouses.map((warehouse) => (
                      <option key={warehouse.id} value={warehouse.id}>
                        {warehouse.name} ({warehouse.code})
                      </option>
                    ))}
                  </select>
                  {warehouseLoadError && <p className="mt-1 text-[11px] text-red-600">{warehouseLoadError}</p>}
                </div>
              )}

              {/* Date range nếu cần */}
              {currentExDT?.needsDateRange && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Khoảng thời gian <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <span className="text-[11px] text-slate-500 block mb-1">Từ ngày</span>
                      <input
                        type="date"
                        value={exFrom}
                        onChange={(e) => setExFrom(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs bg-white text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 block mb-1">Đến ngày</span>
                      <input
                        type="date"
                        value={exTo}
                        onChange={(e) => setExTo(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs bg-white text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  {/* Nút chọn nhanh */}
                  <div className="flex gap-1.5 mt-2">
                    {[
                      { label: '7 ngày qua', days: 7 },
                      { label: '30 ngày qua', days: 30 },
                      { label: 'Tháng này', days: 0, thisMonth: true },
                    ].map((q) => (
                      <button
                        key={q.label}
                        type="button"
                        onClick={() => {
                          const to = new Date();
                          let from;
                          if (q.thisMonth) {
                            from = new Date(to.getFullYear(), to.getMonth(), 1);
                          } else {
                            from = new Date(to);
                            from.setDate(to.getDate() - q.days);
                          }
                          setExFrom(from.toISOString().slice(0, 10));
                          setExTo(to.toISOString().slice(0, 10));
                        }}
                        className="text-[11px] bg-slate-100 hover:bg-slate-200 border border-slate-200 px-2 py-0.5 rounded text-slate-600 transition"
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                id="btn-export-submit"
                onClick={handleExport}
                disabled={
                  exporting ||
                  (currentExDT?.needsWarehouse && !exWarehouseId.trim()) ||
                  (currentExDT?.needsDateRange && (!exFrom || !exTo))
                }
                className="wm-btn wm-btn-primary !h-10 w-full"
              >
                {exporting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang tạo file...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Xuất dữ liệu {currentExDT?.label} (.{exportFormat.toUpperCase()})</span>
                  </>
                )}
              </button>

              {exportMsg && (
                <div
                  className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
                    exportMsg.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}
                >
                  {exportMsg.ok ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0 text-red-600" />
                  )}
                  <span>{exportMsg.text}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LỊCH SỬ TÁC VỤ */}
      {activeTab === 'jobs' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Lịch sử tác vụ nhập / xuất
            </span>
            <button
              type="button"
              onClick={() => fetchJobs(jobsMeta.page)}
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition shadow-2xs flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${jobsLoading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="bg-slate-50/70 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-3.5">Thời gian</th>
                    <th className="py-3 px-3.5">Thao tác</th>
                    <th className="py-3 px-3.5">Loại dữ liệu</th>
                    <th className="py-3 px-3.5">Tên file</th>
                    <th className="py-3 px-3.5 text-right">Tổng dòng</th>
                    <th className="py-3 px-3.5 text-right">Thành công</th>
                    <th className="py-3 px-3.5 text-right">Lỗi</th>
                    <th className="py-3 px-3.5">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {jobsLoading ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        Đang tải danh sách tác vụ...
                      </td>
                    </tr>
                  ) : jobs.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        Chưa có lịch sử nhập hoặc xuất dữ liệu
                      </td>
                    </tr>
                  ) : (
                    jobs.map((job) => <JobRow key={job.id} job={job} />)
                  )}
                </tbody>
              </table>
            </div>

            {jobsMeta.totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-xs text-slate-500">
                <span>
                  Trang {jobsMeta.page} / {jobsMeta.totalPages}
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={jobsMeta.page <= 1}
                    onClick={() => fetchJobs(jobsMeta.page - 1)}
                    className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 disabled:opacity-40 transition"
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={jobsMeta.page >= jobsMeta.totalPages}
                    onClick={() => fetchJobs(jobsMeta.page + 1)}
                    className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 disabled:opacity-40 transition"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      </div>
      </div>
    </div>
  );
};
