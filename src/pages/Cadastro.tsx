import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Checkbox } from '../components/Checkbox';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Spinner } from '../components/Spinner';
import { authService } from '../services/authService';
import { usuarioService } from '../services/usuarioService';
import { alunoService } from '../services/alunoService';
import { professorService } from '../services/professorService';
import { cursoService } from '../services/cursoService';
import { agoraIso } from '../models/Formatacao';
import type { Curso } from '../models/Curso';
import type { Titulacao } from '../models/Professor';
import type { PerfilUsuario } from '../models/Usuario';

interface FormCadastro {
  perfil: PerfilUsuario;
  nome: string;
  email: string;
  senha: string;
  confirmarSenha: string;
  matricula: string;
  cursoId: string;
  siape: string;
  titulacao: Titulacao;
  areaAtuacao: string;
  externo: boolean;
  instituicaoOrigem: string;
}

const FORM_VAZIO: FormCadastro = {
  perfil: 'ALUNO', nome: '', email: '', senha: '', confirmarSenha: '', matricula: '', cursoId: '',
  siape: '', titulacao: 'MESTRE', areaAtuacao: '', externo: false, instituicaoOrigem: '',
};

const OPCOES_TITULACAO = [
  { value: 'ESPECIALISTA', label: 'Especialista' },
  { value: 'MESTRE', label: 'Mestre' },
  { value: 'DOUTOR', label: 'Doutor' },
];

export const Cadastro = () => {
  const navigate = useNavigate();
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [existeCoordenador, setExisteCoordenador] = useState(true);
  const [form, setForm] = useState<FormCadastro>(FORM_VAZIO);

  useEffect(() => {
    const carregar = async () => {
      try {
        setCursos(await cursoService.listar());
        const coordenadores = await usuarioService.listarPorPerfil('COORDENADOR');
        setExisteCoordenador(coordenadores.length > 0);
      } catch {
        setErro('Não foi possível conectar à API. Verifique se o "npm run api" está rodando.');
      } finally {
        setCarregando(false);
      }
    };
    carregar();
  }, []);

  // coordenador só pode se cadastrar quando ainda não existe nenhum (primeiro acesso)
  const opcoesPerfil = [
    { value: 'ALUNO', label: 'Aluno' },
    { value: 'PROFESSOR', label: 'Professor' },
    ...(existeCoordenador ? [] : [{ value: 'COORDENADOR', label: 'Coordenador (primeiro acesso)' }]),
  ];

  const validar = (): boolean => {
    const novosErros: Record<string, string> = {};
    if (form.nome.trim().length < 3) novosErros.nome = 'Informe o nome completo.';
    if (!form.email.includes('@')) novosErros.email = 'Informe um e-mail válido.';
    if (form.senha.length < 3) novosErros.senha = 'A senha deve ter pelo menos 3 caracteres.';
    if (form.confirmarSenha !== form.senha) novosErros.confirmarSenha = 'As senhas não são iguais.';
    if (form.perfil === 'ALUNO') {
      if (!form.matricula.trim()) novosErros.matricula = 'Informe a matrícula.';
      if (!form.cursoId) novosErros.cursoId = 'Selecione o curso.';
    }
    if (form.perfil === 'PROFESSOR') {
      if (!form.siape.trim()) novosErros.siape = 'Informe o SIAPE.';
      if (!form.areaAtuacao.trim()) novosErros.areaAtuacao = 'Informe a área de atuação.';
      if (form.externo && !form.instituicaoOrigem.trim()) novosErros.instituicaoOrigem = 'Informe a instituição de origem.';
    }
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  // confere no banco o que não pode repetir (e-mail, matrícula, SIAPE)
  const buscarRepetidos = async (): Promise<Record<string, string>> => {
    const repetidos: Record<string, string> = {};
    if ((await usuarioService.buscarPorEmail(form.email.trim())).length > 0) {
      repetidos.email = 'E-mail já cadastrado.';
    }
    if (form.perfil === 'ALUNO') {
      const alunos = await alunoService.listar();
      if (alunos.some((a) => a.matricula === form.matricula.trim())) repetidos.matricula = 'Já existe um aluno com essa matrícula.';
    }
    if (form.perfil === 'PROFESSOR') {
      const professores = await professorService.listar();
      if (professores.some((p) => p.siape === form.siape.trim())) repetidos.siape = 'Já existe um professor com esse SIAPE.';
    }
    if (form.perfil === 'COORDENADOR') {
      const coordenadores = await usuarioService.listarPorPerfil('COORDENADOR');
      if (coordenadores.length > 0) repetidos.perfil = 'Já existe um coordenador cadastrado.';
    }
    return repetidos;
  };

  const cadastrar = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');
    if (!validar()) return;

    setSalvando(true);
    try {
      const repetidos = await buscarRepetidos();
      if (Object.keys(repetidos).length > 0) {
        setErros(repetidos);
        return;
      }

      const usuario = await usuarioService.criar({
        nome: form.nome.trim(),
        email: form.email.trim(),
        senha: form.senha,
        perfil: form.perfil,
        ativo: true,
        criadoEm: agoraIso(),
      });

      try {
        if (form.perfil === 'ALUNO') {
          await alunoService.criar({ usuarioId: usuario.id, cursoId: Number(form.cursoId), matricula: form.matricula.trim() });
        }
        if (form.perfil === 'PROFESSOR') {
          await professorService.criar({
            usuarioId: usuario.id,
            siape: form.siape.trim(),
            titulacao: form.titulacao,
            areaAtuacao: form.areaAtuacao.trim(),
            externo: form.externo,
            instituicaoOrigem: form.externo ? form.instituicaoOrigem.trim() : '',
          });
        }
      } catch (erroRegistro) {
        // se o segundo cadastro falhar, desfaz o usuário para não sobrar login sem aluno/professor
        await usuarioService.excluir(usuario.id);
        throw erroRegistro;
      }

      await authService.entrar(form.email.trim(), form.senha);
      navigate('/');
    } catch {
      setErro('Não foi possível concluir o cadastro. Verifique se o "npm run api" está rodando.');
    } finally {
      setSalvando(false);
    }
  };

  const mudar = (campo: keyof FormCadastro, valor: string | boolean) => setForm({ ...form, [campo]: valor });

  if (carregando) return <Spinner />;

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-6 col-xl-5">
          <h1 className="h3 fw-bold text-center mb-4">
            <i className="bi bi-mortarboard-fill me-2"></i>BancaTCC
          </h1>
          <Card title="Criar conta">
            <form onSubmit={cadastrar} noValidate>
              {erro && <Alert variant="danger">{erro}</Alert>}
              {!existeCoordenador && (
                <Alert variant="info">Ainda não existe coordenador. Quem se cadastrar como coordenador poderá cadastrar cursos, períodos e salas.</Alert>
              )}

              <Select label="Eu sou" name="perfil" value={form.perfil} options={opcoesPerfil} error={erros.perfil}
                onChange={(v) => mudar('perfil', v)} />
              <Input label="Nome completo" name="nome" value={form.nome} error={erros.nome}
                onChange={(v) => mudar('nome', v)} />
              <Input label="E-mail" name="email" type="email" value={form.email} error={erros.email}
                onChange={(v) => mudar('email', v)} />
              <div className="row">
                <div className="col-sm-6">
                  <Input label="Senha" name="senha" type="password" value={form.senha} error={erros.senha}
                    onChange={(v) => mudar('senha', v)} />
                </div>
                <div className="col-sm-6">
                  <Input label="Confirmar senha" name="confirmarSenha" type="password" value={form.confirmarSenha}
                    error={erros.confirmarSenha} onChange={(v) => mudar('confirmarSenha', v)} />
                </div>
              </div>

              {form.perfil === 'ALUNO' && (
                <>
                  {cursos.length === 0 && (
                    <Alert variant="warning">Nenhum curso cadastrado ainda. A coordenação precisa cadastrar o curso antes.</Alert>
                  )}
                  <Input label="Matrícula" name="matricula" value={form.matricula} error={erros.matricula}
                    onChange={(v) => mudar('matricula', v)} />
                  <Select label="Curso" name="cursoId" value={form.cursoId} error={erros.cursoId} placeholder="Selecione..."
                    options={cursos.map((c) => ({ value: String(c.id), label: c.nome }))}
                    onChange={(v) => mudar('cursoId', v)} />
                </>
              )}

              {form.perfil === 'PROFESSOR' && (
                <>
                  <div className="row">
                    <div className="col-sm-6">
                      <Input label="SIAPE" name="siape" value={form.siape} error={erros.siape}
                        onChange={(v) => mudar('siape', v)} />
                    </div>
                    <div className="col-sm-6">
                      <Select label="Titulação" name="titulacao" value={form.titulacao} options={OPCOES_TITULACAO}
                        onChange={(v) => mudar('titulacao', v)} />
                    </div>
                  </div>
                  <Input label="Área de atuação" name="areaAtuacao" value={form.areaAtuacao} error={erros.areaAtuacao}
                    onChange={(v) => mudar('areaAtuacao', v)} />
                  <Checkbox label="Membro externo à instituição" name="externo" checked={form.externo}
                    onChange={(v) => mudar('externo', v)} />
                  {form.externo && (
                    <Input label="Instituição de origem" name="instituicaoOrigem" value={form.instituicaoOrigem}
                      error={erros.instituicaoOrigem} onChange={(v) => mudar('instituicaoOrigem', v)} />
                  )}
                </>
              )}

              <Button type="submit" className="w-100" disabled={salvando}>
                {salvando ? 'Cadastrando...' : 'Cadastrar'}
              </Button>
              <p className="text-center mt-3 mb-0">
                Já tem conta? <Link to="/login">Entrar</Link>
              </p>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};
