import type { ResultadoBanca } from './Banca';

export interface Ata {
  id: number;
  bancaId: number;
  numeroProtocolo: string;
  geradaEm: string;
  geradaPor: number;
  notaFinal: number;
  resultado: ResultadoBanca;
  observacoes?: string;
}

export type NovaAta = Omit<Ata, 'id'>;