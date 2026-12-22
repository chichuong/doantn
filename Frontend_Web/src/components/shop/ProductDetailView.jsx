import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Images,
  Minus,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import { ModalPortal } from '../common/Modal';

const extractProductImages = (product) => {
  if (!product) return [];
  const raw = product.image_urls ?? product.imageUrls;
  const list = [];
  if (Array.isArray(raw)) {
    for (const url of raw) {
      const cleaned = typeof url === 'string' ? url.trim() : '';
      if (cleaned && !list.includes(cleaned)) list.push(cleaned);
    }
  }
  const primary = (product.image_url || product.imageUrl || '').trim();
  if (primary && !list.includes(primary)) {
    list.unshift(primary);
  }
  return list;
};

export const ProductDetailView = ({
  product,
  relatedProducts = [],
  cartQty = 0,
  onBack,
  onAddToCart,
  onSelectProduct,
  onGoToCart,
}) => {
  const stock = Number(product.available_quantity ?? product.available_stock ?? 0);
  const price = Number(product.sale_price ?? product.price ?? 0);
  const images = useMemo(() => extractProductImages(product), [product]);

  const [quantity, setQuantity] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [failedUrls, setFailedUrls] = useState(() => new Set());
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState(0);

  useEffect(() => {
    setQuantity(1);
    setActiveImageIdx(0);
    setFailedUrls(new Set());
    setIsLightboxOpen(false);
    setOpenAccordion(0);
  }, [product.id]);

  const safeIdx = images.length > 0 ? Math.min(activeImageIdx, images.length - 1) : 0;
  const activeImgUrl = images[safeIdx] || '';
  const hasMultipleImages = images.length > 1;

  const goPrevImage = useCallback(() => {
    if (images.length <= 1) return;
    setActiveImageIdx((prev) => (prev - 1 + images.length) % images.length);
  }, [images.length]);

  const goNextImage = useCallback(() => {
    if (images.length <= 1) return;
    setActiveImageIdx((prev) => (prev + 1) % images.length);
  }, [images.length]);

  useEffect(() => {
    if (!hasMultipleImages && !isLightboxOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isLightboxOpen) {
        setIsLightboxOpen(false);
      } else if (e.key === 'ArrowLeft' && hasMultipleImages) {
        goPrevImage();
      } else if (e.key === 'ArrowRight' && hasMultipleImages) {
        goNextImage();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasMultipleImages, isLightboxOpen, goPrevImage, goNextImage]);

  const markUrlFailed = (url) => {
    setFailedUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  };

  const maxAddable = Math.max(0, stock - cartQty);

  const handleAdd = () => {
    if (stock <= 0 || quantity <= 0) return;
    const nextQty = Math.min(stock, cartQty + quantity);
    onAddToCart(product.id, nextQty);
  };

  const accordions = [
    {
      title: 'Mô tả sản phẩm',
      content:
        product.description?.trim() ||
        'Sản phẩm được phân phối chính thức tại hệ thống Karat Retail. Tồn kho và giá bán được đồng bộ trực tiếp theo thời gian thực.',
    },
    {
      title: 'Thông tin chi tiết',
      content: (
        <dl className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
          <dt className="text-neutral-500">Mã SKU</dt>
          <dd className="font-mono text-neutral-900">{product.sku || '—'}</dd>
          <dt className="text-neutral-500">Mã vạch (Barcode)</dt>
          <dd className="font-mono text-neutral-900">{product.barcode || '—'}</dd>
          <dt className="text-neutral-500">Danh mục</dt>
          <dd className="text-neutral-900">{product.category_name || 'Chưa phân loại'}</dd>
          <dt className="text-neutral-500">Tình trạng kho</dt>
          <dd className="text-neutral-900">
            {stock > 0 ? `Còn ${stock} sản phẩm` : 'Tạm hết hàng'}
          </dd>
        </dl>
      ),
    },
    {
      title: 'Giao hàng & Đổi trả',
      content:
        'Hỗ trợ giao hàng tận nơi hoặc thanh toán khi nhận hàng (COD) và chuyển khoản VietQR. Đổi trả trong vòng 7 ngày nếu sản phẩm có lỗi từ nhà sản xuất.',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-10">
      {/* Breadcrumb & Back */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
        <nav className="text-xs text-neutral-500 flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="hover:text-neutral-900 transition-colors shrink-0"
          >
            Sản phẩm
          </button>
          {product.category_name && (
            <>
              <span>/</span>
              <span className="truncate max-w-[160px]">{product.category_name}</span>
            </>
          )}
          <span>/</span>
          <span className="text-neutral-900 font-medium truncate">{product.name}</span>
        </nav>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700 hover:text-neutral-900 px-3 py-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại danh sách</span>
        </button>
      </div>

      {/* Main 2-Column Product Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Product Multi-Angle Gallery */}
        <div className="lg:col-span-6 space-y-3">
          {/* Main Stage */}
          <div className="group relative w-full aspect-square bg-neutral-50 border border-neutral-200 rounded-xl overflow-hidden flex items-center justify-center p-6 select-none">
            {activeImgUrl && !failedUrls.has(activeImgUrl) ? (
              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                className="w-full h-full flex items-center justify-center cursor-zoom-in focus:outline-none"
                aria-label="Phóng to hình ảnh sản phẩm"
              >
                <img
                  key={activeImgUrl}
                  src={activeImgUrl}
                  alt={`${product.name} - Góc ${safeIdx + 1}`}
                  className="w-full h-full object-contain transition-opacity duration-200"
                  onError={() => markUrlFailed(activeImgUrl)}
                />
              </button>
            ) : (
              <div className="flex flex-col items-center gap-2 text-neutral-300">
                <Package className="w-16 h-16 stroke-[1.25]" />
                <span className="text-xs text-neutral-400">Chưa có hình ảnh</span>
              </div>
            )}

            {/* Zoom button */}
            {activeImgUrl && !failedUrls.has(activeImgUrl) && (
              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-neutral-200 text-neutral-700 hover:text-neutral-900 shadow-xs flex items-center justify-center transition-opacity opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                title="Phóng to ảnh"
                aria-label="Phóng to ảnh"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            )}

            {/* Prev / Next arrows when multiple images */}
            {hasMultipleImages && (
              <>
                <button
                  type="button"
                  onClick={goPrevImage}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-neutral-200 text-neutral-700 hover:text-neutral-900 shadow-xs flex items-center justify-center transition-all opacity-95 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                  aria-label="Ảnh góc trước"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={goNextImage}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-neutral-200 text-neutral-700 hover:text-neutral-900 shadow-xs flex items-center justify-center transition-all opacity-95 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                  aria-label="Ảnh góc tiếp theo"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                {/* Angle Counter Badge */}
                <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-neutral-900/75 text-white text-[11px] font-medium tabular-nums flex items-center gap-1.5 backdrop-blur-xs">
                  <Images className="w-3.5 h-3.5" />
                  <span>
                    {safeIdx + 1} / {images.length}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Thumbnail Strip for Multi-Angle Switching */}
          {hasMultipleImages && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-neutral-500 px-0.5">
                <span>Chọn góc xem ({images.length} hình ảnh)</span>
                <span className="hidden sm:inline text-neutral-400">
                  Dùng phím ← → hoặc bấm vào ảnh để phóng to
                </span>
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-1.5 snap-x">
                {images.map((url, idx) => {
                  const isActive = idx === safeIdx;
                  const isBroken = failedUrls.has(url);
                  return (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      onMouseEnter={() => setActiveImageIdx(idx)}
                      aria-label={`Xem góc ${idx + 1}`}
                      aria-pressed={isActive}
                      className={`relative shrink-0 w-18 h-18 sm:w-20 sm:h-20 rounded-lg border bg-neutral-50 p-1.5 flex items-center justify-center overflow-hidden transition-all snap-start ${
                        isActive
                          ? 'border-neutral-900 ring-2 ring-neutral-900/15 opacity-100'
                          : 'border-neutral-200 hover:border-neutral-400 opacity-70 hover:opacity-100'
                      }`}
                    >
                      {!isBroken ? (
                        <img
                          src={url}
                          alt={`${product.name} - Góc ${idx + 1}`}
                          className="w-full h-full object-contain"
                          onError={() => markUrlFailed(url)}
                        />
                      ) : (
                        <Package className="w-5 h-5 text-neutral-300" />
                      )}
                      <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-white/85 text-[9px] font-semibold text-neutral-600 tabular-nums">
                        {idx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right: Info & Purchase Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3 border-b border-neutral-200 pb-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-wider font-medium text-neutral-500">
                {product.category_name || 'Sản phẩm'} • SKU: {product.sku}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded text-[11px] font-medium border ${
                  stock > 0
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}
              >
                {stock > 0 ? `Còn ${stock} sản phẩm` : 'Hết hàng'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-900 tracking-tight leading-snug">
              {product.name}
            </h1>

            <div className="text-2xl font-bold text-neutral-900 tabular-nums pt-1">
              {formatCurrency(price)}
            </div>
          </div>

          <p className="text-sm text-neutral-600 leading-relaxed">
            {product.description?.trim() ||
              'Sản phẩm chính hãng tại Karat Retail, đảm bảo chất lượng và cập nhật tồn kho trực tiếp từ hệ thống.'}
          </p>

          {/* Quantity & Add to Cart */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex items-center justify-between border border-neutral-300 rounded-lg px-2 py-1.5 w-full sm:w-36 bg-white">
                <button
                  type="button"
                  disabled={stock <= 0 || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-1.5 text-neutral-600 hover:text-neutral-900 disabled:opacity-30"
                  aria-label="Giảm số lượng"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-sm font-semibold text-neutral-900 tabular-nums">
                  {stock > 0 ? quantity : 0}
                </span>
                <button
                  type="button"
                  disabled={stock <= 0 || quantity >= Math.max(1, maxAddable)}
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, maxAddable), q + 1))}
                  className="p-1.5 text-neutral-600 hover:text-neutral-900 disabled:opacity-30"
                  aria-label="Tăng số lượng"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={stock <= 0 || maxAddable <= 0}
                onClick={handleAdd}
                className="flex-1 bg-neutral-900 hover:bg-neutral-800 text-white text-xs uppercase tracking-wider font-semibold py-3.5 px-6 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>
                  {stock <= 0
                    ? 'Tạm hết hàng'
                    : maxAddable <= 0
                    ? 'Đã đạt tối đa tồn kho trong giỏ'
                    : 'Thêm vào giỏ hàng'}
                </span>
              </button>
            </div>

            {cartQty > 0 && (
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-neutral-50 border border-neutral-200 text-xs">
                <span className="text-neutral-700">
                  Hiện có <strong className="text-neutral-900">{cartQty}</strong> sản phẩm này trong giỏ hàng.
                </span>
                <button
                  type="button"
                  onClick={onGoToCart}
                  className="inline-flex items-center gap-1.5 font-semibold text-neutral-900 hover:underline"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>Xem giỏ hàng</span>
                </button>
              </div>
            )}
          </div>

          {/* Trust Badges */}
          <div className="grid grid-cols-3 gap-3 py-4 border-y border-neutral-200 text-center">
            <div className="flex flex-col items-center gap-1.5 text-neutral-600">
              <Truck className="w-4 h-4 stroke-[1.5]" />
              <span className="text-[11px] font-medium">Giao hàng nhanh</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 text-neutral-600">
              <RotateCcw className="w-4 h-4 stroke-[1.5]" />
              <span className="text-[11px] font-medium">Đổi trả 7 ngày</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 text-neutral-600">
              <ShieldCheck className="w-4 h-4 stroke-[1.5]" />
              <span className="text-[11px] font-medium">Hàng chính hãng</span>
            </div>
          </div>

          {/* Accordion Details */}
          <div className="divide-y divide-neutral-200 border-b border-neutral-200">
            {accordions.map((item, idx) => {
              const isOpen = openAccordion === idx;
              return (
                <div key={item.title} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between text-left text-xs uppercase tracking-wider font-semibold text-neutral-900"
                  >
                    <span>{item.title}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-neutral-500 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="mt-3 text-xs text-neutral-600 leading-relaxed">
                      {item.content}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="pt-6 border-t border-neutral-200 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-900">
            Sản phẩm liên quan
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {relatedProducts.map((rel) => {
              const relPrice = Number(rel.sale_price ?? rel.price ?? 0);
              const relImg = rel.image_url || rel.imageUrl;
              return (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onSelectProduct(rel)}
                  className="group text-left bg-white border border-neutral-200 hover:border-neutral-400 rounded-xl p-3 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="w-full aspect-square bg-neutral-50 rounded-lg overflow-hidden flex items-center justify-center mb-3 p-3">
                      {relImg ? (
                        <img
                          src={relImg}
                          alt={rel.name}
                          className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      ) : (
                        <Package className="w-8 h-8 text-neutral-300" />
                      )}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-neutral-400 truncate">
                      {rel.category_name || rel.sku}
                    </div>
                    <div className="text-xs font-medium text-neutral-900 line-clamp-2 mt-0.5">
                      {rel.name}
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-neutral-900 tabular-nums mt-2">
                    {formatCurrency(relPrice)}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
      {/* Fullscreen Lightbox Viewer */}
      {isLightboxOpen && activeImgUrl && !failedUrls.has(activeImgUrl) && (
        <ModalPortal>
        <div
          className="fixed inset-0 z-[110] bg-black/90 backdrop-blur-xs flex flex-col justify-between p-4 sm:p-6"
          onClick={() => setIsLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`Xem phóng to ${product.name}`}
        >
          {/* Top Bar */}
          <div
            className="flex items-center justify-between text-white gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{product.name}</div>
              {hasMultipleImages && (
                <div className="text-xs text-white/65 tabular-nums">
                  Góc nhìn {safeIdx + 1} / {images.length}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setIsLightboxOpen(false)}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition shrink-0"
              aria-label="Đóng xem phóng to"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Center Image */}
          <div
            className="relative flex-1 flex items-center justify-center my-4 min-h-0"
            onClick={(e) => e.stopPropagation()}
          >
            {hasMultipleImages && (
              <button
                type="button"
                onClick={goPrevImage}
                className="absolute left-0 sm:left-4 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
                aria-label="Ảnh góc trước"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <img
              src={activeImgUrl}
              alt={`${product.name} - Góc ${safeIdx + 1}`}
              className="max-w-full max-h-[72vh] object-contain rounded-lg bg-white p-3 shadow-2xl"
            />

            {hasMultipleImages && (
              <button
                type="button"
                onClick={goNextImage}
                className="absolute right-0 sm:right-4 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
                aria-label="Ảnh góc tiếp theo"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>

          {/* Bottom Thumbnails */}
          {hasMultipleImages && (
            <div
              className="flex items-center justify-center gap-2 overflow-x-auto pb-1"
              onClick={(e) => e.stopPropagation()}
            >
              {images.map((url, idx) => (
                <button
                  key={`lb-${url}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`shrink-0 w-14 h-14 rounded-lg bg-white p-1 overflow-hidden border-2 transition ${
                    idx === safeIdx
                      ? 'border-white scale-105 opacity-100'
                      : 'border-transparent opacity-55 hover:opacity-90'
                  }`}
                >
                  <img
                    src={url}
                    alt={`Góc ${idx + 1}`}
                    className="w-full h-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
        </ModalPortal>
      )}
    </div>
  );
};
