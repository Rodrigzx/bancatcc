import type { Usuario } from '../models/Usuario';

interface NavbarProps {
  usuario: Usuario;
  periodo: string;
  onSair: () => void;
}

const NOMES_PERFIL = { ALUNO: 'Aluno', PROFESSOR: 'Professor', COORDENADOR: 'Coordenador' };

export const Navbar = ({ usuario, periodo, onSair }: NavbarProps) => {
  return (
    <nav className="navbar bg-white border-bottom px-4 py-2">
      <div className="d-flex align-items-center gap-2">
        <span className="text-muted">Período letivo</span>
        <span className="badge text-bg-light border fs-6">{periodo || '-'}</span>
      </div>
      <div className="d-flex align-items-center gap-3">
        <div className="text-end lh-sm d-none d-sm-block">
          <div className="fw-semibold">{usuario.nome}</div>
          <small className="text-muted">{NOMES_PERFIL[usuario.perfil]}</small>
        </div>
        <div className="avatar">{usuario.nome.replace('Prof. ', '').replace('Profa. ', '').charAt(0)}</div>
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onSair} title="Sair">
          <i className="bi bi-box-arrow-right"></i>
        </button>
      </div>
    </nav>
  );
};
