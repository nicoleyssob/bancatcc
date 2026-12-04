import { NavLink } from 'react-router-dom';
import type { PerfilUsuario } from '../models/Usuario';

interface MenuItem {
  to: string;
  label: string;
  icon: string;
}

interface SidebarProps {
  perfil: PerfilUsuario;
}

const menusPorPerfil: Record<PerfilUsuario, MenuItem[]> = {
  ALUNO: [
    { to: '/aluno', label: 'Início', icon: 'bi-house' },
    { to: '/envio-pdf', label: 'Meu TCC / PDF', icon: 'bi-file-earmark-pdf' },
    { to: '/solicitar-banca', label: 'Solicitar banca', icon: 'bi-calendar-plus' },
  ],
  PROFESSOR: [
    { to: '/envio-pdf', label: 'Orientandos e PDFs', icon: 'bi-people' },
    { to: '/avaliacao', label: 'Minhas bancas', icon: 'bi-clipboard-check' },
    { to: '/disponibilidade', label: 'Disponibilidade', icon: 'bi-clock' },
  ],
  COORDENADOR: [
    { to: '/agenda', label: 'Agenda de bancas', icon: 'bi-calendar-event' },
    { to: '/salas', label: 'Salas', icon: 'bi-door-open' },
    { to: '/periodos', label: 'Períodos letivos', icon: 'bi-calendar-range' },
    { to: '/professores', label: 'Professores', icon: 'bi-person-badge' },
  ],
};

export default function Sidebar({ perfil }: SidebarProps) {
  const itens = menusPorPerfil[perfil];

  return (
    <aside className="sidebar-banca d-flex flex-column p-3 text-white flex-shrink-0">
      <div className="d-flex align-items-center gap-2 mb-4 px-2">
        <i className="bi bi-mortarboard-fill fs-4" />
        <span className="fs-5 fw-bold">BancaTCC</span>
      </div>

      <ul className="nav nav-pills flex-column gap-1 mb-auto">
        {itens.map((item) => (
          <li className="nav-item" key={item.to}>
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                `nav-link d-flex align-items-center gap-2 ${isActive ? 'active' : ''}`
              }
            >
              <i className={`bi ${item.icon}`} />
              <span>{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="small text-white-50 px-2 pt-3 border-top border-light border-opacity-25">
        BancaTCC • v1.0
      </div>
    </aside>
  );
}