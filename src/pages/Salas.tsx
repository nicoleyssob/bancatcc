import { useEffect, useState, type FormEvent } from 'react';
import type { NovaSala, Sala } from '../models/Sala';
import { salaService } from '../services/salaService';
import Card from '../components/Card';
import Table, { type TableColumn } from '../components/Table';
import Button from '../components/Button';
import Input from '../components/Input';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import Alert from '../components/Alert';

export default function Salas() {
  const [salas, setSalas] = useState<Sala[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [erro, setErro] = useState<string>('');
  const [sucesso, setSucesso] = useState<string>('');

  const [modalAberto, setModalAberto] = useState<boolean>(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);

  const [nome, setNome] = useState<string>('');
  const [bloco, setBloco] = useState<string>('');
  const [capacidade, setCapacidade] = useState<string>('');
  const [possuiProjetor, setPossuiProjetor] = useState<boolean>(true);

  const [erroNome, setErroNome] = useState<string>('');
  const [erroBloco, setErroBloco] = useState<string>('');
  const [erroCapacidade, setErroCapacidade] = useState<string>('');

  async function carregarSalas() {
    try {
      setCarregando(true);
      setErro('');
      const lista = await salaService.listar();
      setSalas(lista);
    } catch {
      setErro('Não foi possível carregar as salas.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarSalas();
  }, []);

  function limparErrosFormulario() {
    setErroNome('');
    setErroBloco('');
    setErroCapacidade('');
  }

  function abrirModalNova() {
    setEditandoId(null);
    setNome('');
    setBloco('');
    setCapacidade('');
    setPossuiProjetor(true);
    limparErrosFormulario();
    setModalAberto(true);
  }

  function abrirModalEditar(sala: Sala) {
    setEditandoId(sala.id);
    setNome(sala.nome);
    setBloco(sala.bloco);
    setCapacidade(String(sala.capacidade));
    setPossuiProjetor(sala.possuiProjetor);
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

    if (!nome.trim()) {
      setErroNome('Informe o nome da sala.');
      valido = false;
    }

    if (!bloco.trim()) {
      setErroBloco('Informe o bloco.');
      valido = false;
    }

    const capNumero = Number(capacidade);
    if (!capacidade.trim() || Number.isNaN(capNumero) || capNumero <= 0) {
      setErroCapacidade('Informe uma capacidade maior que zero.');
      valido = false;
    }

    if (!valido) return;

    const dados: NovaSala = {
      nome: nome.trim(),
      bloco: bloco.trim(),
      capacidade: capNumero,
      possuiProjetor,
    };

    try {
      setSalvando(true);
      setErro('');

      if (editandoId !== null) {
        await salaService.atualizar(editandoId, dados);
        setSucesso('Sala atualizada com sucesso.');
      } else {
        await salaService.criar(dados);
        setSucesso('Sala cadastrada com sucesso.');
      }

      fecharModal();
      await carregarSalas();
    } catch {
      setErro('Erro ao salvar a sala.');
    } finally {
      setSalvando(false);
    }
  }

  async function handleExcluir(sala: Sala) {
    const confirmou = window.confirm(`Deseja realmente excluir a sala "${sala.nome}"?`);
    if (!confirmou) return;

    try {
      setErro('');
      setSucesso('');
      await salaService.excluir(sala.id);
      setSucesso('Sala excluída com sucesso.');
      await carregarSalas();
    } catch (e) {
      const detalhe = e instanceof Error ? e.message : 'Erro desconhecido';
      setErro(`Erro ao excluir a sala (${detalhe}).`);
    }
  }

  const colunas: TableColumn<Sala>[] = [
    { header: 'Nome', accessor: 'nome' },
    { header: 'Bloco', accessor: 'bloco' },
    {
      header: 'Capacidade',
      render: (sala) => `${sala.capacidade} lugares`,
    },
    {
      header: 'Projetor',
      render: (sala) => (
        <Badge variant={sala.possuiProjetor ? 'success' : 'secondary'}>
          {sala.possuiProjetor ? 'Sim' : 'Não'}
        </Badge>
      ),
    },
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">Salas</h3>
          <p className="text-muted small mb-0">
            Gerencie as salas disponíveis para realização das bancas
          </p>
        </div>
        <Button variant="primary" onClick={abrirModalNova}>
          <i className="bi bi-plus-lg me-1" />
          Nova sala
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
            data={salas}
            emptyMessage="Nenhuma sala cadastrada."
            renderActions={(sala) => (
              <div className="d-flex justify-content-end gap-2">
                <Button
                  variant="outline-primary"
                  size="sm"
                  onClick={() => abrirModalEditar(sala)}
                >
                  Editar
                </Button>
                <Button
                  variant="outline-danger"
                  size="sm"
                  onClick={() => handleExcluir(sala)}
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
        title={editandoId !== null ? 'Editar sala' : 'Nova sala'}
        onClose={fecharModal}
      >
        <form onSubmit={handleSubmit} noValidate>
          <Input
            label="Nome da sala"
            name="nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex: Sala 204"
            error={erroNome}
          />

          <Input
            label="Bloco"
            name="bloco"
            value={bloco}
            onChange={(e) => setBloco(e.target.value)}
            placeholder="Ex: Bloco B"
            error={erroBloco}
          />

          <Input
            label="Capacidade"
            name="capacidade"
            type="number"
            min={1}
            value={capacidade}
            onChange={(e) => setCapacidade(e.target.value)}
            placeholder="Ex: 30"
            error={erroCapacidade}
          />

          <div className="form-check mb-4">
            <input
              id="possuiProjetor"
              type="checkbox"
              className="form-check-input"
              checked={possuiProjetor}
              onChange={(e) => setPossuiProjetor(e.target.checked)}
            />
            <label htmlFor="possuiProjetor" className="form-check-label">
              Possui projetor
            </label>
          </div>

          <div className="d-flex justify-content-end gap-2">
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