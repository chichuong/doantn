import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer, X } from 'lucide-react';
import { ModalPortal } from '../common/Modal';
import { formatCurrency, formatNumber } from '../../utils/formatters';

const STATUS_VI = {
  pending: 'Chờ phê duyệt',
  approved: 'Đã duyệt (Chờ nhập/xuất)',
  completed: 'Đã hoàn tất',
  rejected: 'Đã từ chối',
  cancelled: 'Đã hủy',
};

const readThreeDigits = (num, full = false) => {
  const digits = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  const h = Math.floor(num / 100);
  const t = Math.floor((num % 100) / 10);
  const u = num % 10;
  const parts = [];
  if (h > 0 || full) {
    parts.push(`${digits[h]} trăm`);
  }
  if (t > 1) {
    parts.push(`${digits[t]} mươi`);
    if (u === 1) parts.push('mốt');
    else if (u === 4) parts.push('tư');
    else if (u === 5) parts.push('lăm');
    else if (u > 0) parts.push(digits[u]);
  } else if (t === 1) {
    parts.push('mười');
    if (u === 5) parts.push('lăm');
    else if (u > 0) parts.push(digits[u]);
  } else if (u > 0) {
    if (h > 0 || full) parts.push('lẻ');
    parts.push(digits[u]);
  }
  return parts.join(' ');
};

const numberToVietnameseWords = (amount) => {
  const n = Math.round(Number(amount) || 0);
  if (n <= 0) return 'Không đồng';
  const units = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ'];
  const groups = [];
  let temp = n;
  while (temp > 0) {
    groups.push(temp % 1000);
    temp = Math.floor(temp / 1000);
  }
  const parts = [];
  for (let i = groups.length - 1; i >= 0; i -= 1) {
    const g = groups[i];
    if (g > 0) {
      const full = i < groups.length - 1;
      parts.push(`${readThreeDigits(g, full)}${units[i] ? ` ${units[i]}` : ''}`);
    }
  }
  const sentence = parts.join(' ').trim();
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)} đồng chẵn`;
};

const getVnDateParts = (iso) => {
  const d = iso ? new Date(iso) : new Date();
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(valid);
  const get = (t) => parts.find((p) => p.type === t)?.value || '';
  return {
    day: get('day'),
    month: get('month'),
    year: get('year'),
    hour: get('hour'),
    minute: get('minute'),
    dateTime: `${get('day')}/${get('month')}/${get('year')} lúc ${get('hour')}:${get('minute')}`,
  };
};

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const WarehouseDocumentPrintModal = ({ doc, onClose }) => {
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    if (!doc) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [doc, onClose]);

  useEffect(() => {
    const codeText = doc?.qr_code || doc?.document_number;
    if (!codeText) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(codeText, { width: 160, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [doc]);

  if (!doc) return null;

  const isReceipt = doc.type === 'receipt';
  const docTitle = isReceipt ? 'PHIẾU NHẬP KHO' : 'PHIẾU XUẤT KHO';
  const formCode = isReceipt ? 'Mẫu số: 01 - VT' : 'Mẫu số: 02 - VT';
  const createdParts = getVnDateParts(doc.created_at);
  const printParts = getVnDateParts(new Date());

  const items = (doc.items || []).map((it) => {
    const reqQty = Number(it.quantity || 0);
    const actualQty =
      it.actual_quantity !== null && it.actual_quantity !== undefined
        ? Number(it.actual_quantity)
        : null;
    const calcQty = actualQty !== null ? actualQty : reqQty;
    const unitPrice = Number(
      it.unit_cost && Number(it.unit_cost) > 0
        ? it.unit_cost
        : isReceipt
        ? it.cost_price || 0
        : it.sale_price || it.cost_price || 0
    );
    const lineTotal = calcQty * unitPrice;
    return {
      ...it,
      reqQty,
      actualQty,
      unitPrice,
      lineTotal,
    };
  });

  const totalReqQty = items.reduce((s, it) => s + it.reqQty, 0);
  const hasAnyActual = items.some((it) => it.actualQty !== null);
  const totalActualQty = hasAnyActual
    ? items.reduce((s, it) => s + (it.actualQty ?? 0), 0)
    : null;
  const grandTotal = items.reduce((s, it) => s + it.lineTotal, 0);

  const handlePrint = () => {
    const origin = window.location.origin;
    const schoolLogo = `${origin}/logo-hcmunre.png`;
    const appLogo = `${origin}/karat-logo.png`;

    const rowsHtml = items
      .map(
        (it, idx) => `
        <tr>
          <td class="c">${idx + 1}</td>
          <td class="mono c">${escapeHtml(it.sku)}</td>
          <td>${escapeHtml(it.name)}</td>
          <td class="r">${formatNumber(it.reqQty)}</td>
          <td class="r">${it.actualQty !== null ? formatNumber(it.actualQty) : '—'}</td>
          <td class="r">${it.unitPrice > 0 ? formatCurrency(it.unitPrice) : '—'}</td>
          <td class="r bold">${it.lineTotal > 0 ? formatCurrency(it.lineTotal) : '—'}</td>
        </tr>`
      )
      .join('');

    const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(docTitle)} - ${escapeHtml(doc.document_number)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm 14mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Segoe UI", Arial, Helvetica, sans-serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 12px;
      line-height: 1.45;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet { max-width: 780px; margin: 0 auto; }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      padding-bottom: 12px;
      border-bottom: 2px solid #0f172a;
    }
    .logo-box {
      width: 74px;
      height: 74px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .logo-box img { width: 70px; height: 70px; object-fit: contain; }
    .header-center { text-align: center; flex: 1; }
    .school { font-size: 11px; font-weight: 700; color: #1e293b; text-transform: uppercase; letter-spacing: 0.3px; }
    .app-name { font-size: 10.5px; font-weight: 700; color: #926a09; text-transform: uppercase; margin-top: 2px; }
    .title { font-size: 20px; font-weight: 800; color: #0f172a; margin: 6px 0 2px; letter-spacing: 0.6px; }
    .sub-meta { font-size: 11px; color: #334155; }
    .form-code { font-size: 10.5px; color: #475569; margin-top: 2px; }

    .info-wrap {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      margin: 14px 0;
      padding: 10px 12px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
    }
    .info-grid {
      flex: 1;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 16px;
      font-size: 11.5px;
    }
    .info-row { display: flex; gap: 6px; }
    .info-row.full { grid-column: 1 / -1; }
    .lbl { color: #475569; white-space: nowrap; }
    .val { font-weight: 600; color: #0f172a; }
    .status-pill {
      display: inline-block;
      padding: 1px 7px;
      border: 1px solid #334155;
      font-size: 10.5px;
      font-weight: 700;
      background: #ffffff;
      color: #0f172a;
    }
    .qr-box {
      width: 96px;
      text-align: center;
      border-left: 1px solid #cbd5e1;
      padding-left: 12px;
      flex-shrink: 0;
    }
    .qr-box img { width: 78px; height: 78px; display: block; margin: 0 auto; }
    .qr-cap { font-size: 9px; color: #475569; margin-top: 3px; word-break: break-all; }

    .reject-box {
      margin: 0 0 12px;
      padding: 8px 12px;
      border: 1px solid #dc2626;
      background: #fef2f2;
      color: #991b1b;
      font-size: 11.5px;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 6px;
      font-size: 11.5px;
    }
    th, td {
      border: 1px solid #94a3b8;
      padding: 6px 8px;
    }
    thead th {
      background: #1e293b;
      color: #ffffff;
      font-weight: 700;
      text-align: center;
    }
    tbody tr:nth-child(even) { background: #f8fafc; }
    tfoot td {
      background: #f1f5f9;
      font-weight: 700;
      border-top: 2px solid #0f172a;
    }
    .c { text-align: center; }
    .r { text-align: right; font-variant-numeric: tabular-nums; }
    .mono { font-family: Consolas, monospace; font-size: 11px; }
    .bold { font-weight: 700; }

    .words {
      margin-top: 10px;
      font-size: 11.5px;
      color: #1e293b;
    }
    .print-date {
      margin-top: 18px;
      text-align: right;
      font-style: italic;
      font-size: 11.5px;
      color: #334155;
    }
    .sigs {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-top: 10px;
      text-align: center;
    }
    .sig-title { font-weight: 700; font-size: 11.5px; color: #0f172a; }
    .sig-sub { font-size: 10px; font-style: italic; color: #64748b; }
    .sig-space { height: 58px; }
    .sig-name { font-weight: 600; font-size: 11px; color: #0f172a; }
    .footer-note {
      margin-top: 20px;
      padding-top: 8px;
      border-top: 1px dashed #cbd5e1;
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div class="logo-box"><img src="${schoolLogo}" alt="Logo HCMUNRE" /></div>
      <div class="header-center">
        <div class="school">TRƯỜNG ĐẠI HỌC TÀI NGUYÊN VÀ MÔI TRƯỜNG TP.HCM</div>
        <div class="app-name">HỆ THỐNG QUẢN LÝ KHO &amp; BÁN HÀNG ĐA KÊNH — KARAT RETAIL</div>
        <div class="title">${escapeHtml(docTitle)}</div>
        <div class="sub-meta">Ngày ${createdParts.day} tháng ${createdParts.month} năm ${createdParts.year} &nbsp;|&nbsp; Số: <strong>${escapeHtml(doc.document_number)}</strong></div>
        <div class="form-code">${escapeHtml(formCode)}</div>
      </div>
      <div class="logo-box"><img src="${appLogo}" alt="Logo Karat Retail" /></div>
    </div>

    <div class="info-wrap">
      <div class="info-grid">
        <div class="info-row"><span class="lbl">${isReceipt ? 'Nhập tại kho:' : 'Xuất tại kho:'}</span><span class="val">${escapeHtml(doc.warehouse_name || doc.warehouse_code || '—')}</span></div>
        <div class="info-row"><span class="lbl">Trạng thái:</span><span class="status-pill">${escapeHtml(STATUS_VI[doc.status] || doc.status)}</span></div>
        ${doc.warehouse_address ? `<div class="info-row full"><span class="lbl">Địa chỉ kho:</span><span class="val">${escapeHtml(doc.warehouse_address)}</span></div>` : ''}
        <div class="info-row"><span class="lbl">Người lập phiếu:</span><span class="val">${escapeHtml(doc.creator_name || 'Nhân viên kho')}</span></div>
        <div class="info-row"><span class="lbl">Thời gian lập:</span><span class="val">${escapeHtml(createdParts.dateTime)}</span></div>
        ${doc.supplier_name ? `<div class="info-row"><span class="lbl">${isReceipt ? 'Nhà cung cấp:' : 'Đơn vị nhận:'}</span><span class="val">${escapeHtml(doc.supplier_name)}</span></div>` : ''}
        ${doc.reference_code ? `<div class="info-row"><span class="lbl">Mã tham chiếu:</span><span class="val mono">${escapeHtml(doc.reference_code)}</span></div>` : ''}
        ${doc.approver_name ? `<div class="info-row"><span class="lbl">Người phê duyệt:</span><span class="val">${escapeHtml(doc.approver_name)}</span></div>` : ''}
        ${doc.approved_at ? `<div class="info-row"><span class="lbl">Thời gian duyệt:</span><span class="val">${escapeHtml(getVnDateParts(doc.approved_at).dateTime)}</span></div>` : ''}
        ${doc.qr_scanned_at ? `<div class="info-row full"><span class="lbl">Đối soát QR IoT:</span><span class="val">Đã xác thực lúc ${escapeHtml(getVnDateParts(doc.qr_scanned_at).dateTime)}${doc.qr_scanned_by_name ? ` bởi ${escapeHtml(doc.qr_scanned_by_name)}` : ''}</span></div>` : ''}
        <div class="info-row full"><span class="lbl">Diễn giải / Ghi chú:</span><span class="val">${escapeHtml(doc.note || '—')}</span></div>
      </div>
      ${qrDataUrl ? `<div class="qr-box"><img src="${qrDataUrl}" alt="QR" /><div class="qr-cap">${escapeHtml(doc.document_number)}</div></div>` : ''}
    </div>

    ${doc.rejection_reason ? `<div class="reject-box"><strong>Lý do từ chối:</strong> ${escapeHtml(doc.rejection_reason)}${doc.rejecter_name ? ` — Từ chối bởi ${escapeHtml(doc.rejecter_name)}` : ''}${doc.rejected_at ? ` lúc ${escapeHtml(getVnDateParts(doc.rejected_at).dateTime)}` : ''}</div>` : ''}

    <table>
      <thead>
        <tr>
          <th style="width:42px;">STT</th>
          <th style="width:115px;">Mã SKU</th>
          <th>Tên hàng hóa</th>
          <th style="width:74px;">SL yêu cầu</th>
          <th style="width:74px;">SL thực tế</th>
          <th style="width:100px;">Đơn giá</th>
          <th style="width:112px;">Thành tiền</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
      <tfoot>
        <tr>
          <td colspan="3" class="c">TỔNG CỘNG (${items.length} mặt hàng)</td>
          <td class="r">${formatNumber(totalReqQty)}</td>
          <td class="r">${totalActualQty !== null ? formatNumber(totalActualQty) : '—'}</td>
          <td class="r">—</td>
          <td class="r">${grandTotal > 0 ? formatCurrency(grandTotal) : '—'}</td>
        </tr>
      </tfoot>
    </table>

    ${grandTotal > 0 ? `<div class="words"><strong>Tổng số tiền (viết bằng chữ):</strong> <em>${escapeHtml(numberToVietnameseWords(grandTotal))}</em>.</div>` : ''}

    <div class="print-date">TP. Hồ Chí Minh, ngày ${printParts.day} tháng ${printParts.month} năm ${printParts.year}</div>

    <div class="sigs">
      <div>
        <div class="sig-title">Người lập phiếu</div>
        <div class="sig-sub">(Ký, họ tên)</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(doc.creator_name || '')}</div>
      </div>
      <div>
        <div class="sig-title">${isReceipt ? 'Người giao hàng' : 'Người nhận hàng'}</div>
        <div class="sig-sub">(Ký, họ tên)</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(doc.supplier_name || '')}</div>
      </div>
      <div>
        <div class="sig-title">Thủ kho</div>
        <div class="sig-sub">(Ký, họ tên)</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(doc.completer_name || doc.qr_scanned_by_name || '')}</div>
      </div>
      <div>
        <div class="sig-title">Người phê duyệt</div>
        <div class="sig-sub">(Ký, đóng dấu)</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(doc.approver_name || '')}</div>
      </div>
    </div>

    <div class="footer-note">
      <span>Chứng từ được in từ hệ thống Karat Retail — HCMUNRE</span>
      <span>Thời điểm in: ${escapeHtml(printParts.dateTime)}</span>
    </div>
  </div>
  <script>
    window.onload = function () {
      setTimeout(function () { window.print(); }, 250);
    };
  </script>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=920,height=760');
    if (!win) {
      window.print();
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[110] flex items-center justify-center p-2 sm:p-5 bg-slate-950/65 backdrop-blur-2xs"
        onMouseDown={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`In ${docTitle} ${doc.document_number}`}
          className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92dvh]"
          onMouseDown={(e) => e.stopPropagation()}
        >
          {/* Toolbar phẳng không gradient */}
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-slate-900 truncate">
                Xem trước bản in — {docTitle} ({doc.document_number})
              </h3>
              <p className="text-[11px] text-slate-500">
                Chuẩn khổ giấy A4 • Đầy đủ thông tin chứng từ, logo trường &amp; logo Karat Retail
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
              >
                <Printer className="w-4 h-4" />
                <span>In phiếu / Lưu PDF</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng bản in"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Nội dung tờ phiếu A4 cuộn mượt */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-slate-100 p-4 sm:p-6">
            <div className="bg-white border border-slate-300 shadow-sm max-w-[780px] mx-auto p-6 sm:p-8 text-slate-900 space-y-5">
              {/* Header 3 cột với 2 logo */}
              <div className="flex items-center justify-between gap-4 pb-4 border-b-2 border-slate-900">
                <div className="w-16 h-16 sm:w-18 sm:h-18 shrink-0 flex items-center justify-center">
                  <img
                    src="/logo-hcmunre.png"
                    alt="Logo Trường ĐH Tài nguyên và Môi trường TP.HCM"
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="text-center flex-1 min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-slate-800">
                    TRƯỜNG ĐẠI HỌC TÀI NGUYÊN VÀ MÔI TRƯỜNG TP.HCM
                  </div>
                  <div className="text-[10.5px] font-bold uppercase text-[#926a09] mt-0.5">
                    HỆ THỐNG QUẢN LÝ KHO &amp; BÁN HÀNG ĐA KÊNH — KARAT RETAIL
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-wide mt-1.5">
                    {docTitle}
                  </h2>
                  <div className="text-xs text-slate-700 mt-0.5">
                    Ngày {createdParts.day} tháng {createdParts.month} năm {createdParts.year} &nbsp;|&nbsp; Số:{' '}
                    <strong className="font-mono">{doc.document_number}</strong>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{formCode}</div>
                </div>

                <div className="w-16 h-16 sm:w-18 sm:h-18 shrink-0 flex items-center justify-center">
                  <img
                    src="/karat-logo.png"
                    alt="Logo Karat Retail"
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>

              {/* Thông tin chứng từ & QR */}
              <div className="flex flex-col sm:flex-row justify-between gap-4 p-3.5 border border-slate-300 bg-slate-50 text-xs">
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1.5">
                  <div>
                    <span className="text-slate-500">{isReceipt ? 'Nhập tại kho: ' : 'Xuất tại kho: '}</span>
                    <strong className="text-slate-900">{doc.warehouse_name || doc.warehouse_code}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Trạng thái: </span>
                    <span className="inline-block px-2 py-0.5 border border-slate-800 bg-white text-slate-900 font-bold text-[11px]">
                      {STATUS_VI[doc.status] || doc.status}
                    </span>
                  </div>
                  {doc.warehouse_address && (
                    <div className="sm:col-span-2">
                      <span className="text-slate-500">Địa chỉ kho: </span>
                      <strong className="text-slate-900">{doc.warehouse_address}</strong>
                    </div>
                  )}
                  <div>
                    <span className="text-slate-500">Người lập phiếu: </span>
                    <strong className="text-slate-900">{doc.creator_name || 'Nhân viên kho'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Thời gian lập: </span>
                    <strong className="text-slate-900 tabular-nums">{createdParts.dateTime}</strong>
                  </div>
                  {doc.supplier_name && (
                    <div>
                      <span className="text-slate-500">{isReceipt ? 'Nhà cung cấp: ' : 'Đơn vị nhận: '}</span>
                      <strong className="text-slate-900">{doc.supplier_name}</strong>
                    </div>
                  )}
                  {doc.reference_code && (
                    <div>
                      <span className="text-slate-500">Mã tham chiếu: </span>
                      <strong className="font-mono text-slate-900">{doc.reference_code}</strong>
                    </div>
                  )}
                  {doc.approver_name && (
                    <div>
                      <span className="text-slate-500">Người phê duyệt: </span>
                      <strong className="text-slate-900">{doc.approver_name}</strong>
                    </div>
                  )}
                  {doc.approved_at && (
                    <div>
                      <span className="text-slate-500">Thời gian duyệt: </span>
                      <strong className="text-slate-900 tabular-nums">{getVnDateParts(doc.approved_at).dateTime}</strong>
                    </div>
                  )}
                  {doc.qr_scanned_at && (
                    <div className="sm:col-span-2">
                      <span className="text-slate-500">Đối soát QR IoT: </span>
                      <strong className="text-slate-900">
                        Đã xác thực lúc {getVnDateParts(doc.qr_scanned_at).dateTime}
                        {doc.qr_scanned_by_name ? ` bởi ${doc.qr_scanned_by_name}` : ''}
                      </strong>
                    </div>
                  )}
                  <div className="sm:col-span-2">
                    <span className="text-slate-500">Diễn giải / Ghi chú: </span>
                    <strong className="text-slate-900">{doc.note || '—'}</strong>
                  </div>
                </div>

                {qrDataUrl && (
                  <div className="sm:border-l sm:border-slate-300 sm:pl-4 flex flex-col items-center justify-center shrink-0">
                    <img src={qrDataUrl} alt="QR Phiếu kho" className="w-20 h-20 border border-slate-200 bg-white p-1" />
                    <span className="text-[10px] font-mono text-slate-600 mt-1">{doc.document_number}</span>
                  </div>
                )}
              </div>

              {doc.rejection_reason && (
                <div className="p-3 border border-rose-600 bg-rose-50 text-rose-900 text-xs">
                  <strong>Lý do từ chối:</strong> {doc.rejection_reason}
                  {doc.rejecter_name ? ` — Bởi ${doc.rejecter_name}` : ''}
                  {doc.rejected_at ? ` lúc ${getVnDateParts(doc.rejected_at).dateTime}` : ''}
                </div>
              )}

              {/* Bảng hàng hóa chuẩn */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-800 text-white">
                      <th className="border border-slate-400 px-2 py-2 text-center w-10">STT</th>
                      <th className="border border-slate-400 px-2 py-2 text-center w-28">Mã SKU</th>
                      <th className="border border-slate-400 px-2.5 py-2 text-left">Tên hàng hóa</th>
                      <th className="border border-slate-400 px-2 py-2 text-right w-20">SL yêu cầu</th>
                      <th className="border border-slate-400 px-2 py-2 text-right w-20">SL thực tế</th>
                      <th className="border border-slate-400 px-2 py-2 text-right w-24">Đơn giá</th>
                      <th className="border border-slate-400 px-2 py-2 text-right w-28">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {items.map((it, idx) => (
                      <tr key={it.id || idx} className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                        <td className="border border-slate-300 px-2 py-1.5 text-center">{idx + 1}</td>
                        <td className="border border-slate-300 px-2 py-1.5 text-center font-mono text-[11px]">{it.sku}</td>
                        <td className="border border-slate-300 px-2.5 py-1.5 font-medium">{it.name}</td>
                        <td className="border border-slate-300 px-2 py-1.5 text-right">{formatNumber(it.reqQty)}</td>
                        <td className="border border-slate-300 px-2 py-1.5 text-right">
                          {it.actualQty !== null ? formatNumber(it.actualQty) : '—'}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 text-right">
                          {it.unitPrice > 0 ? formatCurrency(it.unitPrice) : '—'}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 text-right font-semibold">
                          {it.lineTotal > 0 ? formatCurrency(it.lineTotal) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="tabular-nums">
                    <tr className="bg-slate-100 font-bold">
                      <td colSpan={3} className="border border-slate-400 border-t-2 border-t-slate-900 px-2.5 py-2 text-center">
                        TỔNG CỘNG ({items.length} mặt hàng)
                      </td>
                      <td className="border border-slate-400 border-t-2 border-t-slate-900 px-2 py-2 text-right">
                        {formatNumber(totalReqQty)}
                      </td>
                      <td className="border border-slate-400 border-t-2 border-t-slate-900 px-2 py-2 text-right">
                        {totalActualQty !== null ? formatNumber(totalActualQty) : '—'}
                      </td>
                      <td className="border border-slate-400 border-t-2 border-t-slate-900 px-2 py-2 text-right">—</td>
                      <td className="border border-slate-400 border-t-2 border-t-slate-900 px-2 py-2 text-right">
                        {grandTotal > 0 ? formatCurrency(grandTotal) : '—'}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {grandTotal > 0 && (
                <div className="text-xs text-slate-800">
                  <strong>Tổng số tiền (viết bằng chữ):</strong>{' '}
                  <em className="italic">{numberToVietnameseWords(grandTotal)}.</em>
                </div>
              )}

              {/* Ngày ký & 4 ô chữ ký */}
              <div className="pt-2 space-y-3">
                <div className="text-right text-xs italic text-slate-700">
                  TP. Hồ Chí Minh, ngày {printParts.day} tháng {printParts.month} năm {printParts.year}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center text-xs">
                  <div>
                    <div className="font-bold text-slate-900">Người lập phiếu</div>
                    <div className="text-[10.5px] italic text-slate-500">(Ký, họ tên)</div>
                    <div className="h-14" />
                    <div className="font-semibold text-slate-800">{doc.creator_name || ''}</div>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">
                      {isReceipt ? 'Người giao hàng' : 'Người nhận hàng'}
                    </div>
                    <div className="text-[10.5px] italic text-slate-500">(Ký, họ tên)</div>
                    <div className="h-14" />
                    <div className="font-semibold text-slate-800">{doc.supplier_name || ''}</div>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Thủ kho</div>
                    <div className="text-[10.5px] italic text-slate-500">(Ký, họ tên)</div>
                    <div className="h-14" />
                    <div className="font-semibold text-slate-800">
                      {doc.completer_name || doc.qr_scanned_by_name || ''}
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Người phê duyệt</div>
                    <div className="text-[10.5px] italic text-slate-500">(Ký, đóng dấu)</div>
                    <div className="h-14" />
                    <div className="font-semibold text-slate-800">{doc.approver_name || ''}</div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-dashed border-slate-300 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-500">
                <span>Chứng từ được in từ hệ thống Karat Retail — HCMUNRE</span>
                <span>Thời điểm in: {printParts.dateTime}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
