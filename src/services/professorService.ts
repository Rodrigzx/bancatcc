import { request } from './api';
import type { NovoProfessor, Professor } from '../models/Professor';

export const professorService = {
  listar: () => request<Professor[]>('/professores?_expand=usuario'),
  buscarPorId: (id: number) => request<Professor>(`/professores/${id}?_expand=usuario`),
  buscarPorUsuario: async (usuarioId: number): Promise<Professor | null> => {
    const lista = await request<Professor[]>(`/professores?usuarioId=${usuarioId}`);
    return lista.length > 0 ? lista[0] : null;
  },
  criar: (dados: NovoProfessor) =>
    request<Professor>('/professores', { method: 'POST', body: JSON.stringify(dados) }),
  atualizar: (id: number, dados: Partial<Professor>) =>
    request<Professor>(`/professores/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
  excluir: (id: number) => request<void>(`/professores/${id}`, { method: 'DELETE' }),
};
