import type { ReactNode } from 'react';

type AlertVariant = 'primary' | 'success' | 'danger' | 'warning' | 'info';

interface AlertProps {
  variant?: AlertVariant;
  children: ReactNode;
  onClose?: () => void;
}

export default function Alert({ variant = 'info', children, onClose }: AlertProps) {
  return (
    <div
      className={`alert alert-${variant} ${onClose ? 'alert-dismissible fade show' : ''}`}
      role="alert"
    >
      {children}
      {onClose && (
        <button
          type="button"
          className="btn-close"
          aria-label="Fechar"
          onClick={onClose}
        />
      )}
    </div>
  );
}