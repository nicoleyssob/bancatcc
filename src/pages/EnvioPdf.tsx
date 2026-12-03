import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { Usuario } from '../models/Usuario';
import type { Aluno } from '../models/Aluno';
import type { StatusTcc, Tcc } from '../models/Tcc';
import type {
  ArquivoTcc,
  NovoArquivoTcc,
  StatusArquivo,
  TipoArquivo,
} from '../models/ArquivoTcc';
import { alunoService } from '../services/alunoService';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';
import { arquivoService } from '../services/arquivoService';
import { usuarioService } from '../services/usuarioService';
import Card from '../components/Card';
import Table, { type TableColumn } from '../components/Table';
import Button from '../components/Button';
import Select, { type SelectOption } from '../components/Select';
import TextArea from '../components/TextArea';
import FileInput from '../components/FileInput';
import Badge, { corPorStatus } from '../components/Badge';
import Modal from '../components/Modal';
import Alert from '../components/Alert';

interface EnvioPdfProps {
  usuario: Usuario;
}

const LIMITE_20_MB = 20 * 1024 * 1024;

const opcoesTipoArquivo: SelectOption[] = [
  { value: 'PRE_BANCA', label: 'Pré-banca' },
  { value: 'VERSAO_CORRIGIDA', label: 'Versão corrigida' },
  { value: 'VERSAO_FINAL', label: 'Versão final' },
];

const textoTipoArquivo: Record<TipoArquivo, string> = {
  PRE_BANCA: 'Pré-banca',
  VERSAO_CORRIGIDA: 'Versão corrigida',
  VERSAO_FINAL: 'Versão final',
};

const textoStatusArquivo: Record<StatusArquivo, string> = {
  PENDENTE: 'Pendente',
  APROVADO_ORIENTADOR: 'Aprovado pelo orientador',
  REJEITADO: 'Rejeitado',
  PUBLICADO: 'Publicado',
};

const textoStatusTcc: Record<StatusTcc, string> = {
  EM_ANDAMENTO: 'Em andamento',
  APTO_BANCA: 'Apto para banca',
  AGENDADO: 'Banca agendada',
  APROVADO: 'Aprovado',
  APROVADO_COM_RESSALVAS: 'Aprovado com ressalvas',
  REPROVADO: 'Reprovado',
  CONCLUIDO: 'Concluído',
};

function validarArquivoPdf(file: File): string {
  const ehPdf =
    file.type === 'application/pdf' ||
    (file.type === '' && file.name.toLowerCase().endsWith('.pdf'));

  if (!ehPdf) {
    return 'Apenas arquivos no formato PDF são permitidos.';
  }

  if (file.size > LIMITE_20_MB) {
    return 'O arquivo ultrapassa o limite máximo de 20 MB.';
  }

  return '';
}

function formatarTamanho(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatarDataHora(iso: string): string {
  if (!iso) return '-';
  const [data, hora] = iso.split('T');
  const partes = data.split('-');
  if (partes.length !== 3) return iso;
  const horaCurta = hora ? hora.slice(0, 5) : '';
  return `${partes[2]}/${partes[1]}/${partes[0]}${horaCurta ? ` ${horaCurta}` : ''}`;
}

export default function EnvioPdf({ usuario }: EnvioPdfProps) {
  const ehAluno = usuario.perfil === 'ALUNO';
  const ehProfessor = usuario.perfil === 'PROFESSOR';

  const [tccs, setTccs] = useState<Tcc[]>([]);
  const [arquivos, setArquivos] = useState<ArquivoTcc[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [filtroTccId, setFiltroTccId] = useState<string>('');

  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [erro, setErro] = useState<string>('');
  const [sucesso, setSucesso] = useState<string>('');

  // Campos do formulário de envio (Aluno)
  const [tccSelecionadoId, setTccSelecionadoId] = useState<string>('');
  const [tipoArquivo, setTipoArquivo] = useState<string>('PRE_BANCA');
  const [arquivoSelecionado, setArquivoSelecionado] = useState<File | null>(null);
  const [observacaoEnvio, setObservacaoEnvio] = useState<string>('');
  const [chaveInput, setChaveInput] = useState<number>(0);

  const [erroTcc, setErroTcc] = useState<string>('');
  const [erroArquivo, setErroArquivo] = useState<string>('');

  // Modal de revisão (Orientador)
  const [arquivoEmRevisao, setArquivoEmRevisao] = useState<ArquivoTcc | null>(null);
  const [acaoRevisao, setAcaoRevisao] = useState<'APROVAR' | 'REJEITAR'>('APROVAR');
  const [observacaoRevisao, setObservacaoRevisao] = useState<string>('');
  const [erroObservacaoRevisao, setErroObservacaoRevisao] = useState<string>('');

  async function carregarDados() {
    try {
      setCarregando(true);
      setErro('');

      const [listaArquivos, listaAlunos, listaUsuarios] = await Promise.all([
        arquivoService.listar(),
        alunoService.listar(),
        usuarioService.listar(),
      ]);

      setAlunos(listaAlunos);
      setUsuarios(listaUsuarios);

      let tccsVisiveis: Tcc[] = [];

      if (ehAluno) {
        const alunosEncontrados = await alunoService.buscarPorUsuarioId(usuario.id);
        if (alunosEncontrados.length > 0) {
          tccsVisiveis = await tccService.listarPorAluno(alunosEncontrados[0].id);
        }
      } else if (ehProfessor) {
        const profsEncontrados = await professorService.buscarPorUsuarioId(usuario.id);
        if (profsEncontrados.length > 0) {
          tccsVisiveis = await tccService.listarPorOrientador(profsEncontrados[0].id);
        }
      } else {
        tccsVisiveis = await tccService.listar();
      }

      setTccs(tccsVisiveis);

      if (ehAluno && tccsVisiveis.length > 0 && !tccSelecionadoId) {
        setTccSelecionadoId(String(tccsVisiveis[0].id));
      }

      const idsTccsVisiveis = new Set(tccsVisiveis.map((t) => t.id));
      const arquivosFiltrados = listaArquivos
        .filter((a) => idsTccsVisiveis.has(a.tccId))
        .sort((a, b) => b.id - a.id);

      setArquivos(arquivosFiltrados);
    } catch {
      setErro('Não foi possível carregar os arquivos e TCCs.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, [usuario.id, usuario.perfil]);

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

  function handleSelecionarArquivo(e: ChangeEvent<HTMLInputElement>) {
    setErroArquivo('');
    const file = e.target.files?.[0] ?? null;

    if (!file) {
      setArquivoSelecionado(null);
      return;
    }

    const msgErro = validarArquivoPdf(file);
    if (msgErro) {
      setErroArquivo(msgErro);
      setArquivoSelecionado(null);
      return;
    }

    setArquivoSelecionado(file);
  }

  async function handleEnviarPdf(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErroTcc('');
    setErroArquivo('');

    let valido = true;

    if (!tccSelecionadoId) {
      setErroTcc('Selecione o TCC.');
      valido = false;
    }

    if (!arquivoSelecionado) {
      setErroArquivo('Selecione um arquivo PDF válido (máximo 20 MB).');
      valido = false;
    } else {
      const msgErro = validarArquivoPdf(arquivoSelecionado);
      if (msgErro) {
        setErroArquivo(msgErro);
        valido = false;
      }
    }

    if (!valido || !arquivoSelecionado) return;

    const idTcc = Number(tccSelecionadoId);
    const versoesDoTcc = arquivos.filter((a) => a.tccId === idTcc);
    const maiorVersao = versoesDoTcc.reduce(
      (max, item) => (item.versao > max ? item.versao : max),
      0
    );

    const novoArquivo: NovoArquivoTcc = {
      tccId: idTcc,
      enviadoPor: usuario.id,
      tipo: tipoArquivo as TipoArquivo,
      versao: maiorVersao + 1,
      nomeOriginal: arquivoSelecionado.name,
      mimeType: arquivoSelecionado.type || 'application/pdf',
      tamanhoBytes: arquivoSelecionado.size,
      enviadoEm: new Date().toISOString().slice(0, 19),
      status: 'PENDENTE',
      ...(observacaoEnvio.trim() ? { observacao: observacaoEnvio.trim() } : {}),
    };

    try {
      setSalvando(true);
      setErro('');
      setSucesso('');

      await arquivoService.criar(novoArquivo);

      setArquivoSelecionado(null);
      setObservacaoEnvio('');
      setChaveInput((prev) => prev + 1);
      setSucesso(
        `Versão v${novoArquivo.versao} enviada com sucesso! Aguarde a revisão do orientador.`
      );
      await carregarDados();
    } catch {
      setErro('Erro ao registrar o envio do PDF.');
    } finally {
      setSalvando(false);
    }
  }

  function abrirModalRevisao(arquivo: ArquivoTcc, acao: 'APROVAR' | 'REJEITAR') {
    setArquivoEmRevisao(arquivo);
    setAcaoRevisao(acao);
    setObservacaoRevisao(arquivo.observacao ?? '');
    setErroObservacaoRevisao('');
  }

  function fecharModalRevisao() {
    setArquivoEmRevisao(null);
    setErroObservacaoRevisao('');
  }

  async function handleConfirmarRevisao(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!arquivoEmRevisao) return;

    if (acaoRevisao === 'REJEITAR' && !observacaoRevisao.trim()) {
      setErroObservacaoRevisao('Informe o motivo ou os ajustes necessários para rejeitar.');
      return;
    }

    const novoStatus: StatusArquivo =
      acaoRevisao === 'APROVAR' ? 'APROVADO_ORIENTADOR' : 'REJEITADO';

    try {
      setSalvando(true);
      setErro('');
      setSucesso('');

      await arquivoService.atualizar(arquivoEmRevisao.id, {
        status: novoStatus,
        observacao: observacaoRevisao.trim(),
      });

      if (acaoRevisao === 'APROVAR' && arquivoEmRevisao.tipo === 'PRE_BANCA') {
        await tccService.atualizar(arquivoEmRevisao.tccId, {
          status: 'APTO_BANCA',
        });
        setSucesso(
          'PDF pré-banca aprovado! O TCC foi liberado automaticamente com status APTO_BANCA.'
        );
      } else if (acaoRevisao === 'APROVAR') {
        setSucesso('Arquivo aprovado com sucesso.');
      } else {
        setSucesso('Arquivo rejeitado e parecer registrado para o aluno.');
      }

      fecharModalRevisao();
      await carregarDados();
    } catch {
      setErro('Erro ao salvar a revisão do arquivo.');
    } finally {
      setSalvando(false);
    }
  }

  const opcoesTccs: SelectOption[] = tccs.map((t) => ({
    value: t.id,
    label: ehProfessor ? `${nomeDoAlunoPorTcc(t.id)} — ${t.titulo}` : t.titulo,
  }));

  const arquivosExibidos = filtroTccId
    ? arquivos.filter((a) => a.tccId === Number(filtroTccId))
    : arquivos;

  const colunas: TableColumn<ArquivoTcc>[] = [
    ...(ehProfessor
      ? [
          {
            header: 'Orientando / TCC',
            render: (arq: ArquivoTcc) => {
              const tcc = buscarTcc(arq.tccId);
              return (
                <div>
                  <div className="fw-medium">{nomeDoAlunoPorTcc(arq.tccId)}</div>
                  <small className="text-muted">{tcc ? tcc.titulo : '-'}</small>
                </div>
              );
            },
          },
        ]
      : []),
    {
      header: 'Versão',
      render: (arq) => <span className="fw-semibold">v{arq.versao}</span>,
    },
    {
      header: 'Arquivo',
      render: (arq) => (
        <div>
          <div className="fw-medium">
            <i className="bi bi-file-earmark-pdf text-danger me-1" />
            {arq.nomeOriginal}
          </div>
          <small className="text-muted">
            {formatarTamanho(arq.tamanhoBytes)} • {formatarDataHora(arq.enviadoEm)}
          </small>
        </div>
      ),
    },
    {
      header: 'Tipo',
      render: (arq) => textoTipoArquivo[arq.tipo],
    },
    {
      header: 'Status',
      render: (arq) => (
        <Badge variant={corPorStatus(arq.status)}>
          {textoStatusArquivo[arq.status]}
        </Badge>
      ),
    },
    {
      header: 'Observação',
      render: (arq) => (
        <span className="small text-muted">{arq.observacao || '—'}</span>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold mb-1">
          {ehProfessor ? 'Orientandos e revisão de PDFs' : 'Envio de PDF do TCC'}
        </h3>
        <p className="text-muted small mb-0">
          {ehProfessor
            ? 'Analise os arquivos enviados pelos seus orientandos e libere os TCCs aptos para banca'
            : 'Envie as versões em PDF do seu trabalho e acompanhe a avaliação do orientador'}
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
          {ehAluno && (
            <Card title="Enviar nova versão (PDF)">
              {tccs.length === 0 ? (
                <p className="text-muted mb-0">
                  Cadastre primeiro o seu TCC na aba Início para liberar o envio de arquivos.
                </p>
              ) : (
                <form onSubmit={handleEnviarPdf} noValidate>
                  <div className="row">
                    <div className="col-md-8">
                      <Select
                        label="TCC"
                        name="tccSelecionadoId"
                        value={tccSelecionadoId}
                        onChange={(e) => setTccSelecionadoId(e.target.value)}
                        options={opcoesTccs}
                        error={erroTcc}
                      />
                    </div>
                    <div className="col-md-4">
                      <Select
                        label="Tipo de entrega"
                        name="tipoArquivo"
                        value={tipoArquivo}
                        onChange={(e) => setTipoArquivo(e.target.value)}
                        options={opcoesTipoArquivo}
                        placeholder=""
                      />
                    </div>
                  </div>

                  <FileInput
                    key={chaveInput}
                    label="Arquivo do TCC (somente PDF, até 20 MB)"
                    name="arquivoPdf"
                    accept="application/pdf"
                    onChange={handleSelecionarArquivo}
                    error={erroArquivo}
                    helperText={
                      arquivoSelecionado
                        ? `Selecionado: ${arquivoSelecionado.name} (${formatarTamanho(
                            arquivoSelecionado.size
                          )})`
                        : 'Selecione um documento no formato .pdf'
                    }
                  />

                  <TextArea
                    label="Observação para o orientador (opcional)"
                    name="observacaoEnvio"
                    rows={2}
                    value={observacaoEnvio}
                    onChange={(e) => setObservacaoEnvio(e.target.value)}
                    placeholder="Ex: Versão revisada com os ajustes do capítulo 3."
                  />

                  <div className="d-flex justify-content-end">
                    <Button type="submit" variant="primary" disabled={salvando}>
                      {salvando ? 'Enviando...' : 'Enviar PDF'}
                    </Button>
                  </div>
                </form>
              )}
            </Card>
          )}

          {ehProfessor && tccs.length > 0 && (
            <Card title="Meus orientandos">
              <div className="row g-3">
                {tccs.map((tcc) => (
                  <div key={tcc.id} className="col-md-6">
                    <div className="border rounded p-3 h-100">
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                        <span className="fw-semibold">{nomeDoAlunoPorTcc(tcc.id)}</span>
                        <Badge variant={corPorStatus(tcc.status)}>
                          {textoStatusTcc[tcc.status]}
                        </Badge>
                      </div>
                      <div className="small text-muted">{tcc.titulo}</div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card
            title="Histórico de versões"
            headerAction={
              tccs.length > 1 ? (
                <div style={{ minWidth: 260 }}>
                  <select
                    className="form-select form-select-sm"
                    value={filtroTccId}
                    onChange={(e) => setFiltroTccId(e.target.value)}
                  >
                    <option value="">Todos os TCCs</option>
                    {opcoesTccs.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : undefined
            }
          >
            <Table
              columns={colunas}
              data={arquivosExibidos}
              emptyMessage="Nenhum arquivo enviado até o momento."
              renderActions={
                ehProfessor
                  ? (arq) =>
                      arq.status === 'PENDENTE' ? (
                        <div className="d-flex justify-content-end gap-2">
                          <Button
                            variant="success"
                            size="sm"
                            onClick={() => abrirModalRevisao(arq, 'APROVAR')}
                          >
                            Aprovar
                          </Button>
                          <Button
                            variant="outline-danger"
                            size="sm"
                            onClick={() => abrirModalRevisao(arq, 'REJEITAR')}
                          >
                            Rejeitar
                          </Button>
                        </div>
                      ) : (
                        <span className="small text-muted">Revisado</span>
                      )
                  : undefined
              }
            />
          </Card>
        </div>
      )}

      <Modal
        show={arquivoEmRevisao !== null}
        title={
          acaoRevisao === 'APROVAR'
            ? 'Aprovar arquivo do orientando'
            : 'Rejeitar arquivo do orientando'
        }
        onClose={fecharModalRevisao}
      >
        {arquivoEmRevisao && (
          <form onSubmit={handleConfirmarRevisao} noValidate>
            <div className="mb-3 small">
              <div>
                <strong>Arquivo:</strong> v{arquivoEmRevisao.versao} —{' '}
                {arquivoEmRevisao.nomeOriginal}
              </div>
              <div>
                <strong>Tipo:</strong> {textoTipoArquivo[arquivoEmRevisao.tipo]}
              </div>
            </div>

            {acaoRevisao === 'APROVAR' && arquivoEmRevisao.tipo === 'PRE_BANCA' && (
              <Alert variant="info">
                Ao aprovar este arquivo pré-banca, o status do TCC mudará automaticamente
                para <strong>Apto para banca</strong>.
              </Alert>
            )}

            <TextArea
              label={
                acaoRevisao === 'APROVAR'
                  ? 'Observação (opcional)'
                  : 'Motivo da rejeição / correções necessárias'
              }
              name="observacaoRevisao"
              rows={3}
              value={observacaoRevisao}
              onChange={(e) => setObservacaoRevisao(e.target.value)}
              placeholder={
                acaoRevisao === 'APROVAR'
                  ? 'Ex: Trabalho revisado e liberado para banca.'
                  : 'Ex: Ajustar referências bibliográficas e enviar novamente.'
              }
              error={erroObservacaoRevisao}
            />

            <div className="d-flex justify-content-end gap-2">
              <Button variant="outline-secondary" onClick={fecharModalRevisao}>
                Cancelar
              </Button>
              <Button
                type="submit"
                variant={acaoRevisao === 'APROVAR' ? 'success' : 'danger'}
                disabled={salvando}
              >
                {salvando
                  ? 'Salvando...'
                  : acaoRevisao === 'APROVAR'
                    ? 'Confirmar aprovação'
                    : 'Confirmar rejeição'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}