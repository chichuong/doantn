import React, { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export const ModalPortal = ({ children }) => {
  if (typeof document === 'undefined') return null;
  return createPortal(children, document.body);
};

export const Modal = ({ isOpen, onClose, title, children, maxWidth = 'max-w-lg' }) => {
  const titleId = useId();
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleEsc);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-5 bg-slate-950/60 backdrop-blur-2xs"
        onMouseDown={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className={`w-full ${maxWidth} bg-white border border-slate-200/90 rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[88dvh]`}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {/* Header cố định luôn hiển thị rõ nút đóng */}
          <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 border-b border-slate-100 bg-slate-50/90 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0 pr-2">
              <span className="w-1.5 h-5 rounded-full bg-[#b8860b] shrink-0" />
              <h3
                id={titleId}
                className="text-sm sm:text-[15px] font-extrabold tracking-tight text-slate-900 truncate"
              >
                {title}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={`Đóng ${title}`}
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/70 transition shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body cuộn độc lập khi nội dung dài */}
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0 overscroll-contain text-sm text-slate-700">
            {children}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
