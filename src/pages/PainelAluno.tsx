import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Usuario } from '../models/Usuario';
import type { Aluno } from '../models/Aluno';
import type { Professor } from '../models/Professor';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';
import type { NovoTcc, StatusTcc, Tcc } from '../models/Tcc';
import type { Banca } from '../models/Banca';
import type { Sala } from '../models/Sala';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import { alunoService } from '../services/alunoService';
import { tccService } from '../services/tccService';
import { professorService } from '../services/professorService';
import { usuarioService } from '../services/usuarioService';
import { periodoService } from '../services/periodoService';
import { bancaService } from '../services/bancaService';
import { salaService } from '../services/salaService';
import { arquivoService } from '../services/arquivoService';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import Select, { type SelectOption } from '../components/Select';
import TextArea from '../components/TextArea';
import Badge, { corPorStatus } from '../components/Badge';
import Modal from '../components/Modal';
import Alert from '../components/Alert';

interface PainelAlunoProps {
  usuario: Usuario;
}

const textoStatusTcc: Record<StatusTcc, string> = {
  EM_ANDAMENTO: 'Em andamento',
  APTO_BANCA: 'Apto para banca',
  AGENDADO: 'Banca agendada',
  APROVADO: 'Aprovado',
  APROVADO_COM_RESSALVAS: 'Aprovado com ressalvas',
  REPROVADO: 'Reprovado',
  CONCLUIDO: 'Concluído',
};

function formatarDataHora(iso: string): string {
  if (!iso) return '-';
  const [data, hora] = iso.split('T');
  const partesData = data.split('-');
  if (partesData.length !== 3) return iso;
  const horaCurta = hora ? hora.slice(0, 5) : '';
  return `${partesData[2]}/${partesData[1]}/${partesData[0]}${horaCurta ? ` às ${horaCurta}` : ''}`;
}

export default function PainelAluno({ usuario }: PainelAlunoProps) {
  const navigate = useNavigate();

  const [aluno, setAluno] = useState<Aluno | null>(null);
  const [tccs, setTccs] = useState<Tcc[]>([]);
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [periodos, setPeriodos] = useState<PeriodoLetivo[]>([]);
  const [bancas, setBancas] = useState<Banca[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);
  const [arquivos, setArquivos] = useState<ArquivoTcc[]>([]);

  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [erro, setErro] = useState<string>('');
  const [sucesso, setSucesso] = useState<string>('');

  const [modalAberto, setModalAberto] = useState<boolean>(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);

  const [titulo, setTitulo] = useState<string>('');
  const [resumo, setResumo] = useState<string>('');
  const [palavrasChave, setPalavrasChave] = useState<string>('');
  const [periodoId, setPeriodoId] = useState<string>('');
  const [orientadorId, setOrientadorId] = useState<string>('');
  const [coorientadorId, setCoorientadorId] = useState<string>('');

  const [erroTitulo, setErroTitulo] = useState<string>('');
  const [erroResumo, setErroResumo] = useState<string>('');
  const [erroPalavras, setErroPalavras] = useState<string>('');
  const [erroPeriodo, setErroPeriodo] = useState<string>('');
  const [erroOrientador, setErroOrientador] = useState<string>('');
  const [erroCoorientador, setErroCoorientador] = useState<string>('');

  async function carregarDados() {
    try {
      setCarregando(true);
      setErro('');

      const [
        alunosEncontrados,
        listaProfessores,
        listaUsuarios,
        listaPeriodos,
        listaBancas,
        listaSalas,
        listaArquivos,
      ] = await Promise.all([
        alunoService.buscarPorUsuarioId(usuario.id),
        professorService.listar(),
        usuarioService.listar(),
        periodoService.listar(),
        bancaService.listar(),
        salaService.listar(),
        arquivoService.listar(),
      ]);

      setProfessores(listaProfessores);
      setUsuarios(listaUsuarios);
      setPeriodos(listaPeriodos);
      setBancas(listaBancas);
      setSalas(listaSalas);
      setArquivos(listaArquivos);

      if (alunosEncontrados.length > 0) {
        const alunoAtual = alunosEncontrados[0];
        setAluno(alunoAtual);
        const meusTccs = await tccService.listarPorAluno(alunoAtual.id);
        setTccs(meusTccs);
      } else {
        setAluno(null);
        setTccs([]);
      }
    } catch {
      setErro('Não foi possível carregar os dados do painel.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, [usuario.id]);

  function nomeDoProfessor(profId?: number | null): string {
    if (!profId) return 'Não informado';
    const prof = professores.find((p) => p.id === profId);
    if (!prof) return '-';
    const user = usuarios.find((u) => u.id === prof.usuarioId);
    return user ? user.nome : '-';
  }

  function descricaoDoPeriodo(id: number): string {
    const periodo = periodos.find((p) => p.id === id);
    return periodo ? periodo.descricao : '-';
  }

  function nomeDaSala(salaId?: number | null): string {
    if (!salaId) return 'Não definida';
    const sala = salas.find((s) => s.id === salaId);
    return sala ? `${sala.nome} (${sala.bloco})` : '-';
  }

  function limparErrosFormulario() {
    setErroTitulo('');
    setErroResumo('');
    setErroPalavras('');
    setErroPeriodo('');
    setErroOrientador('');
    setErroCoorientador('');
  }

  function abrirModalNovo() {
    setEditandoId(null);
    setTitulo('');
    setResumo('');
    setPalavrasChave('');
    setPeriodoId(periodos.length > 0 ? String(periodos[0].id) : '');
    setOrientadorId('');
    setCoorientadorId('');
    limparErrosFormulario();
    setModalAberto(true);
  }

  function abrirModalEditar(tcc: Tcc) {
    setEditandoId(tcc.id);
    setTitulo(tcc.titulo);
    setResumo(tcc.resumo);
    setPalavrasChave(tcc.palavrasChave);
    setPeriodoId(String(tcc.periodoId));
    setOrientadorId(String(tcc.orientadorId));
    setCoorientadorId(tcc.coorientadorId ? String(tcc.coorientadorId) : '');
    limparErrosFormulario();
    setModalAberto(true);
  }

  function fecharModal() {
    setModalAberto(false);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!aluno) return;

    limparErrosFormulario();
    let valido = true;

    if (!titulo.trim()) {
      setErroTitulo('Informe o título do TCC.');
      valido = false;
    }

    if (!resumo.trim()) {
      setErroResumo('Informe o resumo do trabalho.');
      valido = false;
    }

    if (!palavrasChave.trim()) {
      setErroPalavras('Informe pelo menos uma palavra-chave.');
      valido = false;
    }

    if (!periodoId) {
      setErroPeriodo('Selecione o período letivo.');
      valido = false;
    }

    if (!orientadorId) {
      setErroOrientador('Selecione o professor orientador.');
      valido = false;
    }

    if (coorientadorId && coorientadorId === orientadorId) {
      setErroCoorientador('O coorientador deve ser diferente do orientador.');
      valido = false;
    }

    if (!valido) return;

    try {
      setSalvando(true);
      setErro('');
      setSucesso('');

      if (editandoId !== null) {
        const dadosEdicao: Partial<Tcc> = {
          titulo: titulo.trim(),
          resumo: resumo.trim(),
          palavrasChave: palavrasChave.trim(),
          periodoId: Number(periodoId),
          orientadorId: Number(orientadorId),
          ...(coorientadorId ? { coorientadorId: Number(coorientadorId) } : {}),
        };
        await tccService.atualizar(editandoId, dadosEdicao);
        setSucesso('Dados do TCC atualizados com sucesso.');
      } else {
        const novoTcc: NovoTcc = {
          alunoId: aluno.id,
          orientadorId: Number(orientadorId),
          periodoId: Number(periodoId),
          titulo: titulo.trim(),
          resumo: resumo.trim(),
          palavrasChave: palavrasChave.trim(),
          status: 'EM_ANDAMENTO',
          criadoEm: new Date().toISOString().slice(0, 19),
          ...(coorientadorId ? { coorientadorId: Number(coorientadorId) } : {}),
        };
        await tccService.criar(novoTcc);
        setSucesso('TCC cadastrado com sucesso! Agora você já pode enviar o PDF.');
      }

      fecharModal();
      await carregarDados();
    } catch {
      setErro('Erro ao salvar os dados do TCC.');
    } finally {
      setSalvando(false);
    }
  }

  async function handleExcluir(tcc: Tcc) {
    const confirmou = window.confirm(
      `Deseja realmente excluir o TCC "${tcc.titulo}"?`
    );
    if (!confirmou) return;

    try {
      setErro('');
      setSucesso('');
      await tccService.excluir(tcc.id);
      setSucesso('TCC excluído com sucesso.');
      await carregarDados();
    } catch {
      setErro('Erro ao excluir o TCC.');
    }
  }

  const opcoesProfessores: SelectOption[] = professores.map((prof) => {
    const user = usuarios.find((u) => u.id === prof.usuarioId);
    const nome = user ? user.nome : `Professor #${prof.id}`;
    return {
      value: prof.id,
      label: `${nome} (${prof.areaAtuacao})`,
    };
  });

  const opcoesPeriodos: SelectOption[] = periodos.map((p) => ({
    value: p.id,
    label: p.descricao,
  }));

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">Painel do aluno</h3>
          <p className="text-muted small mb-0">
            {usuario.nome}
            {aluno ? ` • Matrícula ${aluno.matricula}` : ''}
          </p>
        </div>

        {aluno && (
          <Button variant="primary" onClick={abrirModalNovo}>
            <i className="bi bi-plus-lg me-1" />
            Cadastrar TCC
          </Button>
        )}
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
      ) : !aluno ? (
        <Alert variant="warning">
          Nenhum registro de aluno encontrado para o usuário logado.
        </Alert>
      ) : tccs.length === 0 ? (
        <Card>
          <div className="text-center py-4">
            <div className="empty-state-icon mb-3">
              <i className="bi bi-journal-text" />
            </div>
            <h5 className="fw-semibold mb-2">Nenhum TCC cadastrado</h5>
            <p className="text-muted small mx-auto mb-3" style={{ maxWidth: 420 }}>
              Você ainda não cadastrou o seu trabalho de conclusão de curso. Informe o
              título, resumo e orientador para iniciar o acompanhamento.
            </p>
            <Button variant="primary" onClick={abrirModalNovo}>
              <i className="bi bi-plus-lg me-1" />
              Cadastrar meu TCC
            </Button>
          </div>
        </Card>
      ) : (
        <div className="d-flex flex-column gap-4">
          {tccs.map((tcc) => {
            const arquivosDoTcc = arquivos.filter((a) => a.tccId === tcc.id);
            const ultimoArquivo =
              arquivosDoTcc.length > 0
                ? arquivosDoTcc[arquivosDoTcc.length - 1]
                : null;
            const bancaDoTcc = bancas.find(
              (b) => b.tccId === tcc.id && b.status !== 'CANCELADA'
            );

            const pdfAprovado =
              tcc.status !== 'EM_ANDAMENTO' ||
              arquivosDoTcc.some(
                (a) => a.tipo === 'PRE_BANCA' && a.status === 'APROVADO_ORIENTADOR'
              );
            const bancaAgendada = Boolean(bancaDoTcc);
            const defesaConcluida = bancaDoTcc?.status === 'REALIZADA';

            const etapas = [
              { label: 'TCC cadastrado', concluida: true },
              { label: 'PDF aprovado', concluida: pdfAprovado },
              { label: 'Banca agendada', concluida: bancaAgendada },
              { label: 'Defesa concluída', concluida: defesaConcluida },
            ];

            return (
              <Card
                key={tcc.id}
                title={tcc.titulo}
                subtitle={`Período ${descricaoDoPeriodo(tcc.periodoId)}`}
                headerAction={
                  <Badge variant={corPorStatus(tcc.status)}>
                    {textoStatusTcc[tcc.status]}
                  </Badge>
                }
              >
                <div className="row g-2 mb-4 pb-3 border-bottom">
                  {etapas.map((etapa, idx) => (
                    <div className="col-6 col-md-3" key={etapa.label}>
                      <div
                        className={`d-flex align-items-center gap-2 small px-2 py-2 rounded border ${
                          etapa.concluida ? 'bg-light fw-medium' : 'text-muted'
                        }`}
                      >
                        <i
                          className={`bi ${
                            etapa.concluida
                              ? 'bi-check-circle-fill text-primary'
                              : 'bi-circle'
                          }`}
                        />
                        <span>
                          {idx + 1}. {etapa.label}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <div className="small text-muted">Orientador</div>
                    <div className="fw-medium">{nomeDoProfessor(tcc.orientadorId)}</div>
                  </div>
                  <div className="col-md-6">
                    <div className="small text-muted">Coorientador</div>
                    <div className="fw-medium">
                      {nomeDoProfessor(tcc.coorientadorId)}
                    </div>
                  </div>
                </div>

                <div className="mb-3">
                  <div className="small text-muted">Resumo</div>
                  <p className="mb-0">{tcc.resumo}</p>
                </div>

                <div className="mb-4">
                  <div className="small text-muted mb-1">Palavras-chave</div>
                  <div className="d-flex flex-wrap gap-1">
                    {tcc.palavrasChave.split(',').map((palavra, idx) => (
                      <span key={idx} className="badge text-bg-light border text-dark">
                        {palavra.trim()}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="row g-3 pt-3 border-top mb-4">
                  <div className="col-md-6">
                    <div className="small text-muted mb-1">Último PDF enviado</div>
                    {ultimoArquivo ? (
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <span className="fw-medium">
                          v{ultimoArquivo.versao} — {ultimoArquivo.nomeOriginal}
                        </span>
                        <Badge variant={corPorStatus(ultimoArquivo.status)}>
                          {ultimoArquivo.status}
                        </Badge>
                      </div>
                    ) : (
                      <span className="text-muted small">Nenhum arquivo enviado ainda.</span>
                    )}
                  </div>

                  <div className="col-md-6">
                    <div className="small text-muted mb-1">Situação da banca</div>
                    {bancaDoTcc ? (
                      <div>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span className="fw-medium">
                            {formatarDataHora(bancaDoTcc.dataHoraInicio)}
                          </span>
                          <Badge variant={corPorStatus(bancaDoTcc.status)}>
                            {bancaDoTcc.status}
                          </Badge>
                        </div>
                        <div className="small text-muted mt-1">
                          {bancaDoTcc.modalidade === 'REMOTA'
                            ? `Remota${bancaDoTcc.linkRemoto ? ` • ${bancaDoTcc.linkRemoto}` : ''}`
                            : `${bancaDoTcc.modalidade} • ${nomeDaSala(bancaDoTcc.salaId)}`}
                        </div>
                        {bancaDoTcc.notaFinal !== undefined && bancaDoTcc.resultado && (
                          <div className="small fw-semibold mt-1">
                            Nota final: {bancaDoTcc.notaFinal.toFixed(1)} —{' '}
                            <Badge variant={corPorStatus(bancaDoTcc.resultado)}>
                              {bancaDoTcc.resultado}
                            </Badge>
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-muted small">
                        {tcc.status === 'APTO_BANCA'
                          ? 'Liberado para solicitar agendamento.'
                          : 'Aguardando aprovação do PDF pré-banca pelo orientador.'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="d-flex flex-wrap gap-2">
                  <Button
                    variant="outline-primary"
                    size="sm"
                    onClick={() => abrirModalEditar(tcc)}
                  >
                    <i className="bi bi-pencil me-1" />
                    Editar dados
                  </Button>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate('/envio-pdf')}
                  >
                    <i className="bi bi-file-earmark-pdf me-1" />
                    Enviar / ver PDFs
                  </Button>

                  {tcc.status === 'APTO_BANCA' && (
                    <Button
                      variant="success"
                      size="sm"
                      onClick={() => navigate('/solicitar-banca')}
                    >
                      <i className="bi bi-calendar-plus me-1" />
                      Solicitar banca
                    </Button>
                  )}

                  {bancaDoTcc && bancaDoTcc.status === 'REALIZADA' && (
                  <Button
                    variant="outline-primary"
                    size="sm"
                    onClick={() => navigate(`/ata/${bancaDoTcc.id}`)}
                  >
                    <i className="bi bi-file-earmark-text me-1" />
                    Ver ata
                  </Button>
                )}

                  {tcc.status === 'EM_ANDAMENTO' && (
                    <Button
                      variant="outline-danger"
                      size="sm"
                      onClick={() => handleExcluir(tcc)}
                    >
                      Excluir
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        show={modalAberto}
        title={editandoId !== null ? 'Editar dados do TCC' : 'Cadastrar TCC'}
        onClose={fecharModal}
        size="lg"
      >
        <form onSubmit={handleSubmit} noValidate>
          <Input
            label="Título do TCC"
            name="titulo"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ex: Sistema Web para Gestão de Bancas"
            error={erroTitulo}
          />

          <TextArea
            label="Resumo"
            name="resumo"
            rows={4}
            value={resumo}
            onChange={(e) => setResumo(e.target.value)}
            placeholder="Descreva brevemente o objetivo e o escopo do trabalho..."
            error={erroResumo}
          />

          <div className="row">
            <div className="col-md-8">
              <Input
                label="Palavras-chave (separadas por vírgula)"
                name="palavrasChave"
                value={palavrasChave}
                onChange={(e) => setPalavrasChave(e.target.value)}
                placeholder="Ex: React, TypeScript, TCC"
                error={erroPalavras}
              />
            </div>
            <div className="col-md-4">
              <Select
                label="Período letivo"
                name="periodoId"
                value={periodoId}
                onChange={(e) => setPeriodoId(e.target.value)}
                options={opcoesPeriodos}
                error={erroPeriodo}
              />
            </div>
          </div>

          <div className="row">
            <div className="col-md-6">
              <Select
                label="Professor orientador"
                name="orientadorId"
                value={orientadorId}
                onChange={(e) => setOrientadorId(e.target.value)}
                options={opcoesProfessores}
                error={erroOrientador}
              />
            </div>
            <div className="col-md-6">
              <Select
                label="Coorientador (opcional)"
                name="coorientadorId"
                value={coorientadorId}
                onChange={(e) => setCoorientadorId(e.target.value)}
                options={opcoesProfessores}
                placeholder="Nenhum"
                error={erroCoorientador}
              />
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2 mt-2">
            <Button variant="outline-secondary" onClick={fecharModal}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={salvando}>
              {salvando ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}