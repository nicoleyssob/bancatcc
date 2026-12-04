import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Usuario } from '../models/Usuario';
import type { Professor } from '../models/Professor';
import type { Sala } from '../models/Sala';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';
import type { Tcc } from '../models/Tcc';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import {
  verificarConflitoSala,
  type Banca,
  type ModalidadeBanca,
  type NovaBanca,
} from '../models/Banca';
import type { MembroBanca, NovoMembroBanca } from '../models/MembroBanca';
import {
  encontrarHorariosEmComum,
  paraMinutos,
  type Disponibilidade,
} from '../models/Disponibilidade';
import { alunoService } from '../services/alunoService';
import { tccService } from '../services/tccService';
import { arquivoService } from '../services/arquivoService';
import { professorService } from '../services/professorService';
import { usuarioService } from '../services/usuarioService';
import { salaService } from '../services/salaService';
import { periodoService } from '../services/periodoService';
import { bancaService } from '../services/bancaService';
import { membroBancaService } from '../services/membroBancaService';
import { disponibilidadeService } from '../services/disponibilidadeService';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import Select, { type SelectOption } from '../components/Select';
import Badge, { corPorStatus } from '../components/Badge';
import Alert from '../components/Alert';

interface SolicitarBancaProps {
  usuario: Usuario;
}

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

function formatarData(dataIso: string): string {
  if (!dataIso) return '-';
  const partes = dataIso.split('-');
  if (partes.length !== 3) return dataIso;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function formatarDataHora(iso: string): string {
  if (!iso) return '-';
  const [data, hora] = iso.split('T');
  const horaCurta = hora ? hora.slice(0, 5) : '';
  return `${formatarData(data)}${horaCurta ? ` às ${horaCurta}` : ''}`;
}

export default function SolicitarBanca({ usuario }: SolicitarBancaProps) {
  const navigate = useNavigate();

  const [tccs, setTccs] = useState<Tcc[]>([]);
  const [arquivos, setArquivos] = useState<ArquivoTcc[]>([]);
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);
  const [periodos, setPeriodos] = useState<PeriodoLetivo[]>([]);
  const [bancas, setBancas] = useState<Banca[]>([]);
  const [membros, setMembros] = useState<MembroBanca[]>([]);
  const [disponibilidades, setDisponibilidades] = useState<Disponibilidade[]>([]);

  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [erro, setErro] = useState<string>('');
  const [sucesso, setSucesso] = useState<string>('');

  const [tccId, setTccId] = useState<string>('');
  const [modalidade, setModalidade] = useState<ModalidadeBanca>('PRESENCIAL');
  const [data, setData] = useState<string>('');
  const [hora, setHora] = useState<string>('');
  const [duracaoMinutos, setDuracaoMinutos] = useState<string>('60');
  const [salaId, setSalaId] = useState<string>('');
  const [linkRemoto, setLinkRemoto] = useState<string>('');

  const [presidenteId, setPresidenteId] = useState<string>('');
  const [avaliador1Id, setAvaliador1Id] = useState<string>('');
  const [avaliador2Id, setAvaliador2Id] = useState<string>('');
  const [suplenteId, setSuplenteId] = useState<string>('');

  const [erroTcc, setErroTcc] = useState<string>('');
  const [erroData, setErroData] = useState<string>('');
  const [erroHora, setErroHora] = useState<string>('');
  const [erroSala, setErroSala] = useState<string>('');
  const [erroLink, setErroLink] = useState<string>('');
  const [erroPresidente, setErroPresidente] = useState<string>('');
  const [erroAvaliador1, setErroAvaliador1] = useState<string>('');
  const [erroAvaliador2, setErroAvaliador2] = useState<string>('');
  const [erroSuplente, setErroSuplente] = useState<string>('');
  const [erroConflito, setErroConflito] = useState<string>('');

  async function carregarDados() {
    try {
      setCarregando(true);
      setErro('');

      const [
        alunosEncontrados,
        listaArquivos,
        listaProfessores,
        listaUsuarios,
        listaSalas,
        listaPeriodos,
        listaBancas,
        listaMembros,
        listaDisponibilidades,
      ] = await Promise.all([
        alunoService.buscarPorUsuarioId(usuario.id),
        arquivoService.listar(),
        professorService.listar(),
        usuarioService.listar(),
        salaService.listar(),
        periodoService.listar(),
        bancaService.listar(),
        membroBancaService.listar(),
        disponibilidadeService.listar(),
      ]);

      setArquivos(listaArquivos);
      setProfessores(listaProfessores);
      setUsuarios(listaUsuarios);
      setSalas(listaSalas);
      setPeriodos(listaPeriodos);
      setBancas(listaBancas);
      setMembros(listaMembros);
      setDisponibilidades(listaDisponibilidades);

      if (alunosEncontrados.length > 0) {
        const meusTccs = await tccService.listarPorAluno(alunosEncontrados[0].id);
        setTccs(meusTccs);

        const aptos = meusTccs.filter((t) => t.status === 'APTO_BANCA');
        if (aptos.length > 0) {
          setTccId(String(aptos[0].id));
          setPresidenteId(String(aptos[0].orientadorId));
        } else {
          setTccId('');
        }
      } else {
        setTccs([]);
      }
    } catch {
      setErro('Não foi possível carregar os dados para solicitação de banca.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, [usuario.id]);

  const tccsAptos = tccs.filter((t) => t.status === 'APTO_BANCA');
  const tccSelecionado = tccsAptos.find((t) => t.id === Number(tccId));
  const periodoDoTcc = tccSelecionado
    ? periodos.find((p) => p.id === tccSelecionado.periodoId)
    : undefined;

  const precisaSala = modalidade === 'PRESENCIAL' || modalidade === 'HIBRIDA';
  const precisaLink = modalidade === 'REMOTA' || modalidade === 'HIBRIDA';

  const duracaoAtual = Number(duracaoMinutos) || 60;

  const conflitoAtual =
    precisaSala && salaId && data && hora
      ? verificarConflitoSala(
          bancas,
          Number(salaId),
          `${data}T${hora}:00`,
          duracaoAtual
        )
      : undefined;

  const idsTitularesSelecionados = [presidenteId, avaliador1Id, avaliador2Id]
    .filter((id) => id !== '')
    .map(Number);

  const titularesDistintos =
    idsTitularesSelecionados.length === 3 &&
    new Set(idsTitularesSelecionados).size === 3;

  const horariosEmComum = titularesDistintos
    ? encontrarHorariosEmComum(
        disponibilidades,
        idsTitularesSelecionados,
        duracaoAtual
      ).filter((slot) => {
        // Filtra fora horarios em que algum dos professores ja tem outra banca ativa
        const inicioSlot = new Date(`${slot.data}T${slot.horaInicio}:00`).getTime();
        const fimSlot = inicioSlot + duracaoAtual * 60 * 1000;

        const algumOcupado = idsTitularesSelecionados.some((profId) => {
          const bancasDoProf = membros
            .filter((m) => m.professorId === profId && m.statusConvite !== 'RECUSADO')
            .map((m) => bancas.find((b) => b.id === m.bancaId))
            .filter((b): b is Banca => b !== undefined && b.status !== 'CANCELADA');

          return bancasDoProf.some((b) => {
            const inicioBanca = new Date(b.dataHoraInicio).getTime();
            const fimBanca = inicioBanca + b.duracaoMinutos * 60 * 1000;
            return inicioSlot < fimBanca && fimSlot > inicioBanca;
          });
        });

        return !algumOcupado;
      })
    : [];

  const todosTitularesTemCadastro =
    titularesDistintos &&
    idsTitularesSelecionados.every((profId) =>
      disponibilidades.some((d) => d.professorId === profId)
    );

  const horarioEscolhidoDentroDisponibilidade =
    !todosTitularesTemCadastro ||
    !data ||
    !hora ||
    horariosEmComum.some(
      (slot) =>
        slot.data === data &&
        paraMinutos(hora) >= paraMinutos(slot.horaInicio) &&
        paraMinutos(hora) + duracaoAtual <= paraMinutos(slot.horaFim)
    );

  function nomeDaSala(id?: number | null): string {
    if (!id) return '-';
    const sala = salas.find((s) => s.id === id);
    return sala ? `${sala.nome} (${sala.bloco})` : '-';
  }

  function tituloDoTcc(id: number): string {
    const tcc = tccs.find((t) => t.id === id);
    return tcc ? tcc.titulo : `TCC #${id}`;
  }

  function handleTrocarTcc(novoTccId: string) {
    setTccId(novoTccId);
    const encontrado = tccsAptos.find((t) => t.id === Number(novoTccId));
    if (encontrado) {
      setPresidenteId(String(encontrado.orientadorId));
    }
  }

  function limparErros() {
    setErroTcc('');
    setErroData('');
    setErroHora('');
    setErroSala('');
    setErroLink('');
    setErroPresidente('');
    setErroAvaliador1('');
    setErroAvaliador2('');
    setErroSuplente('');
    setErroConflito('');
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    limparErros();

    let valido = true;

    if (!tccSelecionado) {
      setErroTcc('Selecione um TCC apto para banca.');
      valido = false;
    }

    if (!data) {
      setErroData('Informe a data da defesa.');
      valido = false;
    } else if (
      periodoDoTcc &&
      (data < periodoDoTcc.inicioAgendamento || data > periodoDoTcc.fimAgendamento)
    ) {
      setErroData(
        `A data deve estar dentro da janela do período (${formatarData(
          periodoDoTcc.inicioAgendamento
        )} a ${formatarData(periodoDoTcc.fimAgendamento)}).`
      );
      valido = false;
    }

    if (!hora) {
      setErroHora('Informe o horário de início.');
      valido = false;
    }

    if (precisaSala && !salaId) {
      setErroSala('Selecione a sala para a defesa.');
      valido = false;
    }

    if (precisaLink && !linkRemoto.trim()) {
      setErroLink('Informe o link da sala virtual (ex: Google Meet ou Teams).');
      valido = false;
    }

    if (!presidenteId) {
      setErroPresidente('Selecione o presidente da banca.');
      valido = false;
    }

    if (!avaliador1Id) {
      setErroAvaliador1('Selecione o 1º avaliador.');
      valido = false;
    } else if (avaliador1Id === presidenteId) {
      setErroAvaliador1('O 1º avaliador não pode ser igual ao presidente.');
      valido = false;
    }

    if (!avaliador2Id) {
      setErroAvaliador2('Selecione o 2º avaliador.');
      valido = false;
    } else if (avaliador2Id === presidenteId || avaliador2Id === avaliador1Id) {
      setErroAvaliador2('Escolha um professor diferente dos demais membros.');
      valido = false;
    }

    if (
      suplenteId &&
      (suplenteId === presidenteId ||
        suplenteId === avaliador1Id ||
        suplenteId === avaliador2Id)
    ) {
      setErroSuplente('O suplente deve ser diferente dos membros titulares.');
      valido = false;
    }

    if (!valido || !tccSelecionado) return;

    const dataHoraInicio = `${data}T${hora}:00`;
    const duracao = Number(duracaoMinutos) || 60;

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
          dataHoraInicio,
          duracao
        );
        if (conflito) {
          setErroConflito(
            `Conflito de horário: a ${nomeDaSala(
              Number(salaId)
            )} já está reservada em ${formatarDataHora(conflito.dataHoraInicio)} (${
              conflito.duracaoMinutos
            } min). Escolha outra sala ou outro horário.`
          );
          return;
        }
      }

      const arquivosDoTcc = arquivos
        .filter((a) => a.tccId === tccSelecionado.id)
        .sort((a, b) => b.versao - a.versao);

      const arquivoAprovado =
        arquivosDoTcc.find(
          (a) => a.tipo === 'PRE_BANCA' && a.status === 'APROVADO_ORIENTADOR'
        ) ?? arquivosDoTcc[0];

      const novaBanca: NovaBanca = {
        tccId: tccSelecionado.id,
        arquivoAvaliadoId: arquivoAprovado ? arquivoAprovado.id : 0,
        dataHoraInicio,
        duracaoMinutos: duracao,
        modalidade,
        status: 'SOLICITADA',
        criadoEm: new Date().toISOString().slice(0, 19),
        ...(precisaSala ? { salaId: Number(salaId) } : {}),
        ...(precisaLink ? { linkRemoto: linkRemoto.trim() } : {}),
      };

      const bancaCriada = await bancaService.criar(novaBanca);

      const membrosParaCriar: NovoMembroBanca[] = [
        {
          bancaId: bancaCriada.id,
          professorId: Number(presidenteId),
          papel: 'PRESIDENTE',
          statusConvite: 'ACEITO',
        },
        {
          bancaId: bancaCriada.id,
          professorId: Number(avaliador1Id),
          papel: 'AVALIADOR',
          statusConvite: 'PENDENTE',
        },
        {
          bancaId: bancaCriada.id,
          professorId: Number(avaliador2Id),
          papel: 'AVALIADOR',
          statusConvite: 'PENDENTE',
        },
      ];

      if (suplenteId) {
        membrosParaCriar.push({
          bancaId: bancaCriada.id,
          professorId: Number(suplenteId),
          papel: 'SUPLENTE',
          statusConvite: 'PENDENTE',
        });
      }

      for (const membro of membrosParaCriar) {
        await membroBancaService.criar(membro);
      }

      await tccService.atualizar(tccSelecionado.id, { status: 'AGENDADO' });

      setData('');
      setHora('');
      setSalaId('');
      setLinkRemoto('');
      setAvaliador1Id('');
      setAvaliador2Id('');
      setSuplenteId('');
      setSucesso(
        'Solicitação de banca enviada com sucesso! Aguarde a confirmação da coordenação.'
      );

      await carregarDados();
    } catch {
      setErro('Erro ao enviar a solicitação de banca.');
    } finally {
      setSalvando(false);
    }
  }

  const opcoesTccsAptos: SelectOption[] = tccsAptos.map((t) => ({
    value: t.id,
    label: t.titulo,
  }));

  const opcoesSalas: SelectOption[] = salas.map((s) => ({
    value: s.id,
    label: `${s.nome} - ${s.bloco} (${s.capacidade} lugares)`,
  }));

  const opcoesProfessores: SelectOption[] = professores.map((prof) => {
    const user = usuarios.find((u) => u.id === prof.usuarioId);
    const nome = user ? user.nome : `Professor #${prof.id}`;
    const tipo = prof.externo ? 'Externo' : 'Interno';
    return {
      value: prof.id,
      label: `${nome} - ${prof.areaAtuacao} (${tipo})`,
    };
  });

  const idsMeusTccs = new Set(tccs.map((t) => t.id));
  const minhasBancas = bancas
    .filter((b) => idsMeusTccs.has(b.tccId))
    .sort((a, b) => b.id - a.id);

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold mb-1">Solicitar banca</h3>
        <p className="text-muted small mb-0">
          Escolha a data, a modalidade, a sala e os professores avaliadores para a sua defesa
        </p>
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

      {carregando ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status" />
        </div>
      ) : (
        <div className="d-flex flex-column gap-4">
          {tccsAptos.length === 0 ? (
            <Card title="Solicitação indisponível no momento">
              <p className="text-muted mb-3">
                A solicitação de banca só é liberada para TCCs com status{' '}
                <strong>Apto para banca</strong> (após a aprovação do PDF pré-banca pelo
                orientador).
              </p>
              <div className="d-flex flex-wrap gap-2">
                <Button variant="primary" size="sm" onClick={() => navigate('/envio-pdf')}>
                  Ir para Meu TCC / PDF
                </Button>
                <Button
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => navigate('/aluno')}
                >
                  Voltar ao início
                </Button>
              </div>
            </Card>
          ) : (
            <Card title="Nova solicitação de banca">
              <form onSubmit={handleSubmit} noValidate>
                <Select
                  label="TCC apto para banca"
                  name="tccId"
                  value={tccId}
                  onChange={(e) => handleTrocarTcc(e.target.value)}
                  options={opcoesTccsAptos}
                  error={erroTcc}
                />

                {periodoDoTcc && (
                  <div className="small text-muted mb-3">
                    <i className="bi bi-calendar-range me-1" />
                    Janela de agendamento ({periodoDoTcc.descricao}):{' '}
                    <strong>
                      {formatarData(periodoDoTcc.inicioAgendamento)} até{' '}
                      {formatarData(periodoDoTcc.fimAgendamento)}
                    </strong>
                  </div>
                )}

                <h6 className="fw-semibold mb-3">Composição da banca</h6>

                <div className="row">
                  <div className="col-md-6">
                    <Select
                      label="Presidente (geralmente o orientador)"
                      name="presidenteId"
                      value={presidenteId}
                      onChange={(e) => setPresidenteId(e.target.value)}
                      options={opcoesProfessores}
                      error={erroPresidente}
                    />
                  </div>
                  <div className="col-md-6">
                    <Select
                      label="1º Avaliador titular"
                      name="avaliador1Id"
                      value={avaliador1Id}
                      onChange={(e) => setAvaliador1Id(e.target.value)}
                      options={opcoesProfessores}
                      error={erroAvaliador1}
                    />
                  </div>
                </div>

                <div className="row">
                  <div className="col-md-6">
                    <Select
                      label="2º Avaliador titular"
                      name="avaliador2Id"
                      value={avaliador2Id}
                      onChange={(e) => setAvaliador2Id(e.target.value)}
                      options={opcoesProfessores}
                      error={erroAvaliador2}
                    />
                  </div>
                  <div className="col-md-6">
                    <Select
                      label="Suplente (opcional)"
                      name="suplenteId"
                      value={suplenteId}
                      onChange={(e) => setSuplenteId(e.target.value)}
                      options={opcoesProfessores}
                      placeholder="Nenhum"
                      error={erroSuplente}
                    />
                  </div>
                </div>

                {titularesDistintos && (
                  <div className="border rounded p-3 bg-light mb-4">
                    <div className="fw-semibold small mb-2">
                      <i className="bi bi-clock me-1" />
                      Horários livres em comum dos professores titulares
                    </div>

                    {!todosTitularesTemCadastro ? (
                      <div className="small text-muted">
                        Nem todos os professores selecionados cadastraram disponibilidade ainda.
                        Você pode informar data e horário manualmente abaixo.
                      </div>
                    ) : horariosEmComum.length === 0 ? (
                      <div className="small text-danger">
                        Não há horários livres em comum cadastrados para estes 3 professores
                        com duração de {duracaoAtual} minutos.
                      </div>
                    ) : (
                      <div className="d-flex flex-wrap gap-2">
                        {horariosEmComum.map((slot, idx) => (
                          <Button
                            key={idx}
                            variant="outline-primary"
                            size="sm"
                            onClick={() => {
                              setData(slot.data);
                              setHora(slot.horaInicio);
                              setErroConflito('');
                            }}
                          >
                            {formatarData(slot.data)} ({slot.horaInicio} às {slot.horaFim})
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <hr className="my-4" />
                <h6 className="fw-semibold mb-3">Data, horário e local</h6>

                <div className="row">
                  <div className="col-md-4">
                    <Input
                      label="Data da defesa"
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
                      label="Horário de início"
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

                {!horarioEscolhidoDentroDisponibilidade && (
                  <Alert variant="warning">
                    O horário escolhido está fora dos horários livres em comum cadastrados pelos
                    professores titulares.
                  </Alert>
                )}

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

                {(conflitoAtual || erroConflito) && (
                  <Alert variant="danger">
                    <i className="bi bi-exclamation-triangle-fill me-2" />
                    {erroConflito ||
                      `Conflito de sala: a ${nomeDaSala(
                        Number(salaId)
                      )} já possui uma banca marcada em ${formatarDataHora(
                        conflitoAtual!.dataHoraInicio
                      )} (${conflitoAtual!.duracaoMinutos} min).`}
                  </Alert>
                )}

                <div className="d-flex justify-content-end mt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={salvando || Boolean(conflitoAtual)}
                  >
                    {salvando ? 'Enviando...' : 'Solicitar agendamento'}
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {minhasBancas.length > 0 && (
            <Card title="Minhas solicitações de banca">
              <div className="d-flex flex-column gap-3">
                {minhasBancas.map((banca) => (
                  <div
                    key={banca.id}
                    className="border rounded p-3 d-flex justify-content-between align-items-start flex-wrap gap-2"
                  >
                    <div>
                      <div className="fw-semibold">{tituloDoTcc(banca.tccId)}</div>
                      <div className="small text-muted">
                        {formatarDataHora(banca.dataHoraInicio)} • {banca.duracaoMinutos} min •{' '}
                        {banca.modalidade}
                        {banca.salaId ? ` • ${nomeDaSala(banca.salaId)}` : ''}
                        {banca.linkRemoto ? ` • ${banca.linkRemoto}` : ''}
                      </div>
                    </div>
                    <Badge variant={corPorStatus(banca.status)}>{banca.status}</Badge>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}