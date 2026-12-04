# BancaTCC

Aplicação web desenvolvida em React, TypeScript e Bootstrap 5, com backend simulado via JSON Server, pra gerenciamento de entregas de TCC, agendamento de bancas examinadoras e registro de avaliações.

## Integrante

- [Nicole Gomes C. Yssob]

## Tecnologias utilizadas

- React 19 + TypeScript (modo `strict`)
- Vite
- React Router DOM
- Bootstrap 5 + Bootstrap Icons
- JSON Server 0.17.4

## Estrutura do projeto

```text
bancatcc/
├── db.json              # Base de dados simulada do JSON Server
├── package.json
└── src/
    ├── components/      # Componentes reutilizáveis de interface (Bootstrap 5)
    ├── models/          # Interfaces TypeScript e regras puras de negócio
    ├── pages/           # Telas da aplicação por fluxo e perfil
    └── services/        # Comunicação HTTP tipada com a API REST
```

## Como instalar e executar

1. Instale as dependências do projeto:

```bash
npm install
```

2. Em um primeiro terminal, inicie a API simulada (porta `3001`):

```bash
npm run api
```

3. Em um segundo terminal, inicie a aplicação React:

```bash
npm run dev
```

4. Acesse no navegador o endereço exibido no terminal (geralmente `http://localhost:5173`).

Para validar a tipagem e gerar o build de produção:

```bash
npm run build
```

## Usuários de teste

Todos os usuários cadastrados inicialmente utilizam a senha **`123`**:

| Perfil | Nome | E-mail | Senha |
| :--- | :--- | :--- | :--- |
| Aluno | Nicole Gomes | `nicolegomes@puc.com.br` | `123` |
| Aluno | Joao Marcello | `joaomarcello@puc.com.br` | `123` |
| Professor | Carlos Lima | `carloslima@puc.com.br` | `123` |
| Professor | Marina Souza | `marinasouza@puc.com.br` | `123` |
| Professor | Roberto Alves | `robertoalves@puc.com.br` | `123` |
| Professor (Externo) | Fernanda Mendes | `fernandamendes@puc.com.br` | `123` |
| Coordenador | Helena Costa | `helenacosta@puc.com.br` | `123` |

## Requisitos implementados

- **RF01** — Autenticação por e-mail e senha com redirecionamento e menu conforme o perfil (`ALUNO`, `PROFESSOR`, `COORDENADOR`).
- **RF02** — CRUD completo de salas (nome, bloco, capacidade e projetor).
- **RF03** — CRUD completo de períodos letivos (janela de agendamento e prazos de entrega).
- **RF04** — CRUD completo de professores (titulação, área de atuação, vínculo interno/externo e instituição).
- **RF05** — Painel do aluno com cadastro e edição de TCC (título, resumo, palavras-chave, orientador e coorientador opcional).
- **RF06 / RF07** — Envio de PDF com validação obrigatória de formato (`application/pdf`) e limite máximo de 20 MB.
- **RF08** — Histórico versionado de arquivos enviados, visível para aluno e orientador.
- **RF09** — Aprovação e rejeição de PDFs pelo orientador, alterando automaticamente o status do TCC para `APTO_BANCA` ao aprovar um arquivo `PRE_BANCA`.
- **RF10** — Solicitação de agendamento de banca liberada para TCCs com status `APTO_BANCA`, com escolha de membros, data/hora, modalidade e sala ou link remoto.
- **RF11** — Bloqueio de conflito de horário na mesma sala (na solicitação e no reagendamento).
- **RF12** — Agenda de bancas do coordenador com filtro por status e ações de confirmar, reagendar e cancelar.
- **RF13** — Registro de nota (0 a 10), parecer e indicação de correções pelos membros da banca.
- **RF14** — Cálculo automático da nota final (média dos membros titulares) e definição do resultado (`APROVADO`, `APROVADO_COM_RESSALVAS` ou `REPROVADO`).