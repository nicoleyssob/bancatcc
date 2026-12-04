import { request } from './api';
import type { Ata, NovaAta } from '../models/Ata';

export const ataService = {
  listar: () => request<Ata[]>('/atas'),
  listarPorBanca: (bancaId: number) => request<Ata[]>(`/atas?bancaId=${bancaId}`),
  criar: (dados: NovaAta) =>
    request<Ata>('/atas', { method: 'POST', body: JSON.stringify(dados) }),
  atualizar: (id: number, dados: Partial<Ata>) =>
    request<Ata>(`/atas/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
};