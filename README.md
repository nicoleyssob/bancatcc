# BancaTCC

Projeto desenvolvido para a disciplina de Tecnologia e Construção de Software (N2). O sistema gerencia o encerramento de TCCs, incluindo cadastros básicos, envio e revisão de PDFs, agendamento de bancas com verificação de conflito de sala e lançamento de notas com cálculo automático do resultado.

## Integrantes

- Nicole Gomes C. Yssob

## Tecnologias usadas

- React e TypeScript
- Vite
- React Router DOM
- Bootstrap 5 e Bootstrap Icons
- JSON Server

## Organização das pastas

- `db.json`: arquivo de dados usado pelo JSON Server
- `src/models`: interfaces TypeScript e funções de regra de negócio (cálculo de nota/resultado e verificação de conflito de sala)
- `src/services`: comunicação com a API do JSON Server usando `fetch`
- `src/components`: componentes reutilizáveis de interface feitos com Bootstrap
- `src/pages`: telas do sistema divididas por fluxo e perfil
- `src/routes`: configuração centralizada das rotas da aplicação (`AppRoutes.tsx`)

## Como rodar o projeto

1. Instale as dependências:

```bash
npm install
```

2. Em um terminal, inicie o JSON Server na porta 3001:

```bash
npm run api
```

3. Em outro terminal, inicie a aplicação React:

```bash
npm run dev
```

4. Abra no navegador o endereço mostrado no terminal (normalmente `http://localhost:5173`).

Para conferir o TypeScript e gerar o build:

```bash
npm run build
```

## Usuário inicial

O banco de dados (`db.json`) inicia em branco, contendo apenas o único coordenador cadastrado no sistema. Alunos e professores podem se cadastrar pela própria tela de login ou pelo painel do coordenador.

| Perfil | Nome | E-mail | Senha |
| :--- | :--- | :--- | :--- |
| Coordenador | Helena Costa | `helenacosta@puc.com.br` | `123` |

## Requisitos implementados

- **RF01:** Login com validação de e-mail e senha, autocadastro para `ALUNO` e `PROFESSOR`, regra de coordenador único e redirecionamento por perfil (`ALUNO`, `PROFESSOR` e `COORDENADOR`).
- **RF02:** Cadastro, edição e exclusão de salas.
- **RF03:** Cadastro, edição e exclusão de períodos letivos com datas de agendamento e prazos.
- **RF04:** Cadastro, edição e exclusão de professores (internos e externos) e alunos pelo coordenador.
- **RF05:** Painel do aluno com cadastro e edição dos dados do TCC.
- **RF06 e RF07:** Envio de arquivo PDF com validação de tipo (`application/pdf`) e tamanho máximo de 20 MB.
- **RF08:** Histórico de versões de PDFs enviados.
- **RF09:** Aprovação e rejeição de PDFs pelo orientador, mudando o TCC para `APTO_BANCA` quando aprova uma versão `PRE_BANCA`.
- **RF10:** Solicitação de banca para TCCs com status `APTO_BANCA`.
- **RF11:** Verificação e bloqueio de conflito de horário na mesma sala.
- **RF12:** Agenda de bancas do coordenador com filtro por status, confirmação, reagendamento e cancelamento.
- **RF13:** Registro de nota (0 a 10), parecer e indicação de correções pelos membros da banca.
- **RF14:** Cálculo automático da média dos titulares e definição do resultado (`APROVADO`, `APROVADO_COM_RESSALVAS` ou `REPROVADO`).
- **RF15:** Cadastro de disponibilidade dos professores e filtro de horários livres em comum na solicitação de banca.
- **RF16:** Geração de ata imprimível da banca com membros, notas, pareceres, resultado e assinaturas.