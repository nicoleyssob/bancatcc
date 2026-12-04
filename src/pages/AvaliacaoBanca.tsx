import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Usuario } from '../models/Usuario';
import type { Professor } from '../models/Professor';
import type { Aluno } from '../models/Aluno';
import type { Tcc } from '../models/Tcc';
import type { Sala } from '../models/Sala';
import type { Banca, ResultadoBanca, StatusBanca } from '../models/Banca';
import type {
  MembroBanca,
  PapelMembro,
  StatusConvite,
} from '../models/MembroBanca';
import {
  calcularNotaFinal,
  definirResultado,
  type Avaliacao,
  type NovaAvaliacao,
} from '../models/Avaliacao';
import { professorService } from '../services/professorService';
import { usuarioService } from '../services/usuarioService';
import { alunoService } from '../services/alunoService';
import { tccService } from '../services/tccService';
import { salaService } from '../services/salaService';
import { bancaService } from '../services/bancaService';
import { membroBancaService } from '../services/membroBancaService';
import { avaliacaoService } from '../services/avaliacaoService';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import TextArea from '../components/TextArea';
import Badge, { corPorStatus } from '../components/Badge';
import Modal from '../components/Modal';
import Alert from '../components/Alert';

interface AvaliacaoBancaProps {
  usuario: Usuario;
}

const textoStatusBanca: Record<StatusBanca, string> = {
  SOLICITADA: 'Solicitada',
  CONFIRMADA: 'Confirmada',
  REAGENDADA: 'Reagendada',
  REALIZADA: 'Realizada',
  CANCELADA: 'Cancelada',
};

const textoResultado: Record<ResultadoBanca, string> = {
  APROVADO: 'Aprovado',
  APROVADO_COM_RESSALVAS: 'Aprovado com ressalvas',
  REPROVADO: 'Reprovado',
};

const textoPapel: Record<PapelMembro, string> = {
  PRESIDENTE: 'Presidente',
  AVALIADOR: 'Avaliador',
  SUPLENTE: 'Suplente',
};

const textoConvite: Record<StatusConvite, string> = {
  PENDENTE: 'Convite pendente',
  ACEITO: 'Confirmado',
  RECUSADO: 'Recusado',
};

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

export default function AvaliacaoBanca({ usuario }: AvaliacaoBancaProps) {
  const navigate = useNavigate();

  const [professorAtual, setProfessorAtual] = useState<Professor | null>(null);
  const [bancas, setBancas] = useState<Banca[]>([]);
  const [membros, setMembros] = useState<MembroBanca[]>([]);
  const [avaliacoes, setAvaliacoes] = useState<Avaliacao[]>([]);
  const [tccs, setTccs] = useState<Tcc[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);

  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [erro, setErro] = useState<string>('');
  const [sucesso, setSucesso] = useState<string>('');

  const [bancaSelecionada, setBancaSelecionada] = useState<Banca | null>(null);
  const [membroSelecionado, setMembroSelecionado] = useState<MembroBanca | null>(null);
  const [avaliacaoEditandoId, setAvaliacaoEditandoId] = useState<number | null>(null);

  const [nota, setNota] = useState<string>('');
  const [parecer, setParecer] = useState<string>('');
  const [exigeCorrecoes, setExigeCorrecoes] = useState<boolean>(false);

  const [erroNota, setErroNota] = useState<string>('');
  const [erroParecer, setErroParecer] = useState<string>('');

  async function carregarDados() {
    try {
      setCarregando(true);
      setErro('');

      const [
        listaProfs,
        listaUsuarios,
        listaAlunos,
        listaTccs,
        listaSalas,
        listaBancas,
        listaMembros,
        listaAvaliacoes,
      ] = await Promise.all([
        professorService.listar(),
        usuarioService.listar(),
        alunoService.listar(),
        tccService.listar(),
        salaService.listar(),
        bancaService.listar(),
        membroBancaService.listar(),
        avaliacaoService.listar(),
      ]);

      setProfessores(listaProfs);
      setUsuarios(listaUsuarios);
      setAlunos(listaAlunos);
      setTccs(listaTccs);
      setSalas(listaSalas);
      setMembros(listaMembros);
      setAvaliacoes(listaAvaliacoes);

      const prof = listaProfs.find((p) => p.usuarioId === usuario.id) ?? null;
      setProfessorAtual(prof);

      const ordenadas = [...listaBancas].sort((a, b) =>
        a.dataHoraInicio.localeCompare(b.dataHoraInicio)
      );

      if (prof) {
        const idsBancasDoProf = new Set(
          listaMembros
            .filter((m) => m.professorId === prof.id)
            .map((m) => m.bancaId)
        );
        setBancas(ordenadas.filter((b) => idsBancasDoProf.has(b.id)));
      } else {
        setBancas(ordenadas);
      }
    } catch {
      setErro('Não foi possível carregar as bancas e avaliações.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, [usuario.id]);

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

  function nomeDaSala(salaId?: number | null): string {
    if (!salaId) return 'Não definida';
    const sala = salas.find((s) => s.id === salaId);
    return sala ? `${sala.nome} (${sala.bloco})` : '-';
  }

  async function handleResponderConvite(membro: MembroBanca, statusConvite: StatusConvite) {
    try {
      setSalvando(true);
      setErro('');
      setSucesso('');
      await membroBancaService.atualizar(membro.id, { statusConvite });
      setSucesso(
        statusConvite === 'ACEITO'
          ? 'Convite aceito com sucesso.'
          : 'Convite recusado.'
      );
      await carregarDados();
    } catch {
      setErro('Erro ao atualizar o status do convite.');
    } finally {
      setSalvando(false);
    }
  }

  function abrirModalAvaliacao(
    banca: Banca,
    membro: MembroBanca,
    avaliacaoExistente?: Avaliacao
  ) {
    setBancaSelecionada(banca);
    setMembroSelecionado(membro);
    setAvaliacaoEditandoId(avaliacaoExistente ? avaliacaoExistente.id : null);
    setNota(avaliacaoExistente ? String(avaliacaoExistente.nota) : '');
    setParecer(avaliacaoExistente ? avaliacaoExistente.parecer : '');
    setExigeCorrecoes(avaliacaoExistente ? avaliacaoExistente.exigeCorrecoes : false);
    setErroNota('');
    setErroParecer('');
  }

  function fecharModalAvaliacao() {
    setBancaSelecionada(null);
    setMembroSelecionado(null);
    setAvaliacaoEditandoId(null);
  }

  async function handleSalvarAvaliacao(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!bancaSelecionada || !membroSelecionado) return;

    setErroNota('');
    setErroParecer('');

    let valido = true;
    const notaNumero = Number(nota.replace(',', '.'));

    if (!nota.trim() || Number.isNaN(notaNumero) || notaNumero < 0 || notaNumero > 10) {
      setErroNota('Informe uma nota válida entre 0 e 10.');
      valido = false;
    }

    if (!parecer.trim()) {
      setErroParecer('Escreva o parecer sobre a apresentação e o trabalho.');
      valido = false;
    }

    if (!valido) return;

    try {
      setSalvando(true);
      setErro('');
      setSucesso('');

      const agora = new Date().toISOString().slice(0, 19);

      if (avaliacaoEditandoId !== null) {
        await avaliacaoService.atualizar(avaliacaoEditandoId, {
          nota: Number(notaNumero.toFixed(2)),
          parecer: parecer.trim(),
          exigeCorrecoes,
          avaliadoEm: agora,
        });
      } else {
        const novaAvaliacao: NovaAvaliacao = {
          bancaId: bancaSelecionada.id,
          membroBancaId: membroSelecionado.id,
          nota: Number(notaNumero.toFixed(2)),
          parecer: parecer.trim(),
          exigeCorrecoes,
          avaliadoEm: agora,
        };
        await avaliacaoService.criar(novaAvaliacao);
      }

      const avaliacoesDaBanca = await avaliacaoService.listarPorBanca(bancaSelecionada.id);
      const membrosTitulares = membros.filter(
        (m) => m.bancaId === bancaSelecionada.id && m.papel !== 'SUPLENTE'
      );
      const idsTitulares = new Set(membrosTitulares.map((m) => m.id));
      const avaliacoesTitulares = avaliacoesDaBanca.filter((av) =>
        idsTitulares.has(av.membroBancaId)
      );

      if (
        membrosTitulares.length > 0 &&
        avaliacoesTitulares.length >= membrosTitulares.length
      ) {
        const notaFinal = calcularNotaFinal(avaliacoesTitulares);
        const resultado = definirResultado(notaFinal, avaliacoesTitulares);

        const dadosBanca: Partial<Banca> = {
          notaFinal,
          resultado,
          status: 'REALIZADA',
        };

        if (resultado === 'APROVADO_COM_RESSALVAS') {
          const prazo = new Date();
          prazo.setDate(prazo.getDate() + 15);
          dadosBanca.prazoCorrecoes = prazo.toISOString().slice(0, 10);
        }

        await bancaService.atualizar(bancaSelecionada.id, dadosBanca);
        await tccService.atualizar(bancaSelecionada.tccId, { status: resultado });

        setSucesso(
          `Avaliação registrada! Todos os titulares avaliaram - Nota final: ${notaFinal.toFixed(
            2
          )} (${textoResultado[resultado]}).`
        );
      } else {
        const faltam = membrosTitulares.length - avaliacoesTitulares.length;
        setSucesso(
          faltam > 0
            ? `Avaliação registrada com sucesso! Faltam ${faltam} titular(es) para o cálculo automático do resultado.`
            : 'Avaliação registrada com sucesso!'
        );
      }

      fecharModalAvaliacao();
      await carregarDados();
    } catch {
      setErro('Erro ao registrar a avaliação.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold mb-1">Minhas bancas e avaliações</h3>
        <p className="text-muted small mb-0">
          Acompanhe as bancas em que você participa, responda convites e lance suas notas e
          pareceres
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
      ) : bancas.length === 0 ? (
        <Card title="Nenhuma banca vinculada">
          <p className="text-muted mb-0">
            Você ainda não foi designado como membro de nenhuma banca.
          </p>
        </Card>
      ) : (
        <div className="d-flex flex-column gap-4">
          {bancas.map((banca) => {
            const tcc = buscarTcc(banca.tccId);
            const membrosDaBanca = membros.filter((m) => m.bancaId === banca.id);
            const membrosTitulares = membrosDaBanca.filter((m) => m.papel !== 'SUPLENTE');
            const avaliacoesDaBanca = avaliacoes.filter((av) => av.bancaId === banca.id);

            const idsTitulares = new Set(membrosTitulares.map((m) => m.id));
            const avaliacoesTitulares = avaliacoesDaBanca.filter((av) =>
              idsTitulares.has(av.membroBancaId)
            );

            const meuVinculo = professorAtual
              ? membrosDaBanca.find((m) => m.professorId === professorAtual.id)
              : undefined;

            const minhaAvaliacao = meuVinculo
              ? avaliacoesDaBanca.find((av) => av.membroBancaId === meuVinculo.id)
              : undefined;

            const podeAvaliar =
              meuVinculo !== undefined &&
              meuVinculo.papel !== 'SUPLENTE' &&
              meuVinculo.statusConvite !== 'RECUSADO' &&
              (banca.status === 'CONFIRMADA' || banca.status === 'REALIZADA');

            return (
              <Card
                key={banca.id}
                title={tcc ? tcc.titulo : `TCC #${banca.tccId}`}
                subtitle={`Aluno(a): ${nomeDoAlunoPorTcc(banca.tccId)} • ${formatarDataHora(
                  banca.dataHoraInicio
                )} (${banca.duracaoMinutos} min)`}
                headerAction={
                  <Badge variant={corPorStatus(banca.status)}>
                    {textoStatusBanca[banca.status]}
                  </Badge>
                }
              >
                <div className="row g-3 mb-3 small">
                  <div className="col-md-4">
                    <div className="text-muted">Modalidade / Local</div>
                    <div className="fw-medium">
                      {banca.modalidade === 'REMOTA'
                        ? 'Remota'
                        : `${banca.modalidade} - ${nomeDaSala(banca.salaId)}`}
                    </div>
                    {banca.linkRemoto && (
                      <a href={banca.linkRemoto} target="_blank" rel="noreferrer">
                        Abrir link da sala virtual
                      </a>
                    )}
                  </div>

                  {meuVinculo && (
                    <div className="col-md-4">
                      <div className="text-muted">Seu papel na banca</div>
                      <div className="d-flex align-items-center gap-2 mt-1 flex-wrap">
                        <Badge variant={corPorStatus(meuVinculo.papel)}>
                          {textoPapel[meuVinculo.papel]}
                        </Badge>
                        <Badge variant={corPorStatus(meuVinculo.statusConvite)}>
                          {textoConvite[meuVinculo.statusConvite]}
                        </Badge>
                      </div>
                    </div>
                  )}

                  <div className="col-md-4">
                    <div className="text-muted">Progresso das avaliações (titulares)</div>
                    <div className="fw-medium mt-1">
                      {avaliacoesTitulares.length} de {membrosTitulares.length} enviadas
                    </div>
                  </div>
                </div>

                {banca.notaFinal !== undefined && banca.resultado && (
                  <div className="border rounded p-3 bg-light mb-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <div>
                      <div className="small text-muted">Resultado final calculado</div>
                      <div className="fs-5 fw-bold">
                        Nota final: {banca.notaFinal.toFixed(2)}
                      </div>
                      {banca.prazoCorrecoes && (
                        <div className="small text-muted">
                          Prazo para entrega das correções:{' '}
                          <strong>{formatarData(banca.prazoCorrecoes)}</strong>
                        </div>
                      )}
                    </div>
                    <Badge variant={corPorStatus(banca.resultado)}>
                      {textoResultado[banca.resultado]}
                    </Badge>
                  </div>
                )}

                <div className="mb-3">
                  <div className="small fw-semibold text-muted mb-2">
                    Membros e avaliações registradas
                  </div>
                  <div className="list-group">
                    {membrosDaBanca.map((m) => {
                      const av = avaliacoesDaBanca.find((a) => a.membroBancaId === m.id);
                      return (
                        <div
                          key={m.id}
                          className="list-group-item d-flex justify-content-between align-items-start flex-wrap gap-2"
                        >
                          <div>
                            <div className="fw-medium">
                              {nomeDoProfessor(m.professorId)}{' '}
                              <span className="small text-muted fw-normal">
                                ({textoPapel[m.papel]})
                              </span>
                            </div>
                            {av ? (
                              <div className="small text-muted mt-1">
                                <strong>Parecer:</strong> {av.parecer}
                                {av.exigeCorrecoes && (
                                  <span className="ms-2 badge text-bg-warning">
                                    Exige correções
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="small text-muted">
                                {m.papel === 'SUPLENTE'
                                  ? 'Membro suplente (não entra na média final)'
                                  : 'Avaliação pendente'}
                              </div>
                            )}
                          </div>

                          <div>
                            {av ? (
                              <span className="badge text-bg-primary fs-6">
                                Nota {av.nota.toFixed(1)}
                              </span>
                            ) : (
                              <Badge variant={corPorStatus(m.statusConvite)}>
                                {textoConvite[m.statusConvite]}
                              </Badge>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="d-flex flex-wrap gap-2">
                  {meuVinculo &&
                    meuVinculo.statusConvite === 'PENDENTE' &&
                    banca.status !== 'CANCELADA' &&
                    banca.status !== 'REALIZADA' && (
                      <>
                        <Button
                          variant="success"
                          size="sm"
                          disabled={salvando}
                          onClick={() => handleResponderConvite(meuVinculo, 'ACEITO')}
                        >
                          Aceitar convite
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          disabled={salvando}
                          onClick={() => handleResponderConvite(meuVinculo, 'RECUSADO')}
                        >
                          Recusar convite
                        </Button>
                      </>
                    )}

                  {podeAvaliar && meuVinculo && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        abrirModalAvaliacao(banca, meuVinculo, minhaAvaliacao)
                      }
                    >
                      <i className="bi bi-clipboard-check me-1" />
                      {minhaAvaliacao ? 'Editar minha avaliação' : 'Lançar avaliação'}
                    </Button>
                  )}

                  {banca.status === 'REALIZADA' && (
                    <Button
                      variant="outline-primary"
                      size="sm"
                      onClick={() => navigate(`/ata/${banca.id}`)}
                    >
                      <i className="bi bi-file-earmark-text me-1" />
                      Ver ata
                    </Button>
                  )}

                  {meuVinculo &&
                    meuVinculo.papel !== 'SUPLENTE' &&
                    banca.status === 'SOLICITADA' && (
                      <span className="small text-muted align-self-center">
                        A avaliação será liberada após a confirmação da banca pela
                        coordenação.
                      </span>
                    )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        show={bancaSelecionada !== null && membroSelecionado !== null}
        title={
          avaliacaoEditandoId !== null ? 'Editar avaliação' : 'Registrar avaliação da banca'
        }
        onClose={fecharModalAvaliacao}
      >
        {bancaSelecionada && (
          <form onSubmit={handleSalvarAvaliacao} noValidate>
            <div className="mb-3 small text-muted">
              <strong>TCC:</strong>{' '}
              {buscarTcc(bancaSelecionada.tccId)?.titulo ?? `TCC #${bancaSelecionada.tccId}`}
            </div>

            <Input
              label="Nota (0 a 10)"
              name="nota"
              type="number"
              min={0}
              max={10}
              step="0.1"
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              placeholder="Ex: 8.5"
              error={erroNota}
            />

            <TextArea
              label="Parecer"
              name="parecer"
              rows={4}
              value={parecer}
              onChange={(e) => setParecer(e.target.value)}
              placeholder="Descreva sua avaliação sobre o trabalho escrito e a apresentação..."
              error={erroParecer}
            />

            <div className="form-check mb-4">
              <input
                id="exigeCorrecoes"
                type="checkbox"
                className="form-check-input"
                checked={exigeCorrecoes}
                onChange={(e) => setExigeCorrecoes(e.target.checked)}
              />
              <label htmlFor="exigeCorrecoes" className="form-check-label">
                Exige correções antes da entrega da versão final
              </label>
            </div>

            <div className="d-flex justify-content-end gap-2">
              <Button variant="outline-secondary" onClick={fecharModalAvaliacao}>
                Cancelar
              </Button>
              <Button type="submit" variant="primary" disabled={salvando}>
                {salvando ? 'Salvando...' : 'Salvar avaliação'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}