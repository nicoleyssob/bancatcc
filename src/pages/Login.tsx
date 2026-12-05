import { useState, type FormEvent } from 'react';
import type { NovoUsuario, Usuario } from '../models/Usuario';
import type { NovoAluno } from '../models/Aluno';
import type { NovoProfessor, Titulacao } from '../models/Professor';
import { usuarioService } from '../services/usuarioService';
import { alunoService } from '../services/alunoService';
import { professorService } from '../services/professorService';
import Input from '../components/Input';
import Select, { type SelectOption } from '../components/Select';
import Button from '../components/Button';
import Alert from '../components/Alert';

interface LoginProps {
  onLogin: (usuario: Usuario) => void;
}

type ModoTela = 'LOGIN' | 'CADASTRO';
type PerfilCadastro = 'ALUNO' | 'PROFESSOR';

const opcoesTitulacao: SelectOption[] = [
  { value: 'ESPECIALISTA', label: 'Especialista' },
  { value: 'MESTRE', label: 'Mestre' },
  { value: 'DOUTOR', label: 'Doutor' },
];

export default function Login({ onLogin }: LoginProps) {
  const [modo, setModo] = useState<ModoTela>('LOGIN');
  const [perfilCadastro, setPerfilCadastro] = useState<PerfilCadastro>('ALUNO');

  // Campos de login
  const [email, setEmail] = useState<string>('');
  const [senha, setSenha] = useState<string>('');
  const [erroEmail, setErroEmail] = useState<string>('');
  const [erroSenha, setErroSenha] = useState<string>('');

  // Campos de cadastro
  const [nomeCadastro, setNomeCadastro] = useState<string>('');
  const [emailCadastro, setEmailCadastro] = useState<string>('');
  const [senhaCadastro, setSenhaCadastro] = useState<string>('');
  const [confirmarSenha, setConfirmarSenha] = useState<string>('');

  // Campos específicos de aluno
  const [matricula, setMatricula] = useState<string>('');

  // Campos específicos de professor
  const [siape, setSiape] = useState<string>('');
  const [titulacao, setTitulacao] = useState<string>('');
  const [areaAtuacao, setAreaAtuacao] = useState<string>('');
  const [externo, setExterno] = useState<boolean>(false);
  const [instituicaoOrigem, setInstituicaoOrigem] = useState<string>('PUC');

  // Erros do formulário de cadastro
  const [erroNomeCadastro, setErroNomeCadastro] = useState<string>('');
  const [erroEmailCadastro, setErroEmailCadastro] = useState<string>('');
  const [erroSenhaCadastro, setErroSenhaCadastro] = useState<string>('');
  const [erroConfirmarSenha, setErroConfirmarSenha] = useState<string>('');
  const [erroMatricula, setErroMatricula] = useState<string>('');
  const [erroSiape, setErroSiape] = useState<string>('');
  const [erroTitulacao, setErroTitulacao] = useState<string>('');
  const [erroAreaAtuacao, setErroAreaAtuacao] = useState<string>('');
  const [erroInstituicao, setErroInstituicao] = useState<string>('');

  const [erroGeral, setErroGeral] = useState<string>('');
  const [sucessoGeral, setSucessoGeral] = useState<string>('');
  const [carregando, setCarregando] = useState<boolean>(false);

  function limparErrosCadastro() {
    setErroNomeCadastro('');
    setErroEmailCadastro('');
    setErroSenhaCadastro('');
    setErroConfirmarSenha('');
    setErroMatricula('');
    setErroSiape('');
    setErroTitulacao('');
    setErroAreaAtuacao('');
    setErroInstituicao('');
  }

  function limparCamposCadastro() {
    setNomeCadastro('');
    setEmailCadastro('');
    setSenhaCadastro('');
    setConfirmarSenha('');
    setMatricula('');
    setSiape('');
    setTitulacao('');
    setAreaAtuacao('');
    setExterno(false);
    setInstituicaoOrigem('PUC');
    limparErrosCadastro();
  }

  function abrirCadastro(perfil: PerfilCadastro) {
    setPerfilCadastro(perfil);
    setModo('CADASTRO');
    setErroGeral('');
    setSucessoGeral('');
    limparErrosCadastro();
  }

  function voltarParaLogin() {
    setModo('LOGIN');
    setErroGeral('');
    setErroEmail('');
    setErroSenha('');
  }

  function trocarPerfilCadastro(perfil: PerfilCadastro) {
    setPerfilCadastro(perfil);
    setErroGeral('');
    limparErrosCadastro();
  }

  function handleChangeExterno(marcado: boolean) {
    setExterno(marcado);
    if (!marcado && !instituicaoOrigem.trim()) {
      setInstituicaoOrigem('PUC');
    } else if (marcado && instituicaoOrigem === 'PUC') {
      setInstituicaoOrigem('');
    }
  }

  async function handleSubmitLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErroEmail('');
    setErroSenha('');
    setErroGeral('');
    setSucessoGeral('');

    let valido = true;

    if (!email.trim()) {
      setErroEmail('Informe o e-mail.');
      valido = false;
    }

    if (!senha.trim()) {
      setErroSenha('Informe a senha.');
      valido = false;
    }

    if (!valido) return;

    try {
      setCarregando(true);
      const emailLimpo = email.trim();
      let usuarios = await usuarioService.buscarPorEmailESenha(emailLimpo, senha);

      if (usuarios.length === 0 && emailLimpo !== emailLimpo.toLowerCase()) {
        usuarios = await usuarioService.buscarPorEmailESenha(emailLimpo.toLowerCase(), senha);
      }

      if (usuarios.length === 0 || !usuarios[0].ativo) {
        setErroGeral('E-mail ou senha inválidos.');
        return;
      }

      onLogin(usuarios[0]);
    } catch {
      setErroGeral('Erro ao conectar com o servidor. Confira se o JSON Server está ligado.');
    } finally {
      setCarregando(false);
    }
  }

  async function handleSubmitCadastro(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    limparErrosCadastro();
    setErroGeral('');
    setSucessoGeral('');

    let valido = true;

    if (!nomeCadastro.trim()) {
      setErroNomeCadastro('Informe seu nome completo.');
      valido = false;
    }

    const emailNormalizado = emailCadastro.trim().toLowerCase();
    if (!emailNormalizado || !emailNormalizado.includes('@')) {
      setErroEmailCadastro('Informe um e-mail válido.');
      valido = false;
    }

    if (!senhaCadastro.trim()) {
      setErroSenhaCadastro('Informe uma senha.');
      valido = false;
    }

    if (!confirmarSenha.trim()) {
      setErroConfirmarSenha('Confirme sua senha.');
      valido = false;
    } else if (senhaCadastro !== confirmarSenha) {
      setErroConfirmarSenha('As senhas não conferem.');
      valido = false;
    }

    if (perfilCadastro === 'ALUNO') {
      if (!matricula.trim()) {
        setErroMatricula('Informe sua matrícula.');
        valido = false;
      }
    } else {
      if (!siape.trim()) {
        setErroSiape('Informe o código SIAPE ou registro.');
        valido = false;
      }

      if (!titulacao) {
        setErroTitulacao('Selecione a titulação.');
        valido = false;
      }

      if (!areaAtuacao.trim()) {
        setErroAreaAtuacao('Informe a área de atuação.');
        valido = false;
      }

      if (!instituicaoOrigem.trim()) {
        setErroInstituicao('Informe a instituição de origem.');
        valido = false;
      }
    }

    if (!valido) return;

    try {
      setCarregando(true);

      const listaUsuarios = await usuarioService.listar();
      const emailDuplicado = listaUsuarios.some(
        (u) => u.email.toLowerCase() === emailNormalizado
      );
      if (emailDuplicado) {
        setErroEmailCadastro('Já existe um usuário cadastrado com este e-mail.');
        return;
      }

      if (perfilCadastro === 'ALUNO') {
        const listaAlunos = await alunoService.listar();
        const matriculaDuplicada = listaAlunos.some(
          (a) => a.matricula.trim().toLowerCase() === matricula.trim().toLowerCase()
        );
        if (matriculaDuplicada) {
          setErroMatricula('Já existe um aluno cadastrado com esta matrícula.');
          return;
        }
      } else {
        const listaProfessores = await professorService.listar();
        const siapeDuplicado = listaProfessores.some(
          (p) => p.siape.trim().toLowerCase() === siape.trim().toLowerCase()
        );
        if (siapeDuplicado) {
          setErroSiape('Já existe um professor cadastrado com este SIAPE/registro.');
          return;
        }
      }

      const novoUsuario: NovoUsuario = {
        nome: nomeCadastro.trim(),
        email: emailNormalizado,
        senha: senhaCadastro.trim(),
        perfil: perfilCadastro,
        ativo: true,
      };

      const usuarioCriado = await usuarioService.criar(novoUsuario);

      try {
        if (perfilCadastro === 'ALUNO') {
          const novoAluno: NovoAluno = {
            usuarioId: usuarioCriado.id,
            cursoId: 1,
            matricula: matricula.trim(),
          };
          await alunoService.criar(novoAluno);
        } else {
          const novoProfessor: NovoProfessor = {
            usuarioId: usuarioCriado.id,
            siape: siape.trim(),
            titulacao: titulacao as Titulacao,
            areaAtuacao: areaAtuacao.trim(),
            externo,
            instituicaoOrigem: instituicaoOrigem.trim(),
          };
          await professorService.criar(novoProfessor);
        }
      } catch (erroRegistro) {
        await usuarioService.excluir(usuarioCriado.id).catch(() => undefined);
        throw erroRegistro;
      }

      const tipoTexto = perfilCadastro === 'ALUNO' ? 'aluno' : 'professor';
      setEmail(emailNormalizado);
      setSenha('');
      limparCamposCadastro();
      setModo('LOGIN');
      setSucessoGeral(
        `Cadastro de ${tipoTexto} realizado com sucesso! Faça login para continuar.`
      );
    } catch (err) {
      const detalhe = err instanceof Error ? err.message : '';
      setErroGeral(
        detalhe && detalhe.includes('coordenador')
          ? detalhe
          : 'Erro ao realizar o cadastro. Confira se o JSON Server está ligado.'
      );
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="container min-vh-100 py-4 d-flex align-items-center justify-content-center">
      <div
        className="card border overflow-hidden w-100"
        style={{ maxWidth: modo === 'LOGIN' ? 820 : 940 }}
      >
        <div className="row g-0">
          <div className="col-md-5 painel-login d-none d-md-flex flex-column justify-content-between p-4 p-lg-5">
            <div>
              <div className="d-flex align-items-center gap-2 mb-4">
                <div className="sidebar-logo-box">
                  <i className="bi bi-mortarboard-fill fs-4" />
                </div>
                <span className="fs-4 fw-bold">BancaTCC</span>
              </div>

              <h4 className="fw-bold mb-2">
                Gestão de TCC e bancas acadêmicas
              </h4>
              <p className="small opacity-75 mb-4">
                Acompanhe entregas, agende horários de defesa e registre as avaliações em um só lugar.
              </p>

              <ul className="list-unstyled d-flex flex-column gap-3 small mb-0">
                <li className="d-flex align-items-center gap-2">
                  <i className="bi bi-file-earmark-pdf fs-5" />
                  <span>Envio e revisão de versões em PDF</span>
                </li>
                <li className="d-flex align-items-center gap-2">
                  <i className="bi bi-calendar-check fs-5" />
                  <span>Agendamento sem conflito de sala</span>
                </li>
                <li className="d-flex align-items-center gap-2">
                  <i className="bi bi-clipboard-check fs-5" />
                  <span>Lançamento de notas e geração da ata</span>
                </li>
              </ul>
            </div>

            <div className="small opacity-75 pt-4">
              Sistema acadêmico
            </div>
          </div>

          <div className="col-md-7">
            <div className="card-body p-4 p-lg-5">
              <div className="mb-4">
                <div className="d-flex align-items-center gap-2 d-md-none mb-2">
                  <i className="bi bi-mortarboard-fill fs-2 text-primary" />
                  <h3 className="fw-bold mb-0">BancaTCC</h3>
                </div>
                <h4 className="fw-bold mb-1">
                  {modo === 'LOGIN' ? 'Entrar no sistema' : 'Criar nova conta'}
                </h4>
                <p className="text-muted small mb-0">
                  {modo === 'LOGIN'
                    ? 'Informe seu e-mail e senha para acessar'
                    : 'Cadastre-se como aluno ou professor'}
                </p>
              </div>

              {erroGeral && (
                <Alert variant="danger" onClose={() => setErroGeral('')}>
                  {erroGeral}
                </Alert>
              )}

              {sucessoGeral && (
                <Alert variant="success" onClose={() => setSucessoGeral('')}>
                  {sucessoGeral}
                </Alert>
              )}

              {modo === 'LOGIN' ? (
                <>
                  <form onSubmit={handleSubmitLogin} noValidate>
                    <Input
                      label="E-mail"
                      name="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nome@puc.com.br"
                      error={erroEmail}
                    />

                    <Input
                      label="Senha"
                      name="senha"
                      type="password"
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      placeholder="Digite sua senha"
                      error={erroSenha}
                    />

                    <Button
                      type="submit"
                      variant="primary"
                      className="w-100 mt-2"
                      disabled={carregando}
                    >
                      {carregando ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" />
                          Entrando...
                        </>
                      ) : (
                        'Entrar'
                      )}
                    </Button>
                  </form>

                  <hr className="my-4" />

                  <div className="text-center">
                    <p className="text-muted small mb-2">
                      Não tem conta? Cadastre-se agora:
                    </p>
                    <div className="d-grid gap-2 d-sm-flex justify-content-sm-center">
                      <Button
                        type="button"
                        variant="outline-primary"
                        size="sm"
                        className="flex-fill"
                        onClick={() => abrirCadastro('ALUNO')}
                      >
                        <i className="bi bi-mortarboard me-1" />
                        Cadastrar como Aluno
                      </Button>
                      <Button
                        type="button"
                        variant="outline-primary"
                        size="sm"
                        className="flex-fill"
                        onClick={() => abrirCadastro('PROFESSOR')}
                      >
                        <i className="bi bi-person-badge me-1" />
                        Cadastrar como Professor
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="btn-group w-100 mb-4" role="group" aria-label="Tipo de cadastro">
                    <button
                      type="button"
                      className={`btn ${
                        perfilCadastro === 'ALUNO' ? 'btn-primary' : 'btn-outline-primary'
                      }`}
                      onClick={() => trocarPerfilCadastro('ALUNO')}
                    >
                      <i className="bi bi-mortarboard me-1" />
                      Sou Aluno
                    </button>
                    <button
                      type="button"
                      className={`btn ${
                        perfilCadastro === 'PROFESSOR' ? 'btn-primary' : 'btn-outline-primary'
                      }`}
                      onClick={() => trocarPerfilCadastro('PROFESSOR')}
                    >
                      <i className="bi bi-person-badge me-1" />
                      Sou Professor
                    </button>
                  </div>

                  <form onSubmit={handleSubmitCadastro} noValidate>
                    <div className="row">
                      <div className="col-md-6">
                        <Input
                          label="Nome completo"
                          name="nomeCadastro"
                          value={nomeCadastro}
                          onChange={(e) => setNomeCadastro(e.target.value)}
                          placeholder="Ex: Maria Oliveira"
                          error={erroNomeCadastro}
                        />
                      </div>
                      <div className="col-md-6">
                        <Input
                          label="E-mail"
                          name="emailCadastro"
                          type="email"
                          value={emailCadastro}
                          onChange={(e) => setEmailCadastro(e.target.value)}
                          placeholder="nome@puc.com.br"
                          error={erroEmailCadastro}
                        />
                      </div>
                    </div>

                    <div className="row">
                      <div className="col-md-6">
                        <Input
                          label="Senha"
                          name="senhaCadastro"
                          type="password"
                          value={senhaCadastro}
                          onChange={(e) => setSenhaCadastro(e.target.value)}
                          placeholder="Crie uma senha"
                          error={erroSenhaCadastro}
                        />
                      </div>
                      <div className="col-md-6">
                        <Input
                          label="Confirmar senha"
                          name="confirmarSenha"
                          type="password"
                          value={confirmarSenha}
                          onChange={(e) => setConfirmarSenha(e.target.value)}
                          placeholder="Repita a senha"
                          error={erroConfirmarSenha}
                        />
                      </div>
                    </div>

                    {perfilCadastro === 'ALUNO' ? (
                      <Input
                        label="Matrícula"
                        name="matricula"
                        value={matricula}
                        onChange={(e) => setMatricula(e.target.value)}
                        placeholder="Ex: 20260101"
                        error={erroMatricula}
                      />
                    ) : (
                      <>
                        <div className="row">
                          <div className="col-md-6">
                            <Input
                              label="SIAPE / Registro"
                              name="siape"
                              value={siape}
                              onChange={(e) => setSiape(e.target.value)}
                              placeholder="Ex: 1004"
                              error={erroSiape}
                            />
                          </div>
                          <div className="col-md-6">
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
                              placeholder="Ex: Engenharia de Software"
                              error={erroAreaAtuacao}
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

                        <div className="form-check mb-3">
                          <input
                            id="externoCadastro"
                            type="checkbox"
                            className="form-check-input"
                            checked={externo}
                            onChange={(e) => handleChangeExterno(e.target.checked)}
                          />
                          <label htmlFor="externoCadastro" className="form-check-label">
                            Avaliador externo (de outra instituição)
                          </label>
                        </div>
                      </>
                    )}

                    <Button
                      type="submit"
                      variant="primary"
                      className="w-100 mt-2"
                      disabled={carregando}
                    >
                      {carregando ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" />
                          Cadastrando...
                        </>
                      ) : perfilCadastro === 'ALUNO' ? (
                        'Cadastrar como Aluno'
                      ) : (
                        'Cadastrar como Professor'
                      )}
                    </Button>
                  </form>

                  <div className="text-center mt-3">
                    <button
                      type="button"
                      className="btn btn-link btn-sm text-decoration-none"
                      onClick={voltarParaLogin}
                    >
                      <i className="bi bi-arrow-left me-1" />
                      Já tenho conta — voltar para o login
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
