import React, { useState, useEffect, useCallback } from 'react';
import QRCode from 'qrcode';
import { inventoryApi } from '../api/inventoryApi';
import { IotCameraScannerModal } from '../components/inventory/IotCameraScannerModal';
import { WarehouseDocumentPrintModal } from '../components/inventory/WarehouseDocumentPrintModal';
import { ModalPortal } from '../components/common/Modal';
import { useAuth } from '../context/AuthContext';
import { formatNumber } from '../utils/formatters';
import {
  FileCheck,
  CheckCircle2,
  XCircle,
  Clock,
  QrCode,
  Camera,
  Search,
  RefreshCw,
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  Printer,
  X,
  ChevronRight,
} from 'lucide-react';

export const WarehouseApprovalsPage = () => {
  const { hasPermission } = useAuth();
  const canApprove = hasPermission('warehouse.documents.approve');

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [statusFilter, setStatusFilter] = useState('pending');
  const [typeFilter, setTypeFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedDoc, setSelectedDoc] = useState(null);

  const [rejectingDocId, setRejectingDocId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const [qrModalDoc, setQrModalDoc] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [isCameraScannerOpen, setIsCameraScannerOpen] = useState(false);
  const [printingDoc, setPrintingDoc] = useState(null);
  const [loadingPrintId, setLoadingPrintId] = useState('');

  useEffect(() => {
    if (!qrModalDoc) {
      setQrDataUrl('');
      return;
    }
    const token = qrModalDoc.qr_code || qrModalDoc.document_number;
    QRCode.toDataURL(token, { width: 240, margin: 2, color: { dark: '#0f172a', light: '#ffffff' } })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [qrModalDoc]);

  const fetchDocuments = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = { limit: 100 };
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.type = typeFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await inventoryApi.getDocuments(params);
      setDocuments(res?.data || []);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Không thể tải danh sách phiếu kho');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, searchQuery]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const openDetail = async (docId) => {
    try {
      const res = await inventoryApi.getDocumentDetail(docId);
      setSelectedDoc(res?.data || null);
    } catch {
      setError('Không thể tải chi tiết chứng từ');
    }
  };

  const openPrintDoc = async (docId) => {
    try {
      setLoadingPrintId(docId);
      setError('');
      const res = await inventoryApi.getDocumentDetail(docId);
      setPrintingDoc(res?.data || null);
    } catch {
      setError('Không thể tải dữ liệu in phiếu kho');
    } finally {
      setLoadingPrintId('');
    }
  };

  const handleApprove = async (docId) => {
    if (!window.confirm('Xác nhận phê duyệt yêu cầu này? Mã phiếu và mã QR sẽ được tạo tự động.')) {
      return;
    }
    try {
      setActionLoading(true);
      setError('');
      const res = await inventoryApi.approveDocument(docId);
      setSuccessMessage(`Đã phê duyệt thành công phiếu ${res?.data?.document_number || ''}`);
      if (selectedDoc && selectedDoc.id === docId) {
        setSelectedDoc(res?.data);
      }
      fetchDocuments();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Phê duyệt thất bại');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      setRejectError('Vui lòng nhập lý do từ chối yêu cầu.');
      return;
    }
    try {
      setActionLoading(true);
      setRejectError('');
      setError('');
      const res = await inventoryApi.rejectDocument(rejectingDocId, rejectReason.trim());
      setSuccessMessage(`Đã từ chối phiếu ${res?.data?.document_number || ''}`);
      setRejectingDocId(null);
      setRejectReason('');
      if (selectedDoc && selectedDoc.id === rejectingDocId) {
        setSelectedDoc(res?.data);
      }
      fetchDocuments();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Từ chối thất bại');
    } finally {
      setActionLoading(false);
    }
  };

  const statusBadge = (status) => {
    switch (status) {
      case 'pending':
        return (
          <span className="wm-badge wm-badge-warning">
            <Clock className="w-3 h-3" /> Chờ duyệt
          </span>
        );
      case 'approved':
        return (
          <span className="wm-badge wm-badge-gold">
            <CheckCircle2 className="w-3 h-3" /> Đã duyệt
          </span>
        );
      case 'rejected':
        return (
          <span className="wm-badge wm-badge-danger">
            <XCircle className="w-3 h-3" /> Từ chối
          </span>
        );
      case 'completed':
        return (
          <span className="wm-badge wm-badge-success">
            <CheckCircle2 className="w-3 h-3" /> Hoàn tất
          </span>
        );
      case 'draft':
        return <span className="wm-badge wm-badge-neutral">Bản nháp</span>;
      default:
        return <span className="text-xs text-slate-500">{status}</span>;
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-[1680px] mx-auto p-4 sm:p-6 space-y-5">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500">
              <span>Trang chủ</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span>Kho & Hàng hóa</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-semibold text-slate-700">Duyệt phiếu kho & QR</span>
            </nav>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 mt-1 flex items-center gap-2.5">
              <FileCheck className="w-6 h-6 text-[#b8860b] shrink-0" />
              <span>Phê duyệt Chứng từ Nhập / Xuất Kho</span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Xét duyệt phiếu nhập hàng, xuất kho nội bộ và sinh mã QR xác thực đối soát thiết bị IoT ESP32-CAM
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCameraScannerOpen(true)}
              className="wm-btn wm-btn-dark"
            >
              <Camera className="w-3.5 h-3.5 text-[#f7d268]" />
              <span>Quét QR (IoT / Web)</span>
            </button>

            <button
              type="button"
              onClick={fetchDocuments}
              disabled={loading}
              className="wm-btn wm-btn-primary"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>
        </header>

        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {successMessage && (
          <div role="status" className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Unified Table & Filter Card */}
        <section className="wm-card overflow-hidden">
          <div className="p-4 border-b border-slate-100 space-y-3">
            {/* Status Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 pb-3 border-b border-slate-100">
              {[
                { key: 'pending', label: 'Chờ duyệt' },
                { key: 'approved', label: 'Đã duyệt' },
                { key: 'completed', label: 'Đã hoàn tất' },
                { key: 'rejected', label: 'Bị từ chối' },
                { key: '', label: 'Tất cả phiếu' },
              ].map((tab) => {
                const active = statusFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                      active
                        ? 'bg-[#0f172a] text-white shadow-2xs'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Search & Type */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-semibold">Loại chứng từ:</span>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  aria-label="Lọc theo loại phiếu kho"
                  className="wm-field !h-9"
                >
                  <option value="">Tất cả loại phiếu</option>
                  <option value="receipt">Phiếu nhập kho</option>
                  <option value="issue">Phiếu xuất kho</option>
                </select>
              </div>

              <div className="relative flex-1 sm:max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm mã phiếu, ghi chú..."
                  className="wm-field !h-9 w-full pl-9"
                />
              </div>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {loading ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Đang tải danh sách yêu cầu kho...
              </div>
            ) : documents.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Không có chứng từ nào phù hợp với bộ lọc.
              </div>
            ) : (
              documents.map((doc) => {
                const isReceipt = doc.type === 'receipt';
                return (
                  <div key={doc.id} className="p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-mono font-bold text-xs text-slate-900">
                        {isReceipt ? (
                          <ArrowDownLeft className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4 text-[#b8860b] shrink-0" />
                        )}
                        <span>{doc.document_number}</span>
                      </div>
                      {statusBadge(doc.status)}
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className={`wm-badge ${isReceipt ? 'wm-badge-success' : 'wm-badge-gold'}`}>
                        {isReceipt ? 'Phiếu nhập kho' : 'Phiếu xuất kho'}
                      </span>
                      <span className="text-slate-600 font-medium tabular-nums">
                        {doc.item_lines} dòng • Tổng SL: <strong>{formatNumber(doc.total_quantity)}</strong>
                      </span>
                    </div>
                    {doc.note && (
                      <div className="text-[11px] text-slate-500 line-clamp-2 bg-slate-50 p-2 rounded-lg">
                        {doc.note}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <span className="text-[11px] text-slate-500">
                        {doc.creator_name || 'Nhân viên kho'} •{' '}
                        {new Date(doc.created_at).toLocaleDateString('vi-VN')}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetail(doc.id)}
                          className="wm-btn wm-btn-ghost !h-7 !px-2.5 text-xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Chi tiết</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openPrintDoc(doc.id)}
                          disabled={loadingPrintId === doc.id}
                          className="wm-act border border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-50"
                          title="In / Xuất phiếu"
                          aria-label="In phiếu nhập xuất kho"
                        >
                          {loadingPrintId === doc.id ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Printer className="w-3.5 h-3.5" />
                          )}
                        </button>
                        {doc.qr_code && (
                          <button
                            type="button"
                            onClick={() => setQrModalDoc(doc)}
                            className="wm-act border border-[#f7e08f] bg-[#fdf8e6] text-[#926a09]"
                            aria-label="Xem mã QR"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canApprove && doc.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleApprove(doc.id)}
                              disabled={actionLoading}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold text-xs"
                            >
                              Duyệt
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectingDocId(doc.id);
                                setRejectReason('');
                                setRejectError('');
                              }}
                              disabled={actionLoading}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-semibold text-xs"
                            >
                              Từ chối
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="wm-table min-w-[860px]">
              <thead>
                <tr>
                  <th>Mã chứng từ</th>
                  <th>Loại phiếu</th>
                  <th>Kho hàng</th>
                  <th>Người lập & Thời gian</th>
                  <th className="text-center">Số dòng SP</th>
                  <th className="text-center">Tổng SL</th>
                  <th>Trạng thái</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {loading ? (
                  <tr>
                    <td colSpan="8" className="py-12 text-center text-slate-400">
                      <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#b8860b]" />
                      Đang tải danh sách yêu cầu kho...
                    </td>
                  </tr>
                ) : documents.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="py-12 text-center text-slate-400">
                      Không có chứng từ nào phù hợp với bộ lọc.
                    </td>
                  </tr>
                ) : (
                  documents.map((doc) => {
                    const isReceipt = doc.type === 'receipt';
                    return (
                      <tr key={doc.id}>
                        <td>
                          <div className="flex items-center gap-1.5 font-mono font-bold text-slate-900">
                            {isReceipt ? (
                              <ArrowDownLeft className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : (
                              <ArrowUpRight className="w-4 h-4 text-[#b8860b] shrink-0" />
                            )}
                            <span>{doc.document_number}</span>
                          </div>
                          {doc.note && (
                            <div className="text-[11px] text-slate-500 font-sans truncate max-w-[200px] mt-0.5">
                              {doc.note}
                            </div>
                          )}
                        </td>

                        <td>
                          <span className={`wm-badge ${isReceipt ? 'wm-badge-success' : 'wm-badge-gold'}`}>
                            {isReceipt ? 'Nhập kho' : 'Xuất kho'}
                          </span>
                        </td>

                        <td className="font-semibold text-slate-800">
                          {doc.warehouse_name || doc.warehouse_code}
                        </td>

                        <td>
                          <div className="font-semibold text-slate-900">
                            {doc.creator_name || 'Nhân viên kho'}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {new Date(doc.created_at).toLocaleString('vi-VN')}
                          </div>
                        </td>

                        <td className="text-center font-medium text-slate-700">{doc.item_lines}</td>
                        <td className="text-center font-extrabold text-slate-900">
                          {formatNumber(doc.total_quantity)}
                        </td>

                        <td>
                          <div className="flex flex-col items-start gap-1">
                            {statusBadge(doc.status)}
                            {doc.qr_scanned_at && (
                              <span
                                className="wm-badge wm-badge-success !text-[10px]"
                                title={`Đã quét xác thực QR lúc ${new Date(doc.qr_scanned_at).toLocaleString('vi-VN')}`}
                              >
                                <QrCode className="w-2.5 h-2.5" /> Đã quét QR IoT
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openDetail(doc.id)}
                              className="wm-act border border-slate-200"
                              title="Xem chi tiết"
                              aria-label="Xem chi tiết chứng từ"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => openPrintDoc(doc.id)}
                              disabled={loadingPrintId === doc.id}
                              className="wm-act border border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-50"
                              title="In / Xuất phiếu kho"
                              aria-label="In phiếu nhập xuất kho"
                            >
                              {loadingPrintId === doc.id ? (
                                <RefreshCw className="w-4 h-4 animate-spin" />
                              ) : (
                                <Printer className="w-4 h-4" />
                              )}
                            </button>

                            {doc.qr_code && (
                              <button
                                type="button"
                                onClick={() => setQrModalDoc(doc)}
                                className="wm-act border border-[#f7e08f] bg-[#fdf8e6] text-[#926a09]"
                                title="Xem mã QR"
                                aria-label="Xem mã QR phiếu kho"
                              >
                                <QrCode className="w-4 h-4" />
                              </button>
                            )}

                            {canApprove && doc.status === 'pending' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleApprove(doc.id)}
                                  disabled={actionLoading}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition flex items-center gap-1"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Duyệt</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRejectingDocId(doc.id);
                                    setRejectReason('');
                                    setRejectError('');
                                  }}
                                  disabled={actionLoading}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition flex items-center gap-1"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>Từ chối</span>
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* DETAIL MODAL */}
      {selectedDoc && (
        <ModalPortal>
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-slate-950/60 backdrop-blur-2xs"
          onMouseDown={() => setSelectedDoc(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-200 max-h-[90dvh] overflow-y-auto overscroll-contain"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                  <span>Phiếu {selectedDoc.type === 'receipt' ? 'Nhập kho' : 'Xuất kho'}:</span>
                  <span className="font-mono text-[#926a09]">{selectedDoc.document_number}</span>
                </h3>
                <div className="text-xs text-slate-500 mt-0.5">
                  Kho: <span className="font-semibold text-slate-700">{selectedDoc.warehouse_name}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                aria-label="Đóng chi tiết phiếu"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-400 block text-[11px]">Trạng thái:</span>
                <div className="mt-1">{statusBadge(selectedDoc.status)}</div>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Người tạo:</span>
                <span className="font-semibold text-slate-800 mt-1 block">
                  {selectedDoc.creator_name || 'Nhân viên'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Ngày tạo:</span>
                <span className="text-slate-700 tabular-nums mt-1 block">
                  {new Date(selectedDoc.created_at).toLocaleDateString('vi-VN')}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Mã QR phiếu:</span>
                {selectedDoc.qr_code ? (
                  <button
                    type="button"
                    onClick={() => setQrModalDoc(selectedDoc)}
                    className="text-[#926a09] font-bold underline text-xs mt-1"
                  >
                    Mở mã QR
                  </button>
                ) : (
                  <span className="text-slate-400 mt-1 block">Chưa sinh</span>
                )}
              </div>
            </div>

            {selectedDoc.rejection_reason && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 space-y-1">
                <span className="font-bold">Lý do từ chối:</span>
                <p>{selectedDoc.rejection_reason}</p>
                <div className="text-[11px] text-rose-500">
                  Từ chối bởi {selectedDoc.rejecter_name} lúc{' '}
                  {new Date(selectedDoc.rejected_at).toLocaleString('vi-VN')}
                </div>
              </div>
            )}

            {selectedDoc.note && (
              <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl">
                <span className="font-semibold text-slate-700">Ghi chú:</span> {selectedDoc.note}
              </div>
            )}

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Danh sách mặt hàng ({selectedDoc.items?.length || 0})
              </h4>
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <table className="wm-table">
                  <thead>
                    <tr>
                      <th>Sản phẩm</th>
                      <th>SKU</th>
                      <th className="text-right">SL yêu cầu</th>
                      <th className="text-right">SL thực tế</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {selectedDoc.items?.map((it) => (
                      <tr key={it.id}>
                        <td className="font-medium text-slate-900">{it.name}</td>
                        <td className="font-mono text-[#926a09] font-semibold">{it.sku}</td>
                        <td className="text-right font-bold text-slate-800">{it.quantity}</td>
                        <td className="text-right font-extrabold text-emerald-700">
                          {it.actual_quantity !== null && it.actual_quantity !== undefined
                            ? it.actual_quantity
                            : '---'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPrintingDoc(selectedDoc)}
                className="wm-btn wm-btn-ghost"
              >
                <Printer className="w-4 h-4" />
                <span>In phiếu</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="wm-btn wm-btn-ghost"
              >
                Đóng
              </button>
              {canApprove && selectedDoc.status === 'pending' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setRejectingDocId(selectedDoc.id);
                      setRejectReason('');
                      setRejectError('');
                    }}
                    className="wm-btn bg-rose-600 hover:bg-rose-700 text-white"
                  >
                    Từ chối yêu cầu
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApprove(selectedDoc.id)}
                    className="wm-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    Duyệt yêu cầu
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* REJECT MODAL */}
      {rejectingDocId && (
        <ModalPortal>
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-2xs"
          onMouseDown={() => setRejectingDocId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl border border-slate-200 max-h-[90dvh] overflow-y-auto"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
              <XCircle className="w-5 h-5 text-rose-600" />
              <span>Từ chối yêu cầu kho</span>
            </h3>
            <p className="text-xs text-slate-600">
              Vui lòng nhập lý do từ chối để nhân viên kho nắm được thông tin.
            </p>
            {rejectError && (
              <div role="alert" className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {rejectError}
              </div>
            )}
            <textarea
              value={rejectReason}
              onChange={(e) => {
                setRejectReason(e.target.value);
                if (rejectError) setRejectError('');
              }}
              placeholder="Nhập lý do từ chối cụ thể..."
              rows={3}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-200"
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRejectingDocId(null)} className="wm-btn wm-btn-ghost">
                Hủy
              </button>
              <button
                type="button"
                onClick={handleReject}
                disabled={actionLoading}
                className="wm-btn bg-rose-600 hover:bg-rose-700 text-white"
              >
                Xác nhận từ chối
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* QR MODAL */}
      {qrModalDoc && (
        <ModalPortal>
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-2xs"
          onMouseDown={() => setQrModalDoc(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl border border-slate-200 max-h-[90dvh] overflow-y-auto"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <h3 className="font-extrabold text-base text-slate-900">Mã QR Phiếu Kho</h3>
            <p className="text-xs text-[#926a09] font-mono font-bold">{qrModalDoc.document_number}</p>
            <div className="p-4 bg-[#fffdf7] rounded-2xl border border-[#f7e08f] inline-block mx-auto">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`Mã QR cho phiếu ${qrModalDoc.document_number}`}
                  className="w-48 h-48 mx-auto"
                />
              ) : (
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
                    qrModalDoc.qr_code || qrModalDoc.document_number
                  )}`}
                  alt={`Mã QR cho phiếu ${qrModalDoc.document_number}`}
                  className="w-48 h-48 mx-auto"
                />
              )}
            </div>
            <div className="text-xs text-slate-700 font-mono bg-slate-100 py-1.5 px-3 rounded-xl">
              {qrModalDoc.qr_code || qrModalDoc.document_number}
            </div>
            <p className="text-[11px] text-slate-400">
              Nhân viên kho dùng camera ứng dụng hoặc thiết bị ESP32-CAM quét mã này để đối soát hàng hóa.
            </p>
            <button
              type="button"
              onClick={() => setQrModalDoc(null)}
              className="wm-btn wm-btn-primary w-full"
            >
              Đóng
            </button>
          </div>
        </div>
        </ModalPortal>
      )}

      <WarehouseDocumentPrintModal
        doc={printingDoc}
        onClose={() => setPrintingDoc(null)}
      />

      <IotCameraScannerModal
        isOpen={isCameraScannerOpen}
        onClose={() => setIsCameraScannerOpen(false)}
        onScanVerified={(verifiedDoc) => {
          if (verifiedDoc?.document_number) {
            setSuccessMessage(
              `Camera đã nhận diện & đối soát thành công phiếu ${verifiedDoc.document_number} (${verifiedDoc.status})`
            );
          }
          fetchDocuments();
        }}
      />
    </div>
  );
};
