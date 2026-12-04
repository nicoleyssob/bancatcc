export interface Disponibilidade {
  id: number;
  professorId: number;
  data: string;
  horaInicio: string;
  horaFim: string;
}

export type NovaDisponibilidade = Omit<Disponibilidade, 'id'>;

export interface HorarioComum {
  data: string;
  horaInicio: string;
  horaFim: string;
}

interface IntervaloMinutos {
  inicio: number;
  fim: number;
}

export function paraMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

export function paraHora(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function encontrarHorariosEmComum(
  disponibilidades: Disponibilidade[],
  professorIds: number[],
  duracaoMinutos: number
): HorarioComum[] {
  const idsUnicos = Array.from(new Set(professorIds));
  if (idsUnicos.length === 0) return [];

  const porProfessor = idsUnicos.map((profId) =>
    disponibilidades.filter((d) => d.professorId === profId)
  );

  // Se algum professor ainda nao cadastrou nenhuma disponibilidade, nao ha horario em comum
  if (porProfessor.some((lista) => lista.length === 0)) {
    return [];
  }

  const datasPrimeiro = Array.from(new Set(porProfessor[0].map((d) => d.data)));
  const resultado: HorarioComum[] = [];

  for (const data of datasPrimeiro) {
    let intervalosComuns: IntervaloMinutos[] = porProfessor[0]
      .filter((d) => d.data === data)
      .map((d) => ({
        inicio: paraMinutos(d.horaInicio),
        fim: paraMinutos(d.horaFim),
      }));

    for (let i = 1; i < porProfessor.length; i++) {
      const intervalosProf = porProfessor[i]
        .filter((d) => d.data === data)
        .map((d) => ({
          inicio: paraMinutos(d.horaInicio),
          fim: paraMinutos(d.horaFim),
        }));

      const proximos: IntervaloMinutos[] = [];

      for (const a of intervalosComuns) {
        for (const b of intervalosProf) {
          const inicio = Math.max(a.inicio, b.inicio);
          const fim = Math.min(a.fim, b.fim);
          if (fim - inicio >= duracaoMinutos) {
            proximos.push({ inicio, fim });
          }
        }
      }

      intervalosComuns = proximos;
      if (intervalosComuns.length === 0) break;
    }

    for (const intervalo of intervalosComuns) {
      resultado.push({
        data,
        horaInicio: paraHora(intervalo.inicio),
        horaFim: paraHora(intervalo.fim),
      });
    }
  }

  return resultado.sort((a, b) =>
    `${a.data}T${a.horaInicio}`.localeCompare(`${b.data}T${b.horaInicio}`)
  );
}