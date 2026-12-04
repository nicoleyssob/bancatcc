import { useEffect, useState, type FormEvent } from 'react';
import type { Usuario } from '../models/Usuario';
import type { Professor } from '../models/Professor';
import {
  paraMinutos,
  type Disponibilidade as DisponibilidadeModel,
  type NovaDisponibilidade,
} from '../models/Disponibilidade';
import { professorService } from '../services/professorService';
import { disponibilidadeService } from '../services/disponibilidadeService';
import Card from '../components/Card';
import Table, { type TableColumn } from '../components/Table';
import Button from '../components/Button';
import Input from '../components/Input';
import Alert from '../components/Alert';

interface DisponibilidadeProps {
  usuario: Usuario;
}

function formatarData(dataIso: string): string {
  if (!dataIso) return '-';
  const partes = dataIso.split('-');
  if (partes.length !== 3) return dataIso;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

export default function Disponibilidade({ usuario }: DisponibilidadeProps) {
  const [professor, setProfessor] = useState<Professor | null>(null);
  const [lista, setLista] = useState<DisponibilidadeModel[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [erro, setErro] = useState<string>('');
  const [sucesso, setSucesso] = useState<string>('');

  const [data, setData] = useState<string>('');
  const [horaInicio, setHoraInicio] = useState<string>('');
  const [horaFim, setHoraFim] = useState<string>('');

  const [erroData, setErroData] = useState<string>('');
  const [erroInicio, setErroInicio] = useState<string>('');
  const [erroFim, setErroFim] = useState<string>('');

  async function carregarDados() {
    try {
      setCarregando(true);
      setErro('');

      const profs = await professorService.buscarPorUsuarioId(usuario.id);
      if (profs.length === 0) {
        setProfessor(null);
        setLista([]);
        return;
      }

      const profAtual = profs[0];
      setProfessor(profAtual);

      const disponibilidades = await disponibilidadeService.listarPorProfessor(profAtual.id);
      const ordenadas = [...disponibilidades].sort((a, b) =>
        `${a.data}T${a.horaInicio}`.localeCompare(`${b.data}T${b.horaInicio}`)
      );
      setLista(ordenadas);
    } catch {
      setErro('Não foi possível carregar sua disponibilidade.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, [usuario.id]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!professor) return;

    setErroData('');
    setErroInicio('');
    setErroFim('');
    setErro('');
    setSucesso('');

    let valido = true;

    if (!data) {
      setErroData('Informe a data disponível.');
      valido = false;
    }

    if (!horaInicio) {
      setErroInicio('Informe o horário de início.');
      valido = false;
    }

    if (!horaFim) {
      setErroFim('Informe o horário de término.');
      valido = false;
    } else if (horaInicio && paraMinutos(horaFim) <= paraMinutos(horaInicio)) {
      setErroFim('O horário de término deve ser maior que o de início.');
      valido = false;
    }

    if (!valido) return;

    const inicioNovo = paraMinutos(horaInicio);
    const fimNovo = paraMinutos(horaFim);

    const sobrepoe = lista.some((item) => {
      if (item.data !== data) return false;
      const inicioExistente = paraMinutos(item.horaInicio);
      const fimExistente = paraMinutos(item.horaFim);
      return inicioNovo < fimExistente && fimNovo > inicioExistente;
    });

    if (sobrepoe) {
      setErro('Você já cadastrou um horário que se sobrepõe a este nesta mesma data.');
      return;
    }

    const nova: NovaDisponibilidade = {
      professorId: professor.id,
      data,
      horaInicio,
      horaFim,
    };

    try {
      setSalvando(true);
      await disponibilidadeService.criar(nova);
      setData('');
      setHoraInicio('');
      setHoraFim('');
      setSucesso('Horário disponível cadastrado com sucesso.');
      await carregarDados();
    } catch {
      setErro('Erro ao cadastrar o horário.');
    } finally {
      setSalvando(false);
    }
  }

  async function handleExcluir(item: DisponibilidadeModel) {
    const confirmou = window.confirm(
      `Remover a disponibilidade de ${formatarData(item.data)} (${item.horaInicio} às ${item.horaFim})?`
    );
    if (!confirmou) return;

    try {
      setErro('');
      setSucesso('');
      await disponibilidadeService.excluir(item.id);
      setSucesso('Horário removido com sucesso.');
      await carregarDados();
    } catch {
      setErro('Erro ao remover a disponibilidade.');
    }
  }

  const colunas: TableColumn<DisponibilidadeModel>[] = [
    {
      header: 'Data',
      render: (item) => <span className="fw-medium">{formatarData(item.data)}</span>,
    },
    {
      header: 'Início',
      accessor: 'horaInicio',
    },
    {
      header: 'Término',
      accessor: 'horaFim',
    },
  ];

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold mb-1">Minha disponibilidade</h3>
        <p className="text-muted small mb-0">
          Cadastre os dias e horários livres para participar de bancas de TCC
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
      ) : !professor ? (
        <Alert variant="warning">
          Nenhum cadastro de professor encontrado para o usuário logado.
        </Alert>
      ) : (
        <div className="d-flex flex-column gap-4">
          <Card title="Adicionar horário livre">
            <form onSubmit={handleSubmit} noValidate>
              <div className="row align-items-start">
                <div className="col-md-4">
                  <Input
                    label="Data"
                    name="data"
                    type="date"
                    value={data}
                    onChange={(e) => setData(e.target.value)}
                    error={erroData}
                  />
                </div>
                <div className="col-md-4">
                  <Input
                    label="Horário de início"
                    name="horaInicio"
                    type="time"
                    value={horaInicio}
                    onChange={(e) => setHoraInicio(e.target.value)}
                    error={erroInicio}
                  />
                </div>
                <div className="col-md-4">
                  <Input
                    label="Horário de término"
                    name="horaFim"
                    type="time"
                    value={horaFim}
                    onChange={(e) => setHoraFim(e.target.value)}
                    error={erroFim}
                  />
                </div>
              </div>

              <div className="d-flex justify-content-end">
                <Button type="submit" variant="primary" disabled={salvando}>
                  {salvando ? 'Salvando...' : 'Adicionar horário'}
                </Button>
              </div>
            </form>
          </Card>

          <Card title="Horários cadastrados">
            <Table
              columns={colunas}
              data={lista}
              emptyMessage="Você ainda não cadastrou horários disponíveis."
              renderActions={(item) => (
                <Button
                  variant="outline-danger"
                  size="sm"
                  onClick={() => handleExcluir(item)}
                >
                  Excluir
                </Button>
              )}
            />
          </Card>
        </div>
      )}
    </div>
  );
}