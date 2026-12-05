import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  verificarConflitoSala,
  type Banca,
  type ModalidadeBanca,
  type StatusBanca,
} from '../models/Banca';
import type { MembroBanca, PapelMembro } from '../models/MembroBanca';
import type { Tcc } from '../models/Tcc';
import type { Aluno } from '../models/Aluno';
import type { Professor } from '../models/Professor';
import type { Usuario } from '../models/Usuario';
import type { Sala } from '../models/Sala';
import { bancaService } from '../services/bancaService';
import { membroBancaService } from '../services/membroBancaService';
import { tccService } from '../services/tccService';
import { alunoService } from '../services/alunoService';
import { professorService } from '../services/professorService';
import { usuarioService } from '../services/usuarioService';
import { salaService } from '../services/salaService';
import Card from '../components/Card';
import Table, { type TableColumn } from '../components/Table';
import Button from '../components/Button';
import Input from '../components/Input';
import Select, { type SelectOption } from '../components/Select';
import Badge, { corPorStatus } from '../components/Badge';
import Modal from '../components/Modal';
import Alert from '../components/Alert';

const textoStatusBanca: Record<StatusBanca, string> = {
  SOLICITADA: 'Solicitada',
  CONFIRMADA: 'Confirmada',
  REAGENDADA: 'Reagendada',
  REALIZADA: 'Realizada',
  CANCELADA: 'Cancelada',
};

const textoPapel: Record<PapelMembro, string> = {
  PRESIDENTE: 'Presidente',
  AVALIADOR: 'Avaliador',
  SUPLENTE: 'Suplente',
};

const opcoesFiltroStatus: SelectOption[] = [
  { value: 'SOLICITADA', label: 'Solicitadas' },
  { value: 'CONFIRMADA', label: 'Confirmadas' },
  { value: 'REAGENDADA', label: 'Reagendadas' },
  { value: 'REALIZADA', label: 'Realizadas' },
  { value: 'CANCELADA', label: 'Canceladas' },
];

const opcoesModalidade: SelectOption[] = [
  { value: 'PRESENCIAL', label: 'Presencial' },
  { value: 'REMOTA', label: 'Remota' },
  { value: 'HIBRIDA', label: 'Híbrida' },
];

const opcoesDuracao: SelectOption[] = [
  { value: 45, label: '45 minutos' },
  { value: 60, label: '60 minutos' },
  { value: 90, label: '90 minutos' },
  { value: 120, label: '120 minutos' },
];

function formatarDataHora(iso: string): string {
  if (!iso) return '-';
  const [data, hora] = iso.split('T');
  const partes = data.split('-');
  if (partes.length !== 3) return iso;
  const horaCurta = hora ? hora.slice(0, 5) : '';
  return `${partes[2]}/${partes[1]}/${partes[0]}${horaCurta ? ` às ${horaCurta}` : ''}`;
}

export default function AgendaBancas() {
  const navigate = useNavigate();
  const [bancas, setBancas] = useState<Banca[]>([]);
  const [membros, setMembros] = useState<MembroBanca[]>([]);
  const [tccs, setTccs] = useState<Tcc[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);

  const [filtroStatus, setFiltroStatus] = useState<string>('');
  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [erro, setErro] = useState<string>('');
  const [sucesso, setSucesso] = useState<string>('');

  // Modal de reagendamento
  const [bancaReagendando, setBancaReagendando] = useState<Banca | null>(null);
  const [data, setData] = useState<string>('');
  const [hora, setHora] = useState<string>('');
  const [duracaoMinutos, setDuracaoMinutos] = useState<string>('60');
  const [modalidade, setModalidade] = useState<ModalidadeBanca>('PRESENCIAL');
  const [salaId, setSalaId] = useState<string>('');
  const [linkRemoto, setLinkRemoto] = useState<string>('');

  const [erroData, setErroData] = useState<string>('');
  const [erroHora, setErroHora] = useState<string>('');
  const [erroSala, setErroSala] = useState<string>('');
  const [erroLink, setErroLink] = useState<string>('');
  const [erroConflito, setErroConflito] = useState<string>('');

  async function carregarDados() {
    try {
      setCarregando(true);
      setErro('');

      const [
        listaBancas,
        listaMembros,
        listaTccs,
        listaAlunos,
        listaProfessores,
        listaUsuarios,
        listaSalas,
      ] = await Promise.all([
        bancaService.listar(),
        membroBancaService.listar(),
        tccService.listar(),
        alunoService.listar(),
        professorService.listar(),
        usuarioService.listar(),
        salaService.listar(),
      ]);

      const ordenadas = [...listaBancas].sort((a, b) =>
        a.dataHoraInicio.localeCompare(b.dataHoraInicio)
      );

      setBancas(ordenadas);
      setMembros(listaMembros);
      setTccs(listaTccs);
      setAlunos(listaAlunos);
      setProfessores(listaProfessores);
      setUsuarios(listaUsuarios);
      setSalas(listaSalas);
    } catch {
      setErro('Não foi possível carregar a agenda de bancas.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, []);

  function buscarTcc(tccId: number): Tcc | undefined {
    return tccs.find((t) => t.id === tccId);
  }

  function nomeDoAlunoPorTcc(tccId: number): string {
    const tcc = buscarTcc(tccId);
    if (!tcc) return '-';
    const aluno = alunos.find((a) => a.id === tcc.alunoId);
    if (!aluno) return '-';
    const user = usuarios.find((u) => u.id === aluno.usuarioId);
    return user ? user.nome : '-';
  }

  function nomeDoProfessor(profId: number): string {
    const prof = professores.find((p) => p.id === profId);
    if (!prof) return '-';
    const user = usuarios.find((u) => u.id === prof.usuarioId);
    return user ? user.nome : '-';
  }

  function nomeDaSala(id?: number | null): string {
    if (!id) return 'Não definida';
    const sala = salas.find((s) => s.id === id);
    return sala ? `${sala.nome} (${sala.bloco})` : '-';
  }

  async function handleConfirmar(banca: Banca) {
    setErro('');
    setSucesso('');

    if (banca.modalidade !== 'REMOTA' && banca.salaId) {
      const conflito = verificarConflitoSala(
        bancas,
        banca.salaId,
        banca.dataHoraInicio,
        banca.duracaoMinutos,
        banca.id
      );
      if (conflito) {
        setErro(
          `Não foi possível confirmar: a ${nomeDaSala(
            banca.salaId
          )} já tem outra banca em ${formatarDataHora(
            conflito.dataHoraInicio
          )}. Reagende antes de confirmar.`
        );
        return;
      }
    }

    try {
      setSalvando(true);
      await bancaService.atualizar(banca.id, { status: 'CONFIRMADA' });
      setSucesso('Banca confirmada com sucesso.');
      await carregarDados();
    } catch {
      setErro('Erro ao confirmar a banca.');
    } finally {
      setSalvando(false);
    }
  }

  async function handleCancelar(banca: Banca) {
    const tcc = buscarTcc(banca.tccId);
    const confirmou = window.confirm(
      `Deseja realmente cancelar a banca de "${tcc ? tcc.titulo : `TCC #${banca.tccId}`}"?`
    );
    if (!confirmou) return;

    try {
      setSalvando(true);
      setErro('');
      setSucesso('');

      await bancaService.atualizar(banca.id, { status: 'CANCELADA' });

      const outraBancaAtiva = bancas.some(
        (b) => b.id !== banca.id && b.tccId === banca.tccId && b.status !== 'CANCELADA'
      );
      if (!outraBancaAtiva) {
        await tccService.atualizar(banca.tccId, { status: 'APTO_BANCA' });
      }

      setSucesso('Banca cancelada com sucesso.');
      await carregarDados();
    } catch {
      setErro('Erro ao cancelar a banca.');
    } finally {
      setSalvando(false);
    }
  }

  function abrirModalReagendar(banca: Banca) {
    const [dataAtual, horaAtual] = banca.dataHoraInicio.split('T');
    setBancaReagendando(banca);
    setData(dataAtual || '');
    setHora(horaAtual ? horaAtual.slice(0, 5) : '');
    setDuracaoMinutos(String(banca.duracaoMinutos));
    setModalidade(banca.modalidade);
    setSalaId(banca.salaId ? String(banca.salaId) : '');
    setLinkRemoto(banca.linkRemoto ?? '');
    setErroData('');
    setErroHora('');
    setErroSala('');
    setErroLink('');
    setErroConflito('');
  }

  function fecharModalReagendar() {
    setBancaReagendando(null);
  }

  const precisaSala = modalidade === 'PRESENCIAL' || modalidade === 'HIBRIDA';
  const precisaLink = modalidade === 'REMOTA' || modalidade === 'HIBRIDA';

  const conflitoReagendamento =
    bancaReagendando && precisaSala && salaId && data && hora
      ? verificarConflitoSala(
          bancas,
          Number(salaId),
          `${data}T${hora}:00`,
          Number(duracaoMinutos) || 60,
          bancaReagendando.id
        )
      : undefined;

  async function handleSalvarReagendamento(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!bancaReagendando) return;

    setErroData('');
    setErroHora('');
    setErroSala('');
    setErroLink('');
    setErroConflito('');

    let valido = true;

    if (!data) {
      setErroData('Informe a nova data.');
      valido = false;
    }

    if (!hora) {
      setErroHora('Informe o novo horário.');
      valido = false;
    }

    if (precisaSala && !salaId) {
      setErroSala('Selecione a sala.');
      valido = false;
    }

    if (precisaLink && !linkRemoto.trim()) {
      setErroLink('Informe o link remoto.');
      valido = false;
    }

    if (!valido) return;

    const novaDataHora = `${data}T${hora}:00`;
    const novaDuracao = Number(duracaoMinutos) || 60;

    try {
      setSalvando(true);
      setErro('');
      setSucesso('');

      const bancasAtuais = await bancaService.listar();
      setBancas(bancasAtuais);

      if (precisaSala) {
        const conflito = verificarConflitoSala(
          bancasAtuais,
          Number(salaId),
          novaDataHora,
          novaDuracao,
          bancaReagendando.id
        );
        if (conflito) {
          setErroConflito(
            `Conflito de horário: a ${nomeDaSala(
              Number(salaId)
            )} já está ocupada em ${formatarDataHora(conflito.dataHoraInicio)} (${
              conflito.duracaoMinutos
            } min).`
          );
          return;
        }
      }

      const dadosAtualizados: Partial<Banca> = {
        dataHoraInicio: novaDataHora,
        duracaoMinutos: novaDuracao,
        modalidade,
        status: 'REAGENDADA',
        ...(precisaSala ? { salaId: Number(salaId) } : {}),
        ...(precisaLink ? { linkRemoto: linkRemoto.trim() } : { linkRemoto: '' }),
      };

      await bancaService.atualizar(bancaReagendando.id, dadosAtualizados);
      setSucesso('Banca reagendada com sucesso.');
      fecharModalReagendar();
      await carregarDados();
    } catch {
      setErro('Erro ao reagendar a banca.');
    } finally {
      setSalvando(false);
    }
  }

  const opcoesSalas: SelectOption[] = salas.map((s) => ({
    value: s.id,
    label: `${s.nome} — ${s.bloco} (${s.capacidade} lugares)`,
  }));

  const bancasFiltradas = filtroStatus
    ? bancas.filter((b) => b.status === filtroStatus)
    : bancas;

  const colunas: TableColumn<Banca>[] = [
    {
      header: 'Data e horário',
      render: (banca) => (
        <div>
          <div className="fw-medium">{formatarDataHora(banca.dataHoraInicio)}</div>
          <small className="text-muted">{banca.duracaoMinutos} min</small>
        </div>
      ),
    },
    {
      header: 'Aluno e TCC',
      render: (banca) => {
        const tcc = buscarTcc(banca.tccId);
        return (
          <div>
            <div className="fw-medium">{nomeDoAlunoPorTcc(banca.tccId)}</div>
            <small className="text-muted">{tcc ? tcc.titulo : `TCC #${banca.tccId}`}</small>
          </div>
        );
      },
    },
    {
      header: 'Modalidade / Local',
      render: (banca) => (
        <div className="small">
          <div className="fw-medium">{banca.modalidade}</div>
          {banca.modalidade !== 'REMOTA' && (
            <div className="text-muted">{nomeDaSala(banca.salaId)}</div>
          )}
          {banca.modalidade !== 'PRESENCIAL' && banca.linkRemoto && (
            <div className="text-truncate" style={{ maxWidth: 190 }}>
              <a href={banca.linkRemoto} target="_blank" rel="noreferrer">
                Link da sala
              </a>
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Banca examinadora',
      render: (banca) => {
        const membrosDaBanca = membros.filter((m) => m.bancaId === banca.id);
        if (membrosDaBanca.length === 0) {
          return <span className="small text-muted">Sem membros</span>;
        }
        return (
          <div className="small">
            {membrosDaBanca.map((m) => (
              <div key={m.id}>
                <span className="text-muted">{textoPapel[m.papel]}:</span>{' '}
                {nomeDoProfessor(m.professorId)}
              </div>
            ))}
          </div>
        );
      },
    },
    {
      header: 'Status',
      render: (banca) => (
        <div>
          <Badge variant={corPorStatus(banca.status)}>
            {textoStatusBanca[banca.status]}
          </Badge>
          {banca.notaFinal !== undefined && banca.resultado && (
            <div className="small text-muted mt-1">
              Nota: <strong>{banca.notaFinal.toFixed(1)}</strong>
            </div>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
        <div>
          <h3 className="fw-bold mb-1">Agenda de bancas</h3>
          <p className="text-muted small mb-0">
            Acompanhe as solicitações, confirme horários, reagende ou cancele defesas
          </p>
        </div>

        <div style={{ minWidth: 220 }}>
          <select
            className="form-select"
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value)}
            aria-label="Filtrar por status"
          >
            <option value="">Todos os status ({bancas.length})</option>
            {opcoesFiltroStatus.map((opt) => {
              const qtd = bancas.filter((b) => b.status === opt.value).length;
              return (
                <option key={opt.value} value={opt.value}>
                  {opt.label} ({qtd})
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {erro && (
        <Alert variant="danger" onClose={() => setErro('')}>
          {erro}
        </Alert>
      )}

      {sucesso && (
        <Alert variant="success" onClose={() => setSucesso('')}>
          {sucesso}
        </Alert>
      )}

      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <div className="card border h-100">
            <div className="card-body d-flex align-items-center gap-3 py-3">
              <div className="resumo-card-icon">
                <i className="bi bi-calendar-event" />
              </div>
              <div>
                <div className="small text-muted">Total</div>
                <div className="fs-4 fw-bold lh-1">{bancas.length}</div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border h-100">
            <div className="card-body d-flex align-items-center gap-3 py-3">
              <div className="resumo-card-icon">
                <i className="bi bi-hourglass-split" />
              </div>
              <div>
                <div className="small text-muted">Solicitadas</div>
                <div className="fs-4 fw-bold lh-1">
                  {bancas.filter((b) => b.status === 'SOLICITADA').length}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border h-100">
            <div className="card-body d-flex align-items-center gap-3 py-3">
              <div className="resumo-card-icon">
                <i className="bi bi-check-circle" />
              </div>
              <div>
                <div className="small text-muted">Confirmadas</div>
                <div className="fs-4 fw-bold lh-1">
                  {bancas.filter((b) => b.status === 'CONFIRMADA').length}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border h-100">
            <div className="card-body d-flex align-items-center gap-3 py-3">
              <div className="resumo-card-icon">
                <i className="bi bi-award" />
              </div>
              <div>
                <div className="small text-muted">Realizadas</div>
                <div className="fs-4 fw-bold lh-1">
                  {bancas.filter((b) => b.status === 'REALIZADA').length}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Card>
        {carregando ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status" />
          </div>
        ) : (
          <Table
            columns={colunas}
            data={bancasFiltradas}
            emptyMessage="Nenhuma banca encontrada para o filtro selecionado."
            renderActions={(banca) => {
              if (banca.status === 'CANCELADA') {
                return <span className="small text-muted">Cancelada</span>;
              }

              if (banca.status === 'REALIZADA') {
                return (
                  <Button
                    variant="outline-primary"
                    size="sm"
                    onClick={() => navigate(`/ata/${banca.id}`)}
                  >
                    Ver ata
                  </Button>
                );
              }

              return (
                <div className="d-flex justify-content-end gap-2 flex-wrap">
                  {(banca.status === 'SOLICITADA' || banca.status === 'REAGENDADA') && (
                    <Button
                      variant="success"
                      size="sm"
                      disabled={salvando}
                      onClick={() => handleConfirmar(banca)}
                    >
                      Confirmar
                    </Button>
                  )}

                  <Button
                    variant="outline-primary"
                    size="sm"
                    disabled={salvando}
                    onClick={() => abrirModalReagendar(banca)}
                  >
                    Reagendar
                  </Button>

                  <Button
                    variant="outline-danger"
                    size="sm"
                    disabled={salvando}
                    onClick={() => handleCancelar(banca)}
                  >
                    Cancelar
                  </Button>
                </div>
              );
            }}
          />
        )}
      </Card>

      <Modal
        show={bancaReagendando !== null}
        title="Reagendar banca"
        onClose={fecharModalReagendar}
        size="lg"
      >
        {bancaReagendando && (
          <form onSubmit={handleSalvarReagendamento} noValidate>
            <div className="mb-3 small text-muted">
              <strong>TCC:</strong>{' '}
              {buscarTcc(bancaReagendando.tccId)?.titulo ?? `TCC #${bancaReagendando.tccId}`}
            </div>

            <div className="row">
              <div className="col-md-4">
                <Input
                  label="Nova data"
                  name="data"
                  type="date"
                  value={data}
                  onChange={(e) => {
                    setData(e.target.value);
                    setErroConflito('');
                  }}
                  error={erroData}
                />
              </div>
              <div className="col-md-4">
                <Input
                  label="Novo horário"
                  name="hora"
                  type="time"
                  value={hora}
                  onChange={(e) => {
                    setHora(e.target.value);
                    setErroConflito('');
                  }}
                  error={erroHora}
                />
              </div>
              <div className="col-md-4">
                <Select
                  label="Duração"
                  name="duracaoMinutos"
                  value={duracaoMinutos}
                  onChange={(e) => {
                    setDuracaoMinutos(e.target.value);
                    setErroConflito('');
                  }}
                  options={opcoesDuracao}
                  placeholder=""
                />
              </div>
            </div>

            <div className="row">
              <div className="col-md-4">
                <Select
                  label="Modalidade"
                  name="modalidade"
                  value={modalidade}
                  onChange={(e) => {
                    setModalidade(e.target.value as ModalidadeBanca);
                    setErroConflito('');
                  }}
                  options={opcoesModalidade}
                  placeholder=""
                />
              </div>

              {precisaSala && (
                <div className={precisaLink ? 'col-md-4' : 'col-md-8'}>
                  <Select
                    label="Sala"
                    name="salaId"
                    value={salaId}
                    onChange={(e) => {
                      setSalaId(e.target.value);
                      setErroConflito('');
                    }}
                    options={opcoesSalas}
                    error={erroSala}
                  />
                </div>
              )}

              {precisaLink && (
                <div className={precisaSala ? 'col-md-4' : 'col-md-8'}>
                  <Input
                    label="Link da reunião remota"
                    name="linkRemoto"
                    type="url"
                    value={linkRemoto}
                    onChange={(e) => setLinkRemoto(e.target.value)}
                    placeholder="https://meet.google.com/..."
                    error={erroLink}
                  />
                </div>
              )}
            </div>

            {(conflitoReagendamento || erroConflito) && (
              <Alert variant="danger">
                <i className="bi bi-exclamation-triangle-fill me-2" />
                {erroConflito ||
                  `Conflito de sala: a ${nomeDaSala(
                    Number(salaId)
                  )} já está reservada em ${formatarDataHora(
                    conflitoReagendamento!.dataHoraInicio
                  )} (${conflitoReagendamento!.duracaoMinutos} min).`}
              </Alert>
            )}

            <div className="d-flex justify-content-end gap-2 mt-2">
              <Button variant="outline-secondary" onClick={fecharModalReagendar}>
                Fechar
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={salvando || Boolean(conflitoReagendamento)}
              >
                {salvando ? 'Salvando...' : 'Salvar reagendamento'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}