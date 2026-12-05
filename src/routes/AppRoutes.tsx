import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { PerfilUsuario, Usuario } from '../models/Usuario';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import Login from '../pages/Login';
import Salas from '../pages/Salas';
import Periodos from '../pages/Periodos';
import Professores from '../pages/Professores';
import Alunos from '../pages/Alunos';
import PainelAluno from '../pages/PainelAluno';
import EnvioPdf from '../pages/EnvioPdf';
import SolicitarBanca from '../pages/SolicitarBanca';
import AgendaBancas from '../pages/AgendaBancas';
import AvaliacaoBanca from '../pages/AvaliacaoBanca';
import Disponibilidade from '../pages/Disponibilidade';
import AtaBanca from '../pages/AtaBanca';

interface AppRoutesProps {
  usuario: Usuario | null;
  onLogin: (usuario: Usuario) => void;
  onLogout: () => void;
}

function rotaInicialPorPerfil(perfil: PerfilUsuario): string {
  if (perfil === 'ALUNO') return '/aluno';
  if (perfil === 'PROFESSOR') return '/envio-pdf';
  return '/agenda';
}

export default function AppRoutes({ usuario, onLogin, onLogout }: AppRoutesProps) {
  if (!usuario) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login onLogin={onLogin} />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  const rotaInicial = rotaInicialPorPerfil(usuario.perfil);

  return (
    <BrowserRouter>
      <div className="d-flex min-vh-100">
        <Sidebar perfil={usuario.perfil} />

        <div className="flex-grow-1 d-flex flex-column">
          <Navbar usuario={usuario} onLogout={onLogout} />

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
              <Route path="/alunos" element={<Alunos />} />
              <Route path="*" element={<Navigate to={rotaInicial} replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}
