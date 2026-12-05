import { useEffect, useState, type FormEvent } from 'react';
import type { NovoProfessor, Professor, Titulacao } from '../models/Professor';
import type { NovoUsuario, Usuario } from '../models/Usuario';
import { professorService } from '../services/professorService';
import { usuarioService } from '../services/usuarioService';
import Card from '../components/Card';
import Table, { type TableColumn } from '../components/Table';
import Button from '../components/Button';
import Input from '../components/Input';
import Select, { type SelectOption } from '../components/Select';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import Alert from '../components/Alert';

interface ProfessorCompleto {
  id: number;
  usuarioId: number;
  nome: string;
  email: string;
  siape: string;
  titulacao: Titulacao;
  areaAtuacao: string;
  externo: boolean;
  instituicaoOrigem: string;
}

const opcoesTitulacao: SelectOption[] = [
  { value: 'ESPECIALISTA', label: 'Especialista' },
  { value: 'MESTRE', label: 'Mestre' },
  { value: 'DOUTOR', label: 'Doutor' },
];

const textoTitulacao: Record<Titulacao, string> = {
  ESPECIALISTA: 'Especialista',
  MESTRE: 'Mestre',
  DOUTOR: 'Doutor',
};

export default function Professores() {
  const [professores, setProfessores] = useState<ProfessorCompleto[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [erro, setErro] = useState<string>('');
  const [sucesso, setSucesso] = useState<string>('');

  const [modalAberto, setModalAberto] = useState<boolean>(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [editandoUsuarioId, setEditandoUsuarioId] = useState<number | null>(null);

  const [nome, setNome] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [senha, setSenha] = useState<string>('');
  const [siape, setSiape] = useState<string>('');
  const [titulacao, setTitulacao] = useState<string>('');
  const [areaAtuacao, setAreaAtuacao] = useState<string>('');
  const [externo, setExterno] = useState<boolean>(false);
  const [instituicaoOrigem, setInstituicaoOrigem] = useState<string>('PUC');

  const [erroNome, setErroNome] = useState<string>('');
  const [erroEmail, setErroEmail] = useState<string>('');
  const [erroSenha, setErroSenha] = useState<string>('');
  const [erroSiape, setErroSiape] = useState<string>('');
  const [erroTitulacao, setErroTitulacao] = useState<string>('');
  const [erroArea, setErroArea] = useState<string>('');
  const [erroInstituicao, setErroInstituicao] = useState<string>('');

  async function carregarDados() {
    try {
      setCarregando(true);
      setErro('');
      const [listaProfessores, listaUsuarios] = await Promise.all([
        professorService.listar(),
        usuarioService.listar(),
      ]);

      setUsuarios(listaUsuarios);

      const completos: ProfessorCompleto[] = listaProfessores.map((prof: Professor) => {
        const user = listaUsuarios.find((u) => u.id === prof.usuarioId);
        return {
          id: prof.id,
          usuarioId: prof.usuarioId,
          nome: user ? user.nome : 'Usuário não encontrado',
          email: user ? user.email : '-',
          siape: prof.siape,
          titulacao: prof.titulacao,
          areaAtuacao: prof.areaAtuacao,
          externo: prof.externo,
          instituicaoOrigem: prof.instituicaoOrigem,
        };
      });

      setProfessores(completos);
    } catch {
      setErro('Não foi possível carregar os professores.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, []);

  function limparErrosFormulario() {
    setErroNome('');
    setErroEmail('');
    setErroSenha('');
    setErroSiape('');
    setErroTitulacao('');
    setErroArea('');
    setErroInstituicao('');
  }

  function abrirModalNovo() {
    setEditandoId(null);
    setEditandoUsuarioId(null);
    setNome('');
    setEmail('');
    setSenha('');
    setSiape('');
    setTitulacao('');
    setAreaAtuacao('');
    setExterno(false);
    setInstituicaoOrigem('PUC');
    limparErrosFormulario();
    setModalAberto(true);
  }

  function abrirModalEditar(prof: ProfessorCompleto) {
    setEditandoId(prof.id);
    setEditandoUsuarioId(prof.usuarioId);
    setNome(prof.nome);
    setEmail(prof.email);
    setSenha('');
    setSiape(prof.siape);
    setTitulacao(prof.titulacao);
    setAreaAtuacao(prof.areaAtuacao);
    setExterno(prof.externo);
    setInstituicaoOrigem(prof.instituicaoOrigem);
    limparErrosFormulario();
    setModalAberto(true);
  }

  function fecharModal() {
    setModalAberto(false);
  }

  function handleChangeExterno(marcado: boolean) {
    setExterno(marcado);
    if (!marcado && !instituicaoOrigem.trim()) {
      setInstituicaoOrigem('PUC');
    } else if (marcado && instituicaoOrigem === 'PUC') {
      setInstituicaoOrigem('');
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    limparErrosFormulario();

    let valido = true;

    if (!nome.trim()) {
      setErroNome('Informe o nome do professor.');
      valido = false;
    }

    if (!email.trim() || !email.includes('@')) {
      setErroEmail('Informe um e-mail válido.');
      valido = false;
    } else {
      const emailDuplicado = usuarios.some(
        (u) =>
          u.email.toLowerCase() === email.trim().toLowerCase() &&
          u.id !== editandoUsuarioId
      );
      if (emailDuplicado) {
        setErroEmail('Já existe um usuário cadastrado com este e-mail.');
        valido = false;
      }
    }

    if (editandoId === null && !senha.trim()) {
      setErroSenha('Informe uma senha inicial para acesso.');
      valido = false;
    }

    if (!siape.trim()) {
      setErroSiape('Informe o código SIAPE ou registro.');
      valido = false;
    } else {
      const siapeDuplicado = professores.some(
        (p) =>
          p.siape.trim().toLowerCase() === siape.trim().toLowerCase() &&
          p.id !== editandoId
      );
      if (siapeDuplicado) {
        setErroSiape('Já existe um professor cadastrado com este SIAPE/registro.');
        valido = false;
      }
    }

    if (!titulacao) {
      setErroTitulacao('Selecione a titulação.');
      valido = false;
    }

    if (!areaAtuacao.trim()) {
      setErroArea('Informe a área de atuação.');
      valido = false;
    }

    if (!instituicaoOrigem.trim()) {
      setErroInstituicao('Informe a instituição de origem.');
      valido = false;
    }

    if (!valido) return;

    try {
      setSalvando(true);
      setErro('');
      setSucesso('');

      const emailNormalizado = email.trim().toLowerCase();

      if (editandoId !== null && editandoUsuarioId !== null) {
        const dadosUsuario: Partial<Usuario> = {
          nome: nome.trim(),
          email: emailNormalizado,
        };
        if (senha.trim()) {
          dadosUsuario.senha = senha;
        }

        await usuarioService.atualizar(editandoUsuarioId, dadosUsuario);
        await professorService.atualizar(editandoId, {
          siape: siape.trim(),
          titulacao: titulacao as Titulacao,
          areaAtuacao: areaAtuacao.trim(),
          externo,
          instituicaoOrigem: instituicaoOrigem.trim(),
        });

        setSucesso('Professor atualizado com sucesso.');
      } else {
        const novoUsuario: NovoUsuario = {
          nome: nome.trim(),
          email: emailNormalizado,
          senha: senha.trim(),
          perfil: 'PROFESSOR',
          ativo: true,
        };

        const usuarioCriado = await usuarioService.criar(novoUsuario);

        try {
          const novoProfessor: NovoProfessor = {
            usuarioId: usuarioCriado.id,
            siape: siape.trim(),
            titulacao: titulacao as Titulacao,
            areaAtuacao: areaAtuacao.trim(),
            externo,
            instituicaoOrigem: instituicaoOrigem.trim(),
          };

          await professorService.criar(novoProfessor);
        } catch (erroProfessor) {
          await usuarioService.excluir(usuarioCriado.id).catch(() => undefined);
          throw erroProfessor;
        }

        setSucesso('Professor cadastrado com sucesso.');
      }

      fecharModal();
      await carregarDados();
    } catch {
      setErro('Erro ao salvar o professor.');
    } finally {
      setSalvando(false);
    }
  }

  async function handleExcluir(prof: ProfessorCompleto) {
    const confirmou = window.confirm(
      `Deseja realmente excluir o professor "${prof.nome}"?`
    );
    if (!confirmou) return;

    try {
      setErro('');
      setSucesso('');
      await professorService.excluir(prof.id);
      await usuarioService.excluir(prof.usuarioId);
      setSucesso('Professor excluído com sucesso.');
      await carregarDados();
    }catch (e) {
      const detalhe = e instanceof Error ? e.message : 'Erro desconhecido';
      setErro(`Erro ao excluir o professor (${detalhe}).`);
    }
  }

  const colunas: TableColumn<ProfessorCompleto>[] = [
    {
      header: 'Professor',
      render: (p) => (
        <div>
          <div className="fw-medium">{p.nome}</div>
          <small className="text-muted">{p.email}</small>
        </div>
      ),
    },
    { header: 'SIAPE', accessor: 'siape' },
    {
      header: 'Titulação',
      render: (p) => textoTitulacao[p.titulacao],
    },
    { header: 'Área de atuação', accessor: 'areaAtuacao' },
    {
      header: 'Vínculo',
      render: (p) => (
        <div>
          <Badge variant={p.externo ? 'warning' : 'primary'}>
            {p.externo ? 'Externo' : 'Interno'}
          </Badge>
          <div className="small text-muted mt-1">{p.instituicaoOrigem}</div>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">Professores</h3>
          <p className="text-muted small mb-0">
            Cadastre docentes internos e avaliadores externos para as bancas
          </p>
        </div>
        <Button variant="primary" onClick={abrirModalNovo}>
          <i className="bi bi-plus-lg me-1" />
          Novo professor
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
            data={professores}
            emptyMessage="Nenhum professor cadastrado."
            renderActions={(prof) => (
              <div className="d-flex justify-content-end gap-2">
                <Button
                  variant="outline-primary"
                  size="sm"
                  onClick={() => abrirModalEditar(prof)}
                >
                  Editar
                </Button>
                <Button
                  variant="outline-danger"
                  size="sm"
                  onClick={() => handleExcluir(prof)}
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
        title={editandoId !== null ? 'Editar professor' : 'Novo professor'}
        onClose={fecharModal}
        size="lg"
      >
        <form onSubmit={handleSubmit} noValidate>
          <div className="row">
            <div className="col-md-6">
              <Input
                label="Nome completo"
                name="nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Ana Paula Silva"
                error={erroNome}
              />
            </div>
            <div className="col-md-6">
              <Input
                label="E-mail"
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Ex: anapaula@puc.com.br"
                error={erroEmail}
              />
            </div>
          </div>

          <div className="row">
            <div className="col-md-4">
              <Input
                label={editandoId !== null ? 'Nova senha (opcional)' : 'Senha inicial'}
                name="senha"
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder={editandoId !== null ? 'Deixe em branco para manter' : 'Ex: 123'}
                error={erroSenha}
              />
            </div>
            <div className="col-md-4">
              <Input
                label="SIAPE / Registro"
                name="siape"
                value={siape}
                onChange={(e) => setSiape(e.target.value)}
                placeholder="Ex: 1004"
                error={erroSiape}
              />
            </div>
            <div className="col-md-4">
              <Select
                label="Titulação"
                name="titulacao"
                value={titulacao}
                onChange={(e) => setTitulacao(e.target.value)}
                options={opcoesTitulacao}
                error={erroTitulacao}
              />
            </div>
          </div>

          <div className="row">
            <div className="col-md-6">
              <Input
                label="Área de atuação"
                name="areaAtuacao"
                value={areaAtuacao}
                onChange={(e) => setAreaAtuacao(e.target.value)}
                placeholder="Ex: Redes de Computadores"
                error={erroArea}
              />
            </div>
            <div className="col-md-6">
              <Input
                label="Instituição de origem"
                name="instituicaoOrigem"
                value={instituicaoOrigem}
                onChange={(e) => setInstituicaoOrigem(e.target.value)}
                placeholder="Ex: PUC ou UFG"
                error={erroInstituicao}
              />
            </div>
          </div>

          <div className="form-check mb-4">
            <input
              id="externo"
              type="checkbox"
              className="form-check-input"
              checked={externo}
              onChange={(e) => handleChangeExterno(e.target.checked)}
            />
            <label htmlFor="externo" className="form-check-label">
              Avaliador externo (de outra instituição)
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