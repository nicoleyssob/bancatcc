import { request } from './api';
import type { Avaliacao, NovaAvaliacao } from '../models/Avaliacao';

export const avaliacaoService = {
  listar: () => request<Avaliacao[]>('/avaliacoes'),
  listarPorBanca: (bancaId: number) =>
    request<Avaliacao[]>(`/avaliacoes?bancaId=${bancaId}`),
  criar: (dados: NovaAvaliacao) =>
    request<Avaliacao>('/avaliacoes', { method: 'POST', body: JSON.stringify(dados) }),
  atualizar: (id: number, dados: Partial<Avaliacao>) =>
    request<Avaliacao>(`/avaliacoes/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
};