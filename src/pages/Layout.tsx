import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { authService } from '../services/authService';
import { periodoService } from '../services/periodoService';
import type { PerfilUsuario } from '../models/Usuario';

interface LayoutProps {
  perfil?: PerfilUsuario;
}

export const Layout = ({ perfil }: LayoutProps) => {
  const usuario = authService.usuarioLogado();
  const navigate = useNavigate();
  const location = useLocation();
  const [periodo, setPeriodo] = useState('');

  useEffect(() => {
    if (!usuario) return;
    periodoService.buscarAtual().then((p) => setPeriodo(p ? p.descricao : ''));
  }, [location.pathname]);

  if (!usuario) {
    return <Navigate to="/login" />;
  }
  if (perfil && usuario.perfil !== perfil) {
    return <Navigate to="/" />;
  }

  const sair = () => {
    authService.sair();
    navigate('/login');
  };

  return (
    <div className="layout">
      <Sidebar perfil={usuario.perfil} />
      <div className="conteudo">
        <Navbar usuario={usuario} periodo={periodo} onSair={sair} />
        <main className="container-fluid p-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
