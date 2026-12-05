import { useEffect, useState, type FormEvent } from 'react';
import type { Aluno, NovoAluno } from '../models/Aluno';
import type { NovoUsuario, Usuario } from '../models/Usuario';
import { alunoService } from '../services/alunoService';
import { usuarioService } from '../services/usuarioService';
import Card from '../components/Card';
import Table, { type TableColumn } from '../components/Table';
import Button from '../components/Button';
import Input from '../components/Input';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import Alert from '../components/Alert';

interface AlunoCompleto {
  id: number;
  usuarioId: number;
  nome: string;
  email: string;
  matricula: string;
  ativo: boolean;
}

export default function Alunos() {
  const [alunos, setAlunos] = useState<AlunoCompleto[]>([]);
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
  const [matricula, setMatricula] = useState<string>('');

  const [erroNome, setErroNome] = useState<string>('');
  const [erroEmail, setErroEmail] = useState<string>('');
  const [erroSenha, setErroSenha] = useState<string>('');
  const [erroMatricula, setErroMatricula] = useState<string>('');

  async function carregarDados(mostrarCarregando = true) {
    try {
      if (mostrarCarregando) {
        setCarregando(true);
        setErro('');
      }
      const [listaAlunos, listaUsuarios] = await Promise.all([
        alunoService.listar(),
        usuarioService.listar(),
      ]);

      setUsuarios(listaUsuarios);

      const completos: AlunoCompleto[] = listaAlunos.map((aluno: Aluno) => {
        const user = listaUsuarios.find((u) => u.id === aluno.usuarioId);
        return {
          id: aluno.id,
          usuarioId: aluno.usuarioId,
          nome: user ? user.nome : 'Usuário não encontrado',
          email: user ? user.email : '-',
          matricula: aluno.matricula,
          ativo: user ? user.ativo : false,
        };
      });

      setAlunos(completos);
    } catch {
      setErro('Não foi possível carregar os alunos.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    let ativo = true;
    Promise.all([alunoService.listar(), usuarioService.listar()])
      .then(([listaAlunos, listaUsuarios]) => {
        if (!ativo) return;
        setUsuarios(listaUsuarios);
        const completos: AlunoCompleto[] = listaAlunos.map((aluno: Aluno) => {
          const user = listaUsuarios.find((u) => u.id === aluno.usuarioId);
          return {
            id: aluno.id,
            usuarioId: aluno.usuarioId,
            nome: user ? user.nome : 'Usuário não encontrado',
            email: user ? user.email : '-',
            matricula: aluno.matricula,
            ativo: user ? user.ativo : false,
          };
        });
        setAlunos(completos);
      })
      .catch(() => {
        if (!ativo) return;
        setErro('Não foi possível carregar os alunos.');
      })
      .finally(() => {
        if (!ativo) return;
        setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  function limparErrosFormulario() {
    setErroNome('');
    setErroEmail('');
    setErroSenha('');
    setErroMatricula('');
  }

  function abrirModalNovo() {
    setEditandoId(null);
    setEditandoUsuarioId(null);
    setNome('');
    setEmail('');
    setSenha('');
    setMatricula('');
    limparErrosFormulario();
    setModalAberto(true);
  }

  function abrirModalEditar(aluno: AlunoCompleto) {
    setEditandoId(aluno.id);
    setEditandoUsuarioId(aluno.usuarioId);
    setNome(aluno.nome);
    setEmail(aluno.email);
    setSenha('');
    setMatricula(aluno.matricula);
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
      setErroNome('Informe o nome do aluno.');
      valido = false;
    }

    const emailNormalizado = email.trim().toLowerCase();
    if (!emailNormalizado || !emailNormalizado.includes('@')) {
      setErroEmail('Informe um e-mail válido.');
      valido = false;
    } else {
      const emailDuplicado = usuarios.some(
        (u) =>
          u.email.toLowerCase() === emailNormalizado &&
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

    if (!matricula.trim()) {
      setErroMatricula('Informe a matrícula do aluno.');
      valido = false;
    } else {
      const matriculaDuplicada = alunos.some(
        (a) =>
          a.matricula.trim().toLowerCase() === matricula.trim().toLowerCase() &&
          a.id !== editandoId
      );
      if (matriculaDuplicada) {
        setErroMatricula('Já existe um aluno cadastrado com esta matrícula.');
        valido = false;
      }
    }

    if (!valido) return;

    try {
      setSalvando(true);
      setErro('');
      setSucesso('');

      if (editandoId !== null && editandoUsuarioId !== null) {
        const dadosUsuario: Partial<Usuario> = {
          nome: nome.trim(),
          email: emailNormalizado,
        };
        if (senha.trim()) {
          dadosUsuario.senha = senha.trim();
        }

        await usuarioService.atualizar(editandoUsuarioId, dadosUsuario);
        await alunoService.atualizar(editandoId, {
          matricula: matricula.trim(),
        });

        setSucesso('Aluno atualizado com sucesso.');
      } else {
        const novoUsuario: NovoUsuario = {
          nome: nome.trim(),
          email: emailNormalizado,
          senha: senha.trim(),
          perfil: 'ALUNO',
          ativo: true,
        };

        const usuarioCriado = await usuarioService.criar(novoUsuario);

        try {
          const novoAluno: NovoAluno = {
            usuarioId: usuarioCriado.id,
            cursoId: 1,
            matricula: matricula.trim(),
          };
          await alunoService.criar(novoAluno);
        } catch (erroAluno) {
          await usuarioService.excluir(usuarioCriado.id).catch(() => undefined);
          throw erroAluno;
        }

        setSucesso('Aluno cadastrado com sucesso.');
      }

      fecharModal();
      await carregarDados();
    } catch {
      setErro('Erro ao salvar o aluno.');
    } finally {
      setSalvando(false);
    }
  }

  async function handleExcluir(aluno: AlunoCompleto) {
    const confirmou = window.confirm(
      `Deseja realmente excluir o aluno "${aluno.nome}"?`
    );
    if (!confirmou) return;

    try {
      setErro('');
      setSucesso('');
      await alunoService.excluir(aluno.id);
      await usuarioService.excluir(aluno.usuarioId);
      setSucesso('Aluno excluído com sucesso.');
      await carregarDados();
    } catch (e) {
      const detalhe = e instanceof Error ? e.message : 'Erro desconhecido';
      setErro(`Erro ao excluir o aluno (${detalhe}).`);
    }
  }

  const colunas: TableColumn<AlunoCompleto>[] = [
    {
      header: 'Aluno',
      render: (a) => (
        <div>
          <div className="fw-medium">{a.nome}</div>
          <small className="text-muted">{a.email}</small>
        </div>
      ),
    },
    { header: 'Matrícula', accessor: 'matricula' },
    {
      header: 'Status',
      render: (a) => (
        <Badge variant={a.ativo ? 'success' : 'secondary'}>
          {a.ativo ? 'Ativo' : 'Inativo'}
        </Badge>
      ),
    },
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">Alunos</h3>
          <p className="text-muted small mb-0">
            Cadastre e gerencie os alunos aptos a submeter seus TCCs
          </p>
        </div>
        <Button variant="primary" onClick={abrirModalNovo}>
          <i className="bi bi-plus-lg me-1" />
          Novo aluno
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
            data={alunos}
            emptyMessage="Nenhum aluno cadastrado."
            renderActions={(aluno) => (
              <div className="d-flex justify-content-end gap-2">
                <Button
                  variant="outline-primary"
                  size="sm"
                  onClick={() => abrirModalEditar(aluno)}
                >
                  Editar
                </Button>
                <Button
                  variant="outline-danger"
                  size="sm"
                  onClick={() => handleExcluir(aluno)}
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
        title={editandoId !== null ? 'Editar aluno' : 'Novo aluno'}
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
                placeholder="Ex: Maria Oliveira"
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
                placeholder="Ex: maria@puc.com.br"
                error={erroEmail}
              />
            </div>
          </div>

          <div className="row">
            <div className="col-md-6">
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
            <div className="col-md-6">
              <Input
                label="Matrícula"
                name="matricula"
                value={matricula}
                onChange={(e) => setMatricula(e.target.value)}
                placeholder="Ex: 20260101"
                error={erroMatricula}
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
