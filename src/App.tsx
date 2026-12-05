import { useState } from 'react';
import type { Usuario } from './models/Usuario';
import AppRoutes from './routes/AppRoutes';

const CHAVE_USUARIO = 'bancatcc_usuario';

function carregarUsuarioSalvo(): Usuario | null {
  const salvo = localStorage.getItem(CHAVE_USUARIO);
  if (!salvo) return null;
  try {
    return JSON.parse(salvo) as Usuario;
  } catch {
    return null;
  }
}

export default function App() {
  const [usuario, setUsuario] = useState<Usuario | null>(() => carregarUsuarioSalvo());

  function handleLogin(usuarioLogado: Usuario) {
    localStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuarioLogado));
    setUsuario(usuarioLogado);
  }

  function handleLogout() {
    localStorage.removeItem(CHAVE_USUARIO);
    setUsuario(null);
  }

  return (
    <AppRoutes
      usuario={usuario}
      onLogin={handleLogin}
      onLogout={handleLogout}
    />
  );
}
