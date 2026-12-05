import { request } from './api';
import type { Aluno, NovoAluno } from '../models/Aluno';

async function validarMatriculaUnica(matricula: string, ignorarId?: number): Promise<void> {
  const alunos = await request<Aluno[]>('/alunos');
  const matriculaNormalizada = matricula.trim().toLowerCase();
  const duplicada = alunos.some(
    (a) => a.matricula.trim().toLowerCase() === matriculaNormalizada && a.id !== ignorarId
  );
  if (duplicada) {
    throw new Error('Já existe um aluno cadastrado com esta matrícula.');
  }
}

export const alunoService = {
  listar: () => request<Aluno[]>('/alunos'),
  buscarPorId: (id: number) => request<Aluno>(`/alunos/${id}`),
  buscarPorUsuarioId: (usuarioId: number) =>
    request<Aluno[]>(`/alunos?usuarioId=${usuarioId}`),
  criar: async (dados: NovoAluno) => {
    await validarMatriculaUnica(dados.matricula);
    return request<Aluno>('/alunos', { method: 'POST', body: JSON.stringify(dados) });
  },
  atualizar: async (id: number, dados: Partial<Aluno>) => {
    if (dados.matricula !== undefined) {
      await validarMatriculaUnica(dados.matricula, id);
    }
    return request<Aluno>(`/alunos/${id}`, { method: 'PATCH', body: JSON.stringify(dados) });
  },
  excluir: (id: number) => request<void>(`/alunos/${id}`, { method: 'DELETE' }),
};