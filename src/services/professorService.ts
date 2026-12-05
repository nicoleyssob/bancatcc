import { request } from './api';
import type { NovoProfessor, Professor } from '../models/Professor';

async function validarSiapeUnico(siape: string, ignorarId?: number): Promise<void> {
  const professores = await request<Professor[]>('/professores');
  const siapeNormalizado = siape.trim().toLowerCase();
  const duplicado = professores.some(
    (p) => p.siape.trim().toLowerCase() === siapeNormalizado && p.id !== ignorarId
  );
  if (duplicado) {
    throw new Error('Já existe um professor cadastrado com este SIAPE/registro.');
  }
}

export const professorService = {
  listar: () => request<Professor[]>('/professores'),
  buscarPorId: (id: number) => request<Professor>(`/professores/${id}`),
  buscarPorUsuarioId: (usuarioId: number) =>
    request<Professor[]>(`/professores?usuarioId=${usuarioId}`),
  criar: async (dados: NovoProfessor) => {
    await validarSiapeUnico(dados.siape);
    return request<Professor>('/professores', { method: 'POST', body: JSON.stringify(dados) });
  },
  atualizar: async (id: number, dados: Partial<Professor>) => {
    if (dados.siape !== undefined) {
      await validarSiapeUnico(dados.siape, id);
    }
    return request<Professor>(`/professores/${id}`, { method: 'PATCH', body: JSON.stringify(dados) });
  },
  excluir: (id: number) => request<void>(`/professores/${id}`, { method: 'DELETE' }),
};