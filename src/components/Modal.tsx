import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from './Icons';

interface ModalProps {
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  headerExtra?: ReactNode;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  closeOnBackdrop?: boolean;
}

export function Modal({
  onClose,
  title,
  subtitle,
  headerExtra,
  children,
  size = 'md',
  className = '',
  closeOnBackdrop = true,
}: ModalProps) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const content = (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`modal-card modal-${size} ${className}`.trim()}
        role="dialog"
        aria-modal="true"
      >
        <header className="modal-head">
          <div className="modal-heading">
            {title ? <h2 className="modal-title">{title}</h2> : null}
            {subtitle ? <p className="modal-subtitle">{subtitle}</p> : null}
          </div>
          {headerExtra ? <div className="modal-head-extra">{headerExtra}</div> : null}
          <button type="button" className="modal-close" onClick={onClose} aria-label="关闭弹窗">
            <CloseIcon size={18} />
          </button>
        </header>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
