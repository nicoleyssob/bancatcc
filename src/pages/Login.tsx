import { useState, type FormEvent } from 'react';
import type { Usuario } from '../models/Usuario';
import { usuarioService } from '../services/usuarioService';
import Input from '../components/Input';
import Button from '../components/Button';
import Alert from '../components/Alert';

interface LoginProps {
  onLogin: (usuario: Usuario) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState<string>('');
  const [senha, setSenha] = useState<string>('');
  const [erroEmail, setErroEmail] = useState<string>('');
  const [erroSenha, setErroSenha] = useState<string>('');
  const [erroGeral, setErroGeral] = useState<string>('');
  const [carregando, setCarregando] = useState<boolean>(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErroEmail('');
    setErroSenha('');
    setErroGeral('');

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
      const usuarios = await usuarioService.buscarPorEmailESenha(email.trim(), senha);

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

  return (
    <div className="container vh-100 d-flex align-items-center justify-content-center bg-white">
      <div className="card shadow-sm border w-100" style={{ maxWidth: 400 }}>
        <div className="card-body p-4">
          <div className="text-center mb-4">
            <i className="bi bi-mortarboard-fill fs-1 text-primary" />
            <h3 className="fw-bold mt-2 mb-1">BancaTCC</h3>
            <p className="text-muted small mb-0">
              Sistema de agendamento de bancas de TCC
            </p>
          </div>

          {erroGeral && (
            <Alert variant="danger" onClose={() => setErroGeral('')}>
              {erroGeral}
            </Alert>
          )}

          <form onSubmit={handleSubmit} noValidate>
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
        </div>
      </div>
    </div>
  );
}