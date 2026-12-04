import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { PerfilUsuario, Usuario } from './models/Usuario';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Salas from './pages/Salas';
import Periodos from './pages/Periodos';
import Professores from './pages/Professores';
import PainelAluno from './pages/PainelAluno';
import EnvioPdf from './pages/EnvioPdf';
import SolicitarBanca from './pages/SolicitarBanca';
import AgendaBancas from './pages/AgendaBancas';
import AvaliacaoBanca from './pages/AvaliacaoBanca';
import Disponibilidade from './pages/Disponibilidade';
import AtaBanca from './pages/AtaBanca';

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

function rotaInicialPorPerfil(perfil: PerfilUsuario): string {
  if (perfil === 'ALUNO') return '/aluno';
  if (perfil === 'PROFESSOR') return '/envio-pdf';
  return '/agenda';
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

  if (!usuario) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login onLogin={handleLogin} />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  const rotaInicial = rotaInicialPorPerfil(usuario.perfil);

  return (
    <BrowserRouter>
      <div className="d-flex min-vh-100 bg-white">
        <Sidebar perfil={usuario.perfil} />

        <div className="flex-grow-1 d-flex flex-column bg-white">
          <Navbar usuario={usuario} onLogout={handleLogout} />

          <main className="container-fluid p-4 flex-grow-1">
            <Routes>
              <Route path="/aluno" element={<PainelAluno usuario={usuario} />} />
              <Route path="/envio-pdf" element={<EnvioPdf usuario={usuario} />} />
              <Route path="/solicitar-banca" element={<SolicitarBanca usuario={usuario} />} />
              <Route path="/agenda" element={<AgendaBancas />} />
              <Route path="/avaliacao" element={<AvaliacaoBanca usuario={usuario} />} />
              <Route path="/disponibilidade" element={<Disponibilidade usuario={usuario} />} />
              <Route path="/ata/:bancaId" element={<AtaBanca usuario={usuario} />} />
              <Route path="/salas" element={<Salas />} />
              <Route path="/periodos" element={<Periodos />} />
              <Route path="/professores" element={<Professores />} />
              <Route path="*" element={<Navigate to={rotaInicial} replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}