import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { Usuario } from '../models/Usuario';
import type { Professor } from '../models/Professor';
import type { Aluno } from '../models/Aluno';
import type { Tcc } from '../models/Tcc';
import type { Sala } from '../models/Sala';
import type { Banca, ModalidadeBanca, ResultadoBanca } from '../models/Banca';
import type { MembroBanca, PapelMembro } from '../models/MembroBanca';
import type { Avaliacao } from '../models/Avaliacao';
import type { Ata, NovaAta } from '../models/Ata';
import { bancaService } from '../services/bancaService';
import { tccService } from '../services/tccService';
import { alunoService } from '../services/alunoService';
import { membroBancaService } from '../services/membroBancaService';
import { avaliacaoService } from '../services/avaliacaoService';
import { professorService } from '../services/professorService';
import { usuarioService } from '../services/usuarioService';
import { salaService } from '../services/salaService';
import { ataService } from '../services/ataService';
import Card from '../components/Card';
import Button from '../components/Button';
import TextArea from '../components/TextArea';
import Badge, { corPorStatus } from '../components/Badge';
import Alert from '../components/Alert';

interface AtaBancaProps {
  usuario: Usuario;
}

const textoResultado: Record<ResultadoBanca, string> = {
  APROVADO: 'APROVADO',
  APROVADO_COM_RESSALVAS: 'APROVADO COM RESSALVAS',
  REPROVADO: 'REPROVADO',
};

const textoModalidade: Record<ModalidadeBanca, string> = {
  PRESENCIAL: 'Presencial',
  REMOTA: 'Remota',
  HIBRIDA: 'Híbrida',
};

const textoPapel: Record<PapelMembro, string> = {
  PRESIDENTE: 'Presidente',
  AVALIADOR: 'Avaliador Titular',
  SUPLENTE: 'Suplente',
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

export default function AtaBanca({ usuario }: AtaBancaProps) {
  const { bancaId } = useParams<{ bancaId: string }>();
  const navigate = useNavigate();

  const [banca, setBanca] = useState<Banca | null>(null);
  const [tcc, setTcc] = useState<Tcc | null>(null);
  const [aluno, setAluno] = useState<Aluno | null>(null);
  const [membros, setMembros] = useState<MembroBanca[]>([]);
  const [avaliacoes, setAvaliacoes] = useState<Avaliacao[]>([]);
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);
  const [ataSalva, setAtaSalva] = useState<Ata | null>(null);

  const [observacoes, setObservacoes] = useState<string>('');
  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [erro, setErro] = useState<string>('');
  const [sucesso, setSucesso] = useState<string>('');

  const podeEditarAta = usuario.perfil !== 'ALUNO';

  async function carregarDados() {
    const id = Number(bancaId);
    if (!bancaId || Number.isNaN(id)) {
      setErro('Banca inválida.');
      setCarregando(false);
      return;
    }

    try {
      setCarregando(true);
      setErro('');

      const [
        bancaEncontrada,
        listaMembros,
        listaAvaliacoes,
        listaProfessores,
        listaUsuarios,
        listaSalas,
        atasEncontradas,
      ] = await Promise.all([
        bancaService.buscarPorId(id),
        membroBancaService.listarPorBanca(id),
        avaliacaoService.listarPorBanca(id),
        professorService.listar(),
        usuarioService.listar(),
        salaService.listar(),
        ataService.listarPorBanca(id),
      ]);

      setBanca(bancaEncontrada);
      setMembros(listaMembros);
      setAvaliacoes(listaAvaliacoes);
      setProfessores(listaProfessores);
      setUsuarios(listaUsuarios);
      setSalas(listaSalas);

      if (atasEncontradas.length > 0) {
        setAtaSalva(atasEncontradas[0]);
        setObservacoes(atasEncontradas[0].observacoes ?? '');
      } else {
        setAtaSalva(null);
      }

      const tccEncontrado = await tccService.buscarPorId(bancaEncontrada.tccId);
      setTcc(tccEncontrado);

      const alunoEncontrado = await alunoService.buscarPorId(tccEncontrado.alunoId);
      setAluno(alunoEncontrado);
    } catch {
      setErro('Não foi possível carregar os dados da ata.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, [bancaId]);

  function nomeDoUsuario(usuarioId?: number): string {
    if (!usuarioId) return '-';
    const user = usuarios.find((u) => u.id === usuarioId);
    return user ? user.nome : '-';
  }

  function dadosDoProfessor(profId: number): { nome: string; instituicao: string } {
    const prof = professores.find((p) => p.id === profId);
    if (!prof) return { nome: '-', instituicao: '-' };
    return {
      nome: nomeDoUsuario(prof.usuarioId),
      instituicao: prof.instituicaoOrigem,
    };
  }

  function localDaBanca(): string {
    if (!banca) return '-';
    if (banca.modalidade === 'REMOTA') {
      return `Sala virtual${banca.linkRemoto ? ` (${banca.linkRemoto})` : ''}`;
    }
    const sala = banca.salaId ? salas.find((s) => s.id === banca.salaId) : undefined;
    const textoSala = sala ? `${sala.nome} - ${sala.bloco}` : 'Sala não informada';
    if (banca.modalidade === 'HIBRIDA' && banca.linkRemoto) {
      return `${textoSala} e sala virtual (${banca.linkRemoto})`;
    }
    return textoSala;
  }

  async function handleSalvarAta() {
    if (!banca || banca.notaFinal === undefined || !banca.resultado) return;

    try {
      setSalvando(true);
      setErro('');
      setSucesso('');

      const agora = new Date().toISOString().slice(0, 19);

      if (ataSalva) {
        const atualizada = await ataService.atualizar(ataSalva.id, {
          observacoes: observacoes.trim(),
        });
        setAtaSalva(atualizada);
        setSucesso('Registro da ata atualizado com sucesso.');
      } else {
        const ano = new Date().getFullYear();
        const numeroProtocolo = `ATA-${ano}-${String(banca.id).padStart(3, '0')}`;

        const novaAta: NovaAta = {
          bancaId: banca.id,
          numeroProtocolo,
          geradaEm: agora,
          geradaPor: usuario.id,
          notaFinal: banca.notaFinal,
          resultado: banca.resultado,
          ...(observacoes.trim() ? { observacoes: observacoes.trim() } : {}),
        };

        const criada = await ataService.criar(novaAta);
        setAtaSalva(criada);
        setSucesso(`Ata registrada com protocolo ${criada.numeroProtocolo}.`);
      }
    } catch {
      setErro('Erro ao salvar o registro da ata.');
    } finally {
      setSalvando(false);
    }
  }

  function handleImprimir() {
    window.print();
  }

  const protocoloExibido =
    ataSalva?.numeroProtocolo ??
    (banca ? `ATA-${new Date().getFullYear()}-${String(banca.id).padStart(3, '0')}` : '-');

  const membrosTitulares = membros.filter((m) => m.papel !== 'SUPLENTE');

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4 d-print-none">
        <div>
          <h3 className="fw-bold mb-1">Ata de Defesa de TCC</h3>
          <p className="text-muted small mb-0">
            Visualize, registre e imprima a ata oficial da banca examinadora
          </p>
        </div>

        <div className="d-flex gap-2 flex-wrap">
          <Button variant="outline-secondary" onClick={() => navigate(-1)}>
            <i className="bi bi-arrow-left me-1" />
            Voltar
          </Button>

          {banca && banca.status === 'REALIZADA' && podeEditarAta && (
            <Button
              variant="outline-primary"
              disabled={salvando}
              onClick={handleSalvarAta}
            >
              <i className="bi bi-save me-1" />
              {salvando
                ? 'Salvando...'
                : ataSalva
                  ? 'Atualizar registro'
                  : 'Registrar ata'}
            </Button>
          )}

          {banca && banca.status === 'REALIZADA' && (
            <Button variant="primary" onClick={handleImprimir}>
              <i className="bi bi-printer me-1" />
              Imprimir / Salvar PDF
            </Button>
          )}
        </div>
      </div>

      {erro && (
        <div className="d-print-none">
          <Alert variant="danger" onClose={() => setErro('')}>
            {erro}
          </Alert>
        </div>
      )}

      {sucesso && (
        <div className="d-print-none">
          <Alert variant="success" onClose={() => setSucesso('')}>
            {sucesso}
          </Alert>
        </div>
      )}

      {carregando ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status" />
        </div>
      ) : !banca || !tcc ? (
        <Alert variant="warning">Dados da banca não encontrados.</Alert>
      ) : banca.status !== 'REALIZADA' ||
        banca.notaFinal === undefined ||
        !banca.resultado ? (
        <Card title="Ata ainda indisponível">
          <p className="text-muted mb-0">
            A ata só pode ser gerada após a realização da banca e o lançamento das notas de
            todos os membros titulares.
          </p>
        </Card>
      ) : (
        <div className="d-flex flex-column gap-4">
          {podeEditarAta && (
            <div className="d-print-none">
              <Card title="Observações adicionais da ata (opcional)">
                <TextArea
                  label="Texto complementar que aparecerá impresso na ata"
                  name="observacoes"
                  rows={2}
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  placeholder="Ex: A banca parabenizou o trabalho e solicitou ajustes menores na formatação."
                />
                <div className="small text-muted">
                  {ataSalva
                    ? `Ata já registrada em ${formatarDataHora(ataSalva.geradaEm)} (${ataSalva.numeroProtocolo}).`
                    : 'Clique em "Registrar ata" acima para salvar este documento no banco de dados.'}
                </div>
              </Card>
            </div>
          )}

          <div className="card shadow-sm border ata-documento">
            <div className="card-body p-4 p-md-5">
              <div className="text-center border-bottom pb-3 mb-4">
                <div className="small text-uppercase text-muted">
                  Sistema de Gestão de Bancas Acadêmicas - BancaTCC
                </div>
                <h4 className="fw-bold mt-1 mb-1">
                  ATA DE DEFESA DE TRABALHO DE CONCLUSÃO DE CURSO
                </h4>
                <div className="small text-muted">
                  Protocolo: <strong>{protocoloExibido}</strong>
                </div>
              </div>

              <p className="mb-4" style={{ textAlign: 'justify' }}>
                Em <strong>{formatarDataHora(banca.dataHoraInicio)}</strong>, em sessão{' '}
                <strong>{textoModalidade[banca.modalidade].toLowerCase()}</strong> realizada em{' '}
                <strong>{localDaBanca()}</strong>, reuniu-se a banca examinadora para avaliar a
                defesa do Trabalho de Conclusão de Curso intitulado{' '}
                <strong>"{tcc.titulo}"</strong>, de autoria do(a) discente{' '}
                <strong>{nomeDoUsuario(aluno?.usuarioId)}</strong>
                {aluno ? ` (matrícula ${aluno.matricula})` : ''}, sob orientação do(a) Prof.(a){' '}
                <strong>{dadosDoProfessor(tcc.orientadorId).nome}</strong>.
              </p>

              <h6 className="fw-bold text-uppercase small text-muted mb-2">
                1. Composição da Banca e Avaliações
              </h6>

              <div className="table-responsive mb-4">
                <table className="table table-bordered align-middle small mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Professor(a)</th>
                      <th>Papel</th>
                      <th>Instituição</th>
                      <th className="text-center">Nota</th>
                      <th>Parecer</th>
                    </tr>
                  </thead>
                  <tbody>
                    {membros.map((m) => {
                      const infoProf = dadosDoProfessor(m.professorId);
                      const av = avaliacoes.find((a) => a.membroBancaId === m.id);
                      return (
                        <tr key={m.id}>
                          <td className="fw-medium">{infoProf.nome}</td>
                          <td>{textoPapel[m.papel]}</td>
                          <td>{infoProf.instituicao}</td>
                          <td className="text-center fw-semibold">
                            {av ? av.nota.toFixed(1) : '-'}
                          </td>
                          <td>
                            {av ? (
                              <>
                                {av.parecer}
                                {av.exigeCorrecoes && (
                                  <span className="ms-1 text-muted">
                                    (Exige correções)
                                  </span>
                                )}
                              </>
                            ) : m.papel === 'SUPLENTE' ? (
                              'Membro suplente'
                            ) : (
                              '-'
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <h6 className="fw-bold text-uppercase small text-muted mb-2">
                2. Resultado Final
              </h6>

              <div className="border rounded p-3 mb-4 bg-light">
                <div className="row align-items-center g-2">
                  <div className="col-md-6">
                    <div className="small text-muted">
                      Média final dos membros titulares ({membrosTitulares.length})
                    </div>
                    <div className="fs-4 fw-bold">{banca.notaFinal.toFixed(2)}</div>
                  </div>
                  <div className="col-md-6 text-md-end">
                    <div className="small text-muted mb-1">Deliberação da banca</div>
                    <Badge variant={corPorStatus(banca.resultado)}>
                      {textoResultado[banca.resultado]}
                    </Badge>
                  </div>
                </div>

                {banca.prazoCorrecoes && (
                  <div className="small mt-2 pt-2 border-top">
                    <strong>Prazo para entrega da versão corrigida:</strong>{' '}
                    {formatarData(banca.prazoCorrecoes)}
                  </div>
                )}
              </div>

              {observacoes.trim() && (
                <div className="mb-4">
                  <h6 className="fw-bold text-uppercase small text-muted mb-2">
                    3. Observações
                  </h6>
                  <p className="mb-0 small">{observacoes.trim()}</p>
                </div>
              )}

              <p className="small text-muted mb-5">
                Nada mais havendo a tratar, lavrou-se a presente ata que vai assinada pelos
                membros da banca examinadora e pelo(a) discente.
              </p>

              <div className="row g-4 mt-2">
                {membrosTitulares.map((m) => {
                  const infoProf = dadosDoProfessor(m.professorId);
                  return (
                    <div key={m.id} className="col-md-6 text-center pt-4">
                      <div className="border-top border-dark pt-2 mx-3">
                        <div className="fw-semibold small">{infoProf.nome}</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {textoPapel[m.papel]} - {infoProf.instituicao}
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div className="col-md-6 text-center pt-4">
                  <div className="border-top border-dark pt-2 mx-3">
                    <div className="fw-semibold small">
                      {nomeDoUsuario(aluno?.usuarioId)}
                    </div>
                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                      Discente{aluno ? ` - Matrícula ${aluno.matricula}` : ''}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}