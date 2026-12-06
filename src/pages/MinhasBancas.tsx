import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { authService } from '../services/authService';
import { professorService } from '../services/professorService';
import { membroBancaService } from '../services/membroBancaService';
import { tccService } from '../services/tccService';
import { alunoService } from '../services/alunoService';
import { agoraIso, formatarDataHora } from '../models/Formatacao';
import type { Aluno } from '../models/Aluno';
import { conviteDoMembro } from '../models/MembroBanca';
import type { MembroBanca, StatusConvite } from '../models/MembroBanca';
import type { Tcc } from '../models/Tcc';

export const MinhasBancas = () => {
  const usuario = authService.usuarioLogado()!;
  const navigate = useNavigate();
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [participacoes, setParticipacoes] = useState<MembroBanca[]>([]);
  const [tccs, setTccs] = useState<Tcc[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);

  const carregar = async () => {
    try {
      const professor = await professorService.buscarPorUsuario(usuario.id);
      if (!professor) {
        setErro('Seu usuário não está cadastrado como professor (coleção professores do db.json).');
        return;
      }
      const lista = await membroBancaService.listarPorProfessor(professor.id);
      lista.sort((a, b) => (b.banca?.dataHoraInicio || '').localeCompare(a.banca?.dataHoraInicio || ''));
      setParticipacoes(lista);
      setTccs(await tccService.listar());
      setAlunos(await alunoService.listar());
    } catch {
      setErro('Erro ao carregar os dados. Verifique se a API está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const tccDaBanca = (m: MembroBanca) => tccs.find((t) => m.banca && t.id === m.banca.tccId);

  const nomeDoAluno = (m: MembroBanca) => {
    const tcc = tccDaBanca(m);
    const aluno = alunos.find((a) => tcc && a.id === tcc.alunoId);
    return aluno && aluno.usuario ? aluno.usuario.nome : '-';
  };

  const responderConvite = async (m: MembroBanca, resposta: StatusConvite) => {
    try {
      await membroBancaService.atualizar(m.id, { statusConvite: resposta, respondidoEm: agoraIso() });
      setSucesso(resposta === 'ACEITO' ? 'Convite aceito.' : 'Convite recusado.');
      await carregar();
    } catch {
      setErro('Erro ao responder o convite.');
    }
  };

  if (carregando) return <Spinner />;

  return (
    <>
      <h2 className="fw-bold mb-4">Minhas bancas</h2>
      {sucesso && <Alert variant="success" onClose={() => setSucesso('')}>{sucesso}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}

      <Card>
        <Table
          data={participacoes}
          mensagemVazia="Você ainda não participa de nenhuma banca."
          columns={[
            { titulo: 'Data', render: (m) => (m.banca ? formatarDataHora(m.banca.dataHoraInicio) : '-') },
            { titulo: 'Aluno(a)', render: (m) => nomeDoAluno(m) },
            { titulo: 'TCC', render: (m) => <small>{tccDaBanca(m)?.titulo}</small> },
            { titulo: 'Papel', render: (m) => <Badge>{m.papel}</Badge> },
            { titulo: 'Convite', render: (m) => <Badge>{conviteDoMembro(m)}</Badge> },
            { titulo: 'Banca', render: (m) => <Badge>{m.banca?.status}</Badge> },
          ]}
          renderActions={(m) => {
            const status = m.banca?.status;
            if (conviteDoMembro(m) === 'PENDENTE' && status !== 'CANCELADA' && status !== 'REALIZADA') {
              return (
                <div className="d-flex gap-2">
                  <Button size="sm" variant="success" onClick={() => responderConvite(m, 'ACEITO')}>Aceitar</Button>
                  <Button size="sm" variant="outline-danger" onClick={() => responderConvite(m, 'RECUSADO')}>Recusar</Button>
                </div>
              );
            }
            if (conviteDoMembro(m) === 'ACEITO' && m.papel !== 'SUPLENTE' && status === 'CONFIRMADA') {
              return <Button size="sm" onClick={() => navigate(`/professor/bancas/${m.bancaId}/avaliar`)}>Avaliar</Button>;
            }
            return <span className="text-muted small">—</span>;
          }}
        />
      </Card>
    </>
  );
};
