import { request } from './api';
import type { NovoUsuario, Usuario } from '../models/Usuario';

async function validarCoordenadorUnico(ignorarId?: number): Promise<void> {
  const coordenadores = await request<Usuario[]>('/usuarios?perfil=COORDENADOR');
  const existeOutro = coordenadores.some((c) => c.id !== ignorarId);
  if (existeOutro) {
    throw new Error('Só deve existir um coordenador cadastrado no sistema.');
  }
}

async function validarEmailUnico(email: string, ignorarId?: number): Promise<void> {
  const usuarios = await request<Usuario[]>('/usuarios');
  const emailNormalizado = email.trim().toLowerCase();
  const duplicado = usuarios.some(
    (u) => u.email.trim().toLowerCase() === emailNormalizado && u.id !== ignorarId
  );
  if (duplicado) {
    throw new Error('Já existe um usuário cadastrado com este e-mail.');
  }
}

export const usuarioService = {
  listar: () => request<Usuario[]>('/usuarios'),
  buscarPorId: (id: number) => request<Usuario>(`/usuarios/${id}`),
  buscarPorEmailESenha: (email: string, senha: string) =>
    request<Usuario[]>(
      `/usuarios?email=${encodeURIComponent(email)}&senha=${encodeURIComponent(senha)}`
    ),
  criar: async (dados: NovoUsuario) => {
    await validarEmailUnico(dados.email);
    if (dados.perfil === 'COORDENADOR') {
      await validarCoordenadorUnico();
    }
    return request<Usuario>('/usuarios', {
      method: 'POST',
      body: JSON.stringify({ ...dados, email: dados.email.trim().toLowerCase() }),
    });
  },
  atualizar: async (id: number, dados: Partial<Usuario>) => {
    if (dados.email !== undefined) {
      await validarEmailUnico(dados.email, id);
    }
    if (dados.perfil === 'COORDENADOR') {
      await validarCoordenadorUnico(id);
    }
    const payload =
      dados.email !== undefined
        ? { ...dados, email: dados.email.trim().toLowerCase() }
        : dados;
    return request<Usuario>(`/usuarios/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  excluir: async (id: number) => {
    const usuario = await request<Usuario>(`/usuarios/${id}`);
    if (usuario.perfil === 'COORDENADOR') {
      throw new Error('Não é permitido excluir o único coordenador do sistema.');
    }
    return request<void>(`/usuarios/${id}`, { method: 'DELETE' });
  },
};