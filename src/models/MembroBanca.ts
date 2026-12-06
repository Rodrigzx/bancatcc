import type { Banca } from './Banca';

export type PapelMembro = 'PRESIDENTE' | 'AVALIADOR' | 'SUPLENTE';
export type StatusConvite = 'PENDENTE' | 'ACEITO' | 'RECUSADO';

export interface MembroBanca {
  id: number;
  bancaId: number;
  professorId: number;
  papel: PapelMembro;
  statusConvite: StatusConvite;
  respondidoEm: string | null;
  banca?: Banca; // preenchido com _expand=banca
}

export type NovoMembroBanca = Omit<MembroBanca, 'id' | 'banca'>;

// Membro cadastrado direto na API, sem statusConvite, conta como convite aceito
export function conviteDoMembro(membro: MembroBanca): StatusConvite {
  return membro.statusConvite || 'ACEITO';
}
