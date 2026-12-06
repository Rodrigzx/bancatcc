import { request } from './api';
import type { Banca, NovaBanca } from '../models/Banca';

// Banca remota não tem sala. Se o db.json guardar "salaId": null, o JSON Server
// dá erro 500 em qualquer DELETE (ele olha todas as chaves terminadas em Id).
// Por isso o campo salaId não é enviado quando a banca não tem sala.
function montarCorpo(dados: Partial<Banca>): string {
  const corpo = { ...dados };
  if (corpo.salaId === null) {
    delete corpo.salaId;
  }
  return JSON.stringify(corpo);
}

export const bancaService = {
  listar: () => request<Banca[]>('/bancas'),
  // o _expand=sala não é usado aqui: ele também dá erro 500 quando a banca é remota
  listarCompleto: () =>
    request<Banca[]>('/bancas?_expand=tcc&_embed=membrosBanca&_sort=dataHoraInicio'),
  buscarPorId: (id: number) =>
    request<Banca>(`/bancas/${id}?_expand=tcc&_embed=membrosBanca`),
  listarPorTcc: (tccId: number) => request<Banca[]>(`/bancas?tccId=${tccId}&_sort=id&_order=desc`),
  criar: (dados: NovaBanca) =>
    request<Banca>('/bancas', { method: 'POST', body: montarCorpo(dados) }),
  atualizar: (id: number, dados: Partial<Banca>) =>
    request<Banca>(`/bancas/${id}`, { method: 'PATCH', body: montarCorpo(dados) }),
  excluir: (id: number) => request<void>(`/bancas/${id}`, { method: 'DELETE' }),
};
