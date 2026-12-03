export type ModalidadeBanca = 'PRESENCIAL' | 'REMOTA' | 'HIBRIDA';
export type StatusBanca = 'SOLICITADA' | 'CONFIRMADA' | 'REALIZADA' | 'CANCELADA' | 'REAGENDADA';
export type ResultadoBanca = 'APROVADO' | 'APROVADO_COM_RESSALVAS' | 'REPROVADO';

export interface Banca {
  id: number;
  tccId: number;
  salaId?: number | null;
  arquivoAvaliadoId: number;
  dataHoraInicio: string;
  duracaoMinutos: number;
  modalidade: ModalidadeBanca;
  linkRemoto?: string;
  status: StatusBanca;
  notaFinal?: number;
  resultado?: ResultadoBanca;
  prazoCorrecoes?: string;
  criadoEm?: string;
}

export type NovaBanca = Omit<Banca, 'id' | 'notaFinal' | 'resultado'>;
export function verificarConflitoSala(
  bancas: Banca[],
  salaId: number,
  dataHoraInicio: string,
  duracaoMinutos: number,
  ignorarBancaId?: number
): Banca | undefined {
  const inicioNovo = new Date(dataHoraInicio).getTime();
  const fimNovo = inicioNovo + duracaoMinutos * 60 * 1000;

  if (Number.isNaN(inicioNovo)) return undefined;

  return bancas.find((banca) => {
    if (banca.id === ignorarBancaId) return false;
    if (banca.status === 'CANCELADA') return false;
    if (banca.salaId !== salaId) return false;

    const inicioExistente = new Date(banca.dataHoraInicio).getTime();
    const fimExistente = inicioExistente + banca.duracaoMinutos * 60 * 1000;

    return inicioNovo < fimExistente && fimNovo > inicioExistente;
  });
}