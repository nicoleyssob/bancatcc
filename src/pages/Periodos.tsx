import { useEffect, useState, type FormEvent } from 'react';
import type { NovoPeriodoLetivo, PeriodoLetivo } from '../models/PeriodoLetivo';
import { periodoService } from '../services/periodoService';
import Card from '../components/Card';
import Table, { type TableColumn } from '../components/Table';
import Button from '../components/Button';
import Input from '../components/Input';
import Modal from '../components/Modal';
import Alert from '../components/Alert';

function formatarData(dataIso: string): string {
  if (!dataIso) return '-';
  const partes = dataIso.split('-');
  if (partes.length !== 3) return dataIso;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

export default function Periodos() {
  const [periodos, setPeriodos] = useState<PeriodoLetivo[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [erro, setErro] = useState<string>('');
  const [sucesso, setSucesso] = useState<string>('');

  const [modalAberto, setModalAberto] = useState<boolean>(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);

  const [descricao, setDescricao] = useState<string>('');
  const [inicioAgendamento, setInicioAgendamento] = useState<string>('');
  const [fimAgendamento, setFimAgendamento] = useState<string>('');
  const [prazoEnvioPreBanca, setPrazoEnvioPreBanca] = useState<string>('');
  const [prazoEnvioVersaoFinal, setPrazoEnvioVersaoFinal] = useState<string>('');

  const [erroDescricao, setErroDescricao] = useState<string>('');
  const [erroInicio, setErroInicio] = useState<string>('');
  const [erroFim, setErroFim] = useState<string>('');
  const [erroPreBanca, setErroPreBanca] = useState<string>('');
  const [erroVersaoFinal, setErroVersaoFinal] = useState<string>('');

  async function carregarPeriodos() {
    try {
      setCarregando(true);
      setErro('');
      const lista = await periodoService.listar();
      setPeriodos(lista);
    } catch {
      setErro('Não foi possível carregar os períodos letivos.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarPeriodos();
  }, []);

  function limparErrosFormulario() {
    setErroDescricao('');
    setErroInicio('');
    setErroFim('');
    setErroPreBanca('');
    setErroVersaoFinal('');
  }

  function abrirModalNovo() {
    setEditandoId(null);
    setDescricao('');
    setInicioAgendamento('');
    setFimAgendamento('');
    setPrazoEnvioPreBanca('');
    setPrazoEnvioVersaoFinal('');
    limparErrosFormulario();
    setModalAberto(true);
  }

  function abrirModalEditar(periodo: PeriodoLetivo) {
    setEditandoId(periodo.id);
    setDescricao(periodo.descricao);
    setInicioAgendamento(periodo.inicioAgendamento);
    setFimAgendamento(periodo.fimAgendamento);
    setPrazoEnvioPreBanca(periodo.prazoEnvioPreBanca);
    setPrazoEnvioVersaoFinal(periodo.prazoEnvioVersaoFinal);
    limparErrosFormulario();
    setModalAberto(true);
  }

  function fecharModal() {
    setModalAberto(false);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    limparErrosFormulario();

    let valido = true;

    if (!descricao.trim()) {
      setErroDescricao('Informe a descrição do período (ex: 2027-1).');
      valido = false;
    }

    if (!inicioAgendamento) {
      setErroInicio('Informe o início da janela de agendamento.');
      valido = false;
    }

    if (!fimAgendamento) {
      setErroFim('Informe o fim da janela de agendamento.');
      valido = false;
    } else if (inicioAgendamento && fimAgendamento < inicioAgendamento) {
      setErroFim('A data final não pode ser anterior à data de início.');
      valido = false;
    }

    if (!prazoEnvioPreBanca) {
      setErroPreBanca('Informe o prazo de envio do PDF pré-banca.');
      valido = false;
    }

    if (!prazoEnvioVersaoFinal) {
      setErroVersaoFinal('Informe o prazo de envio da versão final.');
      valido = false;
    } else if (prazoEnvioPreBanca && prazoEnvioVersaoFinal < prazoEnvioPreBanca) {
      setErroVersaoFinal('O prazo da versão final deve ser posterior ao prazo pré-banca.');
      valido = false;
    }

    if (!valido) return;

    const dados: NovoPeriodoLetivo = {
      descricao: descricao.trim(),
      inicioAgendamento,
      fimAgendamento,
      prazoEnvioPreBanca,
      prazoEnvioVersaoFinal,
    };

    try {
      setSalvando(true);
      setErro('');
      setSucesso('');

      if (editandoId !== null) {
        await periodoService.atualizar(editandoId, dados);
        setSucesso('Período letivo atualizado com sucesso.');
      } else {
        await periodoService.criar(dados);
        setSucesso('Período letivo cadastrado com sucesso.');
      }

      fecharModal();
      await carregarPeriodos();
    } catch {
      setErro('Erro ao salvar o período letivo.');
    } finally {
      setSalvando(false);
    }
  }

  async function handleExcluir(periodo: PeriodoLetivo) {
    const confirmou = window.confirm(
      `Deseja realmente excluir o período "${periodo.descricao}"?`
    );
    if (!confirmou) return;

    try {
      setErro('');
      setSucesso('');
      await periodoService.excluir(periodo.id);
      setSucesso('Período letivo excluído com sucesso.');
      await carregarPeriodos();
    } catch {
      setErro('Erro ao excluir o período letivo.');
    }
  }

  const colunas: TableColumn<PeriodoLetivo>[] = [
    { header: 'Período', accessor: 'descricao' },
    {
      header: 'Janela de agendamento',
      render: (p) =>
        `${formatarData(p.inicioAgendamento)} até ${formatarData(p.fimAgendamento)}`,
    },
    {
      header: 'Prazo pré-banca',
      render: (p) => formatarData(p.prazoEnvioPreBanca),
    },
    {
      header: 'Prazo versão final',
      render: (p) => formatarData(p.prazoEnvioVersaoFinal),
    },
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">Períodos letivos</h3>
          <p className="text-muted small mb-0">
            Configure as janelas de agendamento e os prazos de entrega dos TCCs
          </p>
        </div>
        <Button variant="primary" onClick={abrirModalNovo}>
          <i className="bi bi-plus-lg me-1" />
          Novo período
        </Button>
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

      <Card>
        {carregando ? (
          <div className="text-center py-4">
            <div className="spinner-border text-primary" role="status" />
          </div>
        ) : (
          <Table
            columns={colunas}
            data={periodos}
            emptyMessage="Nenhum período letivo cadastrado."
            renderActions={(periodo) => (
              <div className="d-flex justify-content-end gap-2">
                <Button
                  variant="outline-primary"
                  size="sm"
                  onClick={() => abrirModalEditar(periodo)}
                >
                  Editar
                </Button>
                <Button
                  variant="outline-danger"
                  size="sm"
                  onClick={() => handleExcluir(periodo)}
                >
                  Excluir
                </Button>
              </div>
            )}
          />
        )}
      </Card>

      <Modal
        show={modalAberto}
        title={editandoId !== null ? 'Editar período letivo' : 'Novo período letivo'}
        onClose={fecharModal}
      >
        <form onSubmit={handleSubmit} noValidate>
          <Input
            label="Descrição"
            name="descricao"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Ex: 2027-1"
            error={erroDescricao}
          />

          <div className="row">
            <div className="col-md-6">
              <Input
                label="Início do agendamento"
                name="inicioAgendamento"
                type="date"
                value={inicioAgendamento}
                onChange={(e) => setInicioAgendamento(e.target.value)}
                error={erroInicio}
              />
            </div>
            <div className="col-md-6">
              <Input
                label="Fim do agendamento"
                name="fimAgendamento"
                type="date"
                value={fimAgendamento}
                onChange={(e) => setFimAgendamento(e.target.value)}
                error={erroFim}
              />
            </div>
          </div>

          <div className="row">
            <div className="col-md-6">
              <Input
                label="Prazo envio pré-banca"
                name="prazoEnvioPreBanca"
                type="date"
                value={prazoEnvioPreBanca}
                onChange={(e) => setPrazoEnvioPreBanca(e.target.value)}
                error={erroPreBanca}
              />
            </div>
            <div className="col-md-6">
              <Input
                label="Prazo versão final"
                name="prazoEnvioVersaoFinal"
                type="date"
                value={prazoEnvioVersaoFinal}
                onChange={(e) => setPrazoEnvioVersaoFinal(e.target.value)}
                error={erroVersaoFinal}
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