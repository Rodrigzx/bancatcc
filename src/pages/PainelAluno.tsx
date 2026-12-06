import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Spinner } from '../components/Spinner';
import { authService } from '../services/authService';
import { alunoService } from '../services/alunoService';
import { tccService } from '../services/tccService';
import { bancaService } from '../services/bancaService';
import { professorService } from '../services/professorService';
import { salaService } from '../services/salaService';
import { formatarData, formatarDataHora, formatarNota } from '../models/Formatacao';
import type { Tcc } from '../models/Tcc';
import type { Banca } from '../models/Banca';
import type { Professor } from '../models/Professor';
import type { Sala } from '../models/Sala';

export const PainelAluno = () => {
  const usuario = authService.usuarioLogado()!;
  const navigate = useNavigate();
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [tcc, setTcc] = useState<Tcc | null>(null);
  const [banca, setBanca] = useState<Banca | null>(null);
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);

  const carregar = async () => {
    try {
      setProfessores(await professorService.listar());
      setSalas(await salaService.listar());
      const aluno = await alunoService.buscarPorUsuario(usuario.id);
      if (!aluno) {
        setErro('Seu usuário não está cadastrado como aluno (coleção alunos do db.json).');
        return;
      }
      const tccDoAluno = await tccService.buscarPorAluno(aluno.id);
      setTcc(tccDoAluno);
      if (tccDoAluno) {
        const bancas = await bancaService.listarPorTcc(tccDoAluno.id);
        // pega a banca mais recente que não foi cancelada
        const ativa = bancas.find((b) => b.status !== 'CANCELADA');
        setBanca(ativa || null);
      }
    } catch {
      setErro('Erro ao carregar os dados. Verifique se a API está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const nomeProfessor = (id: number | null) => {
    const professor = professores.find((p) => p.id === id);
    return professor && professor.usuario ? professor.usuario.nome : '-';
  };

  const localDaBanca = (b: Banca) => {
    const sala = salas.find((s) => s.id === b.salaId);
    if (b.modalidade === 'REMOTA') return 'Remota';
    return sala ? `${sala.bloco} – ${sala.nome}` : '-';
  };

  if (carregando) return <Spinner />;

  const primeiroNome = usuario.nome.split(' ')[0];

  return (
    <>
      <h2 className="fw-bold mb-0">Olá, {primeiroNome}</h2>
      <p className="text-muted mb-4">Acompanhe o andamento do seu TCC.</p>

      {erro && <Alert variant="danger">{erro}</Alert>}

      {!tcc && (
        <Card>
          <h5>Você ainda não cadastrou seu TCC</h5>
          <p className="text-muted">Cadastre o título, o resumo e o orientador para começar.</p>
          <Button onClick={() => navigate('/aluno/tcc')}>Cadastrar TCC</Button>
        </Card>
      )}

      {tcc && (
        <>
          <Card className="mb-4">
            <div className="d-flex justify-content-between align-items-start gap-3">
              <div>
                <small className="text-muted">Meu TCC</small>
                <h5 className="fw-bold mb-1">{tcc.titulo}</h5>
                <small className="text-muted">
                  Orientador: {nomeProfessor(tcc.orientadorId)}
                  {tcc.coorientadorId && <> · Coorientador(a): {nomeProfessor(tcc.coorientadorId)}</>}
                </small>
              </div>
              <Badge>{tcc.status}</Badge>
            </div>
            <hr />
            <div className="d-flex gap-2">
              <Link to="/aluno/pdf" className="btn btn-outline-primary btn-sm">Enviar PDF / histórico</Link>
              {tcc.status === 'APTO_BANCA' && (
                <Button size="sm" onClick={() => navigate('/aluno/banca')}>Solicitar banca</Button>
              )}
            </div>
          </Card>

          {banca && (
            <Card title="Minha banca" className="mb-4">
              <p className="mb-1">
                {formatarDataHora(banca.dataHoraInicio)} · {localDaBanca(banca)} · <Badge>{banca.status}</Badge>
              </p>
              {banca.status === 'REALIZADA' && banca.notaFinal !== undefined && (
                <>
                  <hr />
                  <p className="mb-2">
                    Nota final: <strong>{formatarNota(banca.notaFinal)}</strong> — <Badge>{banca.resultado}</Badge>
                  </p>
                  {banca.prazoCorrecoes && <p className="mb-0">Prazo para correções: {formatarData(banca.prazoCorrecoes)}</p>}
                </>
              )}
            </Card>
          )}
        </>
      )}
    </>
  );
};
