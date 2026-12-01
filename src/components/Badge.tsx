import type { ReactNode } from 'react';

export type BadgeVariant =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'danger'
  | 'warning'
  | 'info'
  | 'light';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
}

export function corPorStatus(status: string): BadgeVariant {
  switch (status) {
    case 'APROVADO':
    case 'APROVADO_ORIENTADOR':
    case 'REALIZADA':
    case 'ACEITO':
    case 'CONCLUIDO':
    case 'PUBLICADO':
      return 'success';
    case 'CONFIRMADA':
    case 'AGENDADO':
    case 'PRESIDENTE':
      return 'primary';
    case 'PENDENTE':
    case 'SOLICITADA':
    case 'APTO_BANCA':
    case 'APROVADO_COM_RESSALVAS':
    case 'REAGENDADA':
      return 'warning';
    case 'REJEITADO':
    case 'REPROVADO':
    case 'CANCELADA':
    case 'RECUSADO':
      return 'danger';
    default:
      return 'secondary';
  }
}

export default function Badge({ children, variant = 'secondary' }: BadgeProps) {
  return <span className={`badge text-bg-${variant}`}>{children}</span>;
}