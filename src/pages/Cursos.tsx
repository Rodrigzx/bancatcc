import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { cursoService } from '../services/cursoService';
import { usuarioService } from '../services/usuarioService';
import { alunoService } from '../services/alunoService';
import type { Curso } from '../models/Curso';
import type { Usuario } from '../models/Usuario';

interface FormCurso {
  nome: string;
  codigo: string;
  coordenadorId: string;
}

const CURSO_VAZIO: FormCurso = { nome: '', codigo: '', coordenadorId: '' };

export const Cursos = () => {
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [coordenadores, setCoordenadores] = useState<Usuario[]>([]);
  const [editando, setEditando] = useState<Curso | null>(null);
  const [form, setForm] = useState<FormCurso>(CURSO_VAZIO);

  const carregar = async () => {
    try {
      setCursos(await cursoService.listar());
      setCoordenadores(await usuarioService.listarPorPerfil('COORDENADOR'));
    } catch {
      setErro('Erro ao carregar os cursos. Verifique se a API está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const limpar = () => {
    setForm(CURSO_VAZIO);
    setEditando(null);
    setErros({});
  };

  const validar = (): boolean => {
    const novosErros: Record<string, string> = {};
    if (form.nome.trim().length < 3) novosErros.nome = 'Informe o nome do curso.';
    if (!form.codigo.trim()) novosErros.codigo = 'Informe o código do curso.';
    if (!form.coordenadorId) novosErros.coordenadorId = 'Selecione o coordenador.';
    const outros = cursos.filter((c) => !editando || c.id !== editando.id);
    if (outros.some((c) => c.codigo.toLowerCase() === form.codigo.trim().toLowerCase())) {
      novosErros.codigo = 'Já existe um curso com esse código.';
    }
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const salvar = async () => {
    if (!validar()) return;
    const dados = {
      nome: form.nome.trim(),
      codigo: form.codigo.trim(),
      coordenadorId: Number(form.coordenadorId),
    };
    try {
      if (editando) {
        await cursoService.atualizar(editando.id, dados);
        setSucesso('Curso atualizado.');
      } else {
        await cursoService.criar(dados);
        setSucesso('Curso cadastrado.');
      }
      limpar();
      await carregar();
    } catch {
      setErro('Erro ao salvar o curso.');
    }
  };

  const editar = (c: Curso) => {
    setEditando(c);
    setForm({ nome: c.nome, codigo: c.codigo, coordenadorId: String(c.coordenadorId) });
    setErros({});
  };

  const excluir = async (c: Curso) => {
    if (!window.confirm(`Excluir o curso ${c.nome}?`)) return;
    try {
      // não deixa excluir curso que já tem alunos
      const alunos = await alunoService.listar();
      if (alunos.some((a) => a.cursoId === c.id)) {
        setErro('Este curso tem alunos cadastrados e não pode ser excluído.');
        return;
      }
      await cursoService.excluir(c.id);
      setSucesso('Curso excluído.');
      await carregar();
    } catch {
      setErro('Erro ao excluir o curso.');
    }
  };

  const nomeCoordenador = (id: number) => {
    const coordenador = coordenadores.find((u) => u.id === id);
    return coordenador ? coordenador.nome : '-';
  };

  if (carregando) return <Spinner />;

  return (
    <>
      <h2 className="fw-bold mb-4">Cursos</h2>
      {sucesso && <Alert variant="success" onClose={() => setSucesso('')}>{sucesso}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}

      <div className="row g-4">
        <div className="col-lg-4">
          <Card title={editando ? 'Editar curso' : 'Novo curso'}>
            <Input label="Nome" name="nome" value={form.nome} error={erros.nome} placeholder="Ex.: Ciência da Computação"
              onChange={(v) => setForm({ ...form, nome: v })} />
            <Input label="Código" name="codigo" value={form.codigo} error={erros.codigo} placeholder="Ex.: CC"
              onChange={(v) => setForm({ ...form, codigo: v })} />
            <Select label="Coordenador" name="coordenadorId" value={form.coordenadorId} error={erros.coordenadorId}
              placeholder="Selecione..." options={coordenadores.map((u) => ({ value: String(u.id), label: u.nome }))}
              onChange={(v) => setForm({ ...form, coordenadorId: v })} />
            <div className="d-flex gap-2">
              <Button variant="outline-secondary" className="w-50" onClick={limpar}>Cancelar</Button>
              <Button variant={editando ? 'warning' : 'primary'} className="w-50" onClick={salvar}>
                {editando ? 'Atualizar' : 'Salvar'}
              </Button>
            </div>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Cursos cadastrados">
            <Table
              data={cursos}
              mensagemVazia="Nenhum curso cadastrado."
              columns={[
                { titulo: 'Nome', render: (c) => c.nome },
                { titulo: 'Código', render: (c) => c.codigo },
                { titulo: 'Coordenador', render: (c) => nomeCoordenador(c.coordenadorId) },
              ]}
              renderActions={(c) => (
                <div className="d-flex gap-2">
                  <Button size="sm" variant="outline-primary" onClick={() => editar(c)}>Editar</Button>
                  <Button size="sm" variant="outline-danger" onClick={() => excluir(c)}>Excluir</Button>
                </div>
              )}
            />
          </Card>
        </div>
      </div>
    </>
  );
};
