import type { ReactNode } from 'react';

interface CardProps {
  title?: string;
  subtitle?: string;
  headerAction?: ReactNode;
  children: ReactNode;
  className?: string;
}

export default function Card({
  title,
  subtitle,
  headerAction,
  children,
  className = '',
}: CardProps) {
  return (
    <div className={`card shadow-sm border ${className}`.trim()}>
      <div className="card-body">
        {(title || headerAction) && (
          <div className="d-flex justify-content-between align-items-start mb-3">
            <div>
              {title && <h5 className="card-title mb-0">{title}</h5>}
              {subtitle && <small className="text-muted">{subtitle}</small>}
            </div>
            {headerAction && <div>{headerAction}</div>}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}