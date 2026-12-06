import type { ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light' | 'dark';

const CORES: Record<string, Variant> = {
  EM_ANDAMENTO: 'secondary',
  APTO_BANCA: 'warning',
  AGENDADO: 'info',
  APROVADO: 'success',
  APROVADO_COM_RESSALVAS: 'warning',
  REPROVADO: 'danger',
  CONCLUIDO: 'success',
  PENDENTE: 'warning',
  APROVADO_ORIENTADOR: 'success',
  REJEITADO: 'danger',
  PUBLICADO: 'primary',
  SOLICITADA: 'warning',
  CONFIRMADA: 'primary',
  REALIZADA: 'success',
  CANCELADA: 'danger',
  REAGENDADA: 'info',
  ACEITO: 'success',
  RECUSADO: 'danger',
  PRESIDENTE: 'primary',
  AVALIADOR: 'secondary',
  SUPLENTE: 'light',
};

interface BadgeProps {
  children: ReactNode;
  variant?: Variant;
}

export const Badge = ({ children, variant }: BadgeProps) => {
  const cor = variant || CORES[String(children)] || 'secondary';
  return <span className={`badge text-bg-${cor} ${cor === 'light' ? 'border' : ''}`}>{children}</span>;
};
