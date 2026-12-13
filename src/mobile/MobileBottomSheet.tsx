import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface MobileBottomSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  tall?: boolean;
}

export const MobileBottomSheet: React.FC<MobileBottomSheetProps> = ({
  open,
  title,
  subtitle,
  onClose,
  children,
  tall = false,
}) => {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="m-sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div
        className={`m-sheet ${tall ? 'is-tall' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="m-sheet-handle-row">
          <span className="m-sheet-handle" />
        </div>
        <div className="m-sheet-header">
          <div className="m-sheet-title-wrap">
            <h2 className="m-sheet-title">{title}</h2>
            {subtitle && <span className="m-sheet-subtitle">{subtitle}</span>}
          </div>
          <button type="button" className="m-icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>
        <div className="m-sheet-body">{children}</div>
      </div>
    </div>
  );
};
