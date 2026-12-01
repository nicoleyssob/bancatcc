import type { Usuario } from '../models/Usuario';
import Button from './Button';

interface NavbarProps {
  usuario: Usuario;
  periodoAtual?: string;
  onLogout: () => void;
}

const nomePerfil: Record<Usuario['perfil'], string> = {
  ALUNO: 'Aluno',
  PROFESSOR: 'Professor',
  COORDENADOR: 'Coordenador',
};

export default function Navbar({
  usuario,
  periodoAtual = '2026-2',
  onLogout,
}: NavbarProps) {
  const inicial = usuario.nome.charAt(0).toUpperCase();

  return (
    <nav className="navbar bg-white border-bottom px-4 py-2">
      <div className="d-flex align-items-center gap-2">
        <span className="text-muted small">Período letivo</span>
        <span className="badge text-bg-light border text-dark">{periodoAtual}</span>
      </div>

      <div className="d-flex align-items-center gap-3">
        <div className="text-end lh-sm">
          <div className="fw-semibold small">{usuario.nome}</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>
            {nomePerfil[usuario.perfil]}
          </div>
        </div>

        <div
          className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold"
          style={{ width: 36, height: 36 }}
        >
          {inicial}
        </div>

        <Button variant="outline-secondary" size="sm" onClick={onLogout}>
          <i className="bi bi-box-arrow-right me-1" />
          Sair
        </Button>
      </div>
    </nav>
  );
}