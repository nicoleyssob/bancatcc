import type { ResultadoBanca } from './Banca';

export interface Avaliacao {
  id: number;
  membroBancaId: number;
  bancaId: number;
  nota: number;
  parecer: string;
  exigeCorrecoes: boolean;
  avaliadoEm: string;
}

export type NovaAvaliacao = Omit<Avaliacao, 'id'>;

export function calcularNotaFinal(avaliacoesTitulares: Avaliacao[]): number {
  if (avaliacoesTitulares.length === 0) return 0;
  const soma = avaliacoesTitulares.reduce((total, av) => total + av.nota, 0);
  return Number((soma / avaliacoesTitulares.length).toFixed(2));
}

export function definirResultado(
  notaFinal: number,
  avaliacoesTitulares: Avaliacao[]
): ResultadoBanca {
  if (notaFinal < 6) {
    return 'REPROVADO';
  }
  const alguemExigiuCorrecoes = avaliacoesTitulares.some((av) => av.exigeCorrecoes);
  if (alguemExigiuCorrecoes) {
    return 'APROVADO_COM_RESSALVAS';
  }
  return 'APROVADO';
}