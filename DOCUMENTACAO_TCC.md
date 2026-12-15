# Documentação Técnica Completa — FinanControl (TCC)

> **Sistema de Controle Financeiro Pessoal e Familiar**  
> Documentação estruturada para apresentação e defesa perante a banca avaliadora do Trabalho de Conclusão de Curso (TCC).

---

## 1. Visão Geral do Projeto

O **FinanControl** é uma aplicação web *full-stack* voltada para a gestão financeira pessoal e familiar. O sistema permite que usuários registrem receitas e despesas, gerenciem múltiplas carteiras, acompanhem metas financeiras, definam limites de orçamento por categoria (com alertas automáticos em tempo real na interface), importem planilhas Excel em lote, exportem relatórios em PDF e compartilhem finanças com até 5 membros em uma conta familiar.

### 1.1 Arquitetura Geral

O projeto adota uma arquitetura **Cliente-Servidor desacoplada**:

- **Frontend (SPA - Single Page Application):** Construído com **React 19** e **Vite 8**, responsável pela interface do usuário, roteamento no navegador, gráficos interativos, leitura de planilhas Excel e geração de relatórios PDF diretamente no cliente.
- **Backend (API RESTful):** Construído com **Node.js** e **Express 5**, responsável pelas regras de negócio, autenticação stateless via **JWT (JSON Web Token)**, criptografia de senhas, envio de e-mails de recuperação e comunicação com o banco de dados.
- **Banco de Dados:** **PostgreSQL** gerenciado pelo **Prisma ORM**, garantindo tipagem, integridade referencial e controle de versão do schema por meio de *migrations*.

```mermaid
flowchart LR
    U["Usuário (Navegador)"] --> FE["Frontend SPA (React + Vite)"]
    FE -- "HTTP/JSON + Bearer JWT" --> API["Backend API REST (Express 5 / Porta 3333)"]
    API -- "Prisma ORM" --> DB["Banco de Dados (PostgreSQL)"]
    API -- "SMTP (Nodemailer)" --> MAIL["Servidor de E-mail (Gmail)"]
```

---

## 2. Stack Tecnológica e Justificativas para a Banca

| Camada | Tecnologia / Biblioteca | Versão | Papel no Projeto e Justificativa Técnica |
| :--- | :--- | :--- | :--- |
| **Frontend** | React | `19.2.4` | Biblioteca declarativa baseada em componentes reutilizáveis e estado reativo. |
| **Frontend** | Vite | `8.0.1` | *Bundler* moderno com HMR (*Hot Module Replacement*) instantâneo e build otimizado. |
| **Frontend** | React Router DOM | `7.14.0` | Roteamento SPA declarativo com proteção de rotas autenticadas (`RotaProtegida`). |
| **Frontend** | Recharts | `3.8.1` | Gráficos responsivos (barras e pizza) construídos com componentes React/SVG. |
| **Frontend** | Lucide React | `1.7.0` | Conjunto leve e consistente de ícones SVG. |
| **Frontend** | SheetJS (`xlsx`) | `0.18.5` | Leitura e *parsing* de arquivos `.xlsx`/`.xls` no navegador antes do envio à API. |
| **Frontend** | jsPDF + `jspdf-autotable` | `4.2.1` / `5.0.7` | Geração de relatórios financeiros em PDF no cliente sem sobrecarregar o servidor. |
| **Backend** | Node.js + Express | `5.2.1` | Runtime JavaScript unificado com o frontend e framework minimalista para APIs REST. |
| **Backend** | Prisma ORM | `6.5.0` | Mapeamento objeto-relacional com *migrations* versionadas e proteção contra SQL Injection. |
| **Backend** | `jsonwebtoken` (JWT) | `9.0.3` | Autenticação *stateless* via token assinado com expiração de 7 dias (`7d`). |
| **Backend** | `bcryptjs` | `3.0.3` | Hashing seguro de senhas com *salt* (custo 10), evitando armazenamento em texto plano. |
| **Backend** | Nodemailer | `8.0.4` | Envio de e-mails transacionais (link de recuperação de senha) via SMTP. |
| **Banco** | PostgreSQL | — | SGBD relacional robusto, ACID-compliant, ideal para dados financeiros e relacionamentos. |

---

## 3. Estrutura de Diretórios

```text
controle-financeiro-tcc/
├── package.json                  # Scripts globais (dev, build, lint) e dependências do Frontend
├── vite.config.js                # Configuração do Vite + plugin React
├── index.html                    # Ponto de entrada HTML da SPA
├── src/                          # Código-fonte do Frontend
│   ├── main.jsx                  # Monta a árvore React envolvida pelo FinanceProvider
│   ├── App.jsx                   # Definição das rotas públicas e protegidas
│   ├── services/api.js           # Cliente HTTP (fetch) com injeção automática de JWT
│   ├── context/FinanceContext.jsx# Estado global, chamadas em paralelo, histórico e alertas
│   ├── layouts/MainLayout.jsx    # Estrutura fixa (Sidebar, Topbar, Avatar, Logout)
│   ├── components/               # Componentes compartilhados
│   │   ├── RotaProtegida.jsx     # Guarda de rota baseada em token no localStorage
│   │   ├── Notificacoes.jsx      # Sininho e pop-ups de alerta de orçamento
│   │   ├── SeletorMes.jsx        # Seletor customizado de mês e data (dd/mm/aaaa)
│   │   └── ThemeToggle.jsx       # Alternância entre tema claro e escuro
│   └── pages/                    # Páginas da aplicação (13 módulos)
│       ├── Login/
│       ├── Cadastro/
│       ├── RecuperarSenha/
│       ├── RedefinirSenha/
│       ├── Dashboard/
│       ├── Transacoes/
│       ├── Metas/
│       ├── Carteiras/
│       ├── Orcamento/
│       ├── Familia/
│       ├── Historico/
│       ├── Importar/
│       └── Relatorio/
└── backend/                      # Código-fonte do Backend
    ├── package.json              # Dependências da API e script postinstall (prisma generate)
    ├── prisma/
    │   ├── schema.prisma         # Modelagem completa do banco de dados
    │   └── migrations/           # Histórico de migrações SQL do PostgreSQL
    └── src/
        ├── server.js             # Inicialização do Express, CORS e registro de rotas
        ├── prisma.js             # Instância única do PrismaClient
        ├── middlewares/auth.js   # Middleware de validação JWT
        ├── services/email.js     # Configuração SMTP e template HTML de e-mail
        ├── routes/               # Definição dos endpoints por domínio (8 arquivos)
        └── controllers/          # Lógica de negócio e queries Prisma (8 arquivos)
```

---

## 4. Banco de Dados (PostgreSQL + Prisma ORM)

O schema definido em `backend/prisma/schema.prisma` possui **11 modelos (tabelas)** divididos entre dados individuais do usuário e dados compartilhados de grupo familiar.

### 4.1 Diagrama Entidade-Relacionamento (ER)

```mermaid
erDiagram
    Usuario ||--o{ Transacao : possui
    Usuario ||--o{ Meta : possui
    Usuario ||--o{ Carteira : possui
    Usuario ||--o{ Orcamento : possui
    Usuario ||--o{ Historico : gera
    Usuario ||--o{ TokenRecuperacao : solicita
    ContaCompartilhada ||--o{ Usuario : agrupa
    ContaCompartilhada ||--o{ TransacaoCompartilhada : contem
    ContaCompartilhada ||--o{ MetaCompartilhada : contem
    ContaCompartilhada ||--o{ CarteiraCompartilhada : contem

    Usuario {
        Int id PK
        String nome
        String email UK
        String senha
        DateTime criadoEm
        Int contaId FK
    }
    ContaCompartilhada {
        Int id PK
        String codigo UK
        DateTime criadoEm
    }
    Transacao {
        Int id PK
        String desc
        String tipo
        String categoria
        Float valor
        String data
        DateTime criadoEm
        Int usuarioId FK
    }
    Meta {
        Int id PK
        String nome
        Float objetivo
        Float atual
        String icone
        String cor
        Int usuarioId FK
    }
    Carteira {
        Int id PK
        String nome
        String tipo
        Float saldo
        String cor
        Int usuarioId FK
    }
    Orcamento {
        Int id PK
        String categoria
        Float limite
        DateTime criadoEm
        Int usuarioId FK
    }
    Historico {
        Int id PK
        String tipo
        String descricao
        DateTime data
        Int usuarioId FK
    }
    TokenRecuperacao {
        Int id PK
        String token UK
        Int usuarioId FK
        DateTime expiracao
        Boolean usado
    }
```

*(As tabelas `TransacaoCompartilhada`, `MetaCompartilhada` e `CarteiraCompartilhada` espelham a estrutura das tabelas individuais, substituindo `usuarioId` por `contaId` — sendo que `TransacaoCompartilhada` armazena também `autorNome` para identificar quem lançou a movimentação no grupo familiar).*

### 4.2 Regras de Integridade e Relacionamentos

- **Chaves Únicas (`@unique`):** `Usuario.email`, `ContaCompartilhada.codigo` e `TokenRecuperacao.token` garantem unicidade no nível do banco.
- **Exclusão em Cascata (`onDelete: Cascade`):** Todas as entidades vinculadas a `Usuario` ou `ContaCompartilhada` são removidas automaticamente se o registro pai for deletado, evitando registros órfãos.
- **Isolamento Pessoal vs. Familiar:** Um usuário pode ter seus próprios registros financeiros (`usuarioId`) e, opcionalmente, participar de uma `ContaCompartilhada` (`contaId` anulável), mantendo os dois contextos separados no banco.

---

## 5. Backend — Funcionamento e Rotas da API

O servidor inicia em `backend/src/server.js`, carregando variáveis de ambiente (`dotenv`), habilitando `cors()` e o parser JSON (`express.json()`), e escutando na porta `process.env.PORT || 3333`.

### 5.1 Autenticação e Segurança (`middlewares/auth.js`)

Todas as rotas privadas utilizam o middleware `auth`:
1. Lê o cabeçalho `Authorization` no formato `Bearer <token>`.
2. Se ausente, retorna `401 Unauthorized` (`Token não fornecido.`).
3. Verifica a assinatura e validade do JWT com `jwt.verify(token, process.env.JWT_SECRET)`.
4. Extrai `decoded.id` e atribui a `req.usuarioId`, permitindo que os controllers filtrem os dados exclusivamente pelo dono do token.
5. Em caso de falha/expiração, retorna `401 Unauthorized` (`Token inválido.`).

```mermaid
sequenceDiagram
    participant C as Frontend
    participant M as Middleware Auth
    participant CTRL as Controller
    participant DB as PostgreSQL

    C->>M: Requisição com Header Authorization: Bearer JWT
    alt Token ausente ou inválido
        M-->>C: HTTP 401 (Token não fornecido / inválido)
    else Token válido
        M->>CTRL: Injeta req.usuarioId e chama next()
        CTRL->>DB: Consulta filtrando por usuarioId
        DB-->>CTRL: Registros do usuário
        CTRL-->>C: HTTP 200 JSON
    end
```

### 5.2 Catálogo Completo de Rotas da API

#### Healthcheck
| Método | Rota | Auth | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Não | Verifica se a API está online (`{ status: 'API rodando!' }`). |

#### Autenticação (`/auth`)
| Método | Rota | Auth | Controller | Comportamento |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/auth/cadastrar` | Não | `authController.cadastrar` | Valida `nome`, `email` e `senha`, verifica duplicidade de e-mail, gera hash com `bcrypt.hash(senha, 10)`, cria usuário e retorna `{ token, usuario }` (JWT expira em `7d`). |
| `POST` | `/auth/login` | Não | `authController.login` | Busca usuário por e-mail, compara senha com `bcrypt.compare`, retorna `{ token, usuario }`. |

#### Recuperação de Senha (`/recuperacao`)
| Método | Rota | Auth | Controller | Comportamento |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/recuperacao/solicitar` | Não | `recuperacaoController.solicitarRecuperacao` | Gera token aleatório de 32 bytes (`crypto.randomBytes(32).toString('hex')`) com expiração de 1 hora, grava em `TokenRecuperacao` e envia e-mail HTML via `Nodemailer` (`smtp.gmail.com:587`) com link para `${FRONTEND_URL}/redefinir-senha?token=...`. Responde de forma genérica para não expor se o e-mail existe. |
| `POST` | `/recuperacao/redefinir` | Não | `recuperacaoController.redefinirSenha` | Valida se o token existe, não foi `usado` e não expirou (`expiracao >= agora`). Atualiza a senha com hash `bcrypt` e marca o token como `usado: true`. |

#### Transações Pessoais (`/transacoes`)
| Método | Rota | Auth | Controller | Comportamento |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/transacoes` | Sim | `transacoesController.listar` | Lista transações do usuário ordenadas por `criadoEm` decrescente. |
| `POST` | `/transacoes` | Sim | `transacoesController.criar` | Cria transação (`desc`, `tipo`, `categoria`, `valor`, `data`) associada a `req.usuarioId`. |
| `PUT` | `/transacoes/:id` | Sim | `transacoesController.atualizar` | Verifica posse (`id` + `usuarioId`) e atualiza os campos da transação. |
| `DELETE` | `/transacoes/:id` | Sim | `transacoesController.remover` | Remove a transação filtrando por `id` e `usuarioId`. |

#### Metas Pessoais (`/metas`)
| Método | Rota | Auth | Controller | Comportamento |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/metas` | Sim | `metasController.listar` | Lista metas do usuário ordenadas por `id` crescente. |
| `POST` | `/metas` | Sim | `metasController.criar` | Valida `nome` e `objetivo > 0`; define valores padrão `atual = 0`, `icone = '🎯'`, `cor = '#4ade80'`. |
| `PUT` | `/metas/:id` | Sim | `metasController.atualizar` | Atualização parcial ou completa (`nome`, `objetivo`, `atual`, `icone`, `cor`) após checar posse. |
| `DELETE` | `/metas/:id` | Sim | `metasController.remover` | Remove a meta do usuário. |

#### Carteiras Pessoais (`/carteiras`)
| Método | Rota | Auth | Controller | Comportamento |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/carteiras` | Sim | `carteirasController.listar` | Lista todas as carteiras do usuário. |
| `POST` | `/carteiras` | Sim | `carteirasController.criar` | Cria carteira (`nome`, `tipo`, `saldo` padrão `0`, `cor` padrão `#60a5fa`). |
| `PUT` | `/carteiras/:id` | Sim | `carteirasController.atualizar` | Atualiza dados e saldo da carteira após verificar posse. |
| `DELETE` | `/carteiras/:id` | Sim | `carteirasController.remover` | Exclui a carteira do usuário. |

#### Orçamentos por Categoria (`/orcamentos`)
| Método | Rota | Auth | Controller | Comportamento |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/orcamentos` | Sim | `orcamentosController.listar` | Lista orçamentos ordenados por `criadoEm` crescente. |
| `POST` | `/orcamentos` | Sim | `orcamentosController.criar` | Valida `categoria` e `limite > 0`. Se já existir orçamento para aquela categoria do usuário, **atualiza o limite** (comportamento *upsert*); caso contrário, cria novo (`201`). |
| `PUT` | `/orcamentos/:id` | Sim | `orcamentosController.atualizar` | Atualiza categoria e limite, impedindo conflito com outra categoria já cadastrada. |
| `DELETE` | `/orcamentos/:id` | Sim | `orcamentosController.remover` | Remove o orçamento e retorna `404` se nenhum registro for afetado. |

#### Histórico de Atividades (`/historico`)
| Método | Rota | Auth | Controller | Comportamento |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/historico` | Sim | `historicoController.listar` | Retorna os **100 registros mais recentes** (`take: 100`, ordenados por `data` desc) do usuário. |
| `POST` | `/historico` | Sim | `historicoController.registrar` | Grava um evento de auditoria (`tipo`, `descricao`) vinculado ao usuário. |

#### Conta Familiar / Compartilhada (`/familia`)
| Método | Rota | Auth | Controller | Comportamento |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/familia` | Sim | `familiaController.buscarConta` | Retorna a conta compartilhada do usuário e a lista de membros (`id`, `nome`, `email`), ou `null`. |
| `POST` | `/familia/criar` | Sim | `familiaController.criarConta` | Gera código único de 8 caracteres hexadecimais (`crypto.randomBytes(4).toString('hex').toUpperCase()`) e vincula o usuário. |
| `POST` | `/familia/entrar` | Sim | `familiaController.entrarConta` | Valida o código e impõe o **limite máximo de 5 membros** por conta compartilhada. |
| `POST` | `/familia/sair` | Sim | `familiaController.sairConta` | Desvincula o usuário (`contaId: null`). Se era o último membro, exclui a `ContaCompartilhada` (e seus dados em cascata). |
| `DELETE` | `/familia/membros/:usuarioId` | Sim | `familiaController.removerMembro` | Remove outro membro da mesma conta compartilhada. |
| `GET/POST/PUT/DELETE` | `/familia/transacoes(/:id)` | Sim | `familiaController.*Transacao` | CRUD de transações compartilhadas; ao criar, grava `autorNome` com o nome do usuário logado. |
| `GET/POST/PUT/DELETE` | `/familia/metas(/:id)` | Sim | `familiaController.*Meta` | CRUD de metas compartilhadas do grupo. |
| `GET/POST/PUT/DELETE` | `/familia/carteiras(/:id)` | Sim | `familiaController.*Carteira` | CRUD de carteiras compartilhadas do grupo. |

---

## 6. Frontend — Funcionamento, Rotas e Módulos

### 6.1 Roteamento (`src/App.jsx` e `RotaProtegida.jsx`)

- **Rotas Públicas:** `/login`, `/cadastro`, `/recuperar-senha`, `/redefinir-senha`.
- **Rotas Privadas (Aninhadas em `<RotaProtegida>` + `<MainLayout>`):**
  - `/` (`index`) → `Dashboard`
  - `/transacoes` → `Transacoes`
  - `/metas` → `Metas`
  - `/carteiras` → `Carteiras`
  - `/orcamento` → `Orcamento`
  - `/familia` → `Familia`
  - `/historico` → `Historico`
  - `/importar` → `Importar`
  - `/relatorio` → `Relatorio`

O componente `RotaProtegida` verifica a existência de `token` no `localStorage`. Caso não exista, redireciona imediatamente para `/login` com `<Navigate to="/login" replace />`.

### 6.2 Cliente HTTP (`src/services/api.js`)

Centraliza todas as chamadas à API (`BASE_URL = 'http://localhost:3333'`), anexando automaticamente `Content-Type: application/json` e `Authorization: Bearer ${token}` quando há token salvo, além de padronizar o tratamento de respostas JSON e erros HTTP.

### 6.3 Estado Global e Regras no Cliente (`src/context/FinanceContext.jsx`)

O `FinanceProvider` envolve toda a aplicação em `src/main.jsx` e centraliza:
1. **Carregamento Paralelo:** Ao autenticar, dispara `Promise.all` para buscar `/transacoes`, `/metas`, `/carteiras`, `/orcamentos` e `/historico` simultaneamente.
2. **Sincronização de Sessão:** Ouve os eventos `auth-change` (disparado no login/logout na mesma aba) e `storage` (para sincronizar múltiplas abas do navegador).
3. **Auditoria Automática:** Cada operação de criação, edição, remoção, depósito em meta ou importação chama internamente `registrar(tipo, descricao)` para persistir o evento em `/historico`.
4. **Cálculos Derivados:** Total de receitas, total de despesas, saldo líquido e agrupamento de gastos por categoria.
5. **Monitoramento de Orçamentos:** Compara continuamente despesas por categoria contra os limites definidos e alimenta o sistema de alertas.

### 6.4 Componentes Principais

- **`MainLayout.jsx`:** Barra lateral com navegação (`NavLink`), botão de logout, barra superior com alternador de tema, sininho de notificações e avatar gerado pelas iniciais do usuário.
- **`Notificacoes.jsx`:** Monitora orçamentos em 4 níveis:
  - `>= 80%`: status `aviso` no sininho.
  - `>= 90%` (faltam ≤10%): status `aviso` + pop-up toast automático (7s).
  - `100%` exato: status `critico` + pop-up toast `Limite atingido`.
  - `> 100%`: status `critico` + pop-up toast `Orçamento estourado`.
  Permite descartar alertas individuais ou limpar todos.
- **`SeletorMes.jsx`:** Componente reutilizável com dois modos: `mes` (grade de meses por ano) e `dia` (calendário completo + input com máscara `dd/mm/aaaa` e validação de data real).
- **`ThemeToggle.jsx`:** Alterna o atributo `data-theme="dark"` no `<html>` e persiste a preferência no `localStorage`.

### 6.5 Descrição das Páginas

1. **Dashboard (`/`)**: Visão consolidada com cards de resumo, gráfico de barras comparativo (Receitas x Despesas por mês) e gráfico de pizza de despesas por categoria (Recharts), filtros de período (`6m`, `12m`, personalizado), tabela ordenável e criação rápida de transação (se o usuário escolher categoria `"Outros"` em uma despesa e digitar uma nova categoria, cria automaticamente um orçamento inicial para ela).
2. **Transações (`/transacoes`)**: Listagem completa filtrável por tipo (`todas`, `receita`, `despesa`) e intervalo de meses, ordenação por coluna (data, descrição, categoria, valor) e modais para criar, editar e confirmar exclusão.
3. **Metas (`/metas`)**: Cards visuais com ícone, cor personalizada, barra de progresso percentual, badge de `Concluída` quando `atual >= objetivo` e modal de depósito rápido (com trava para não ultrapassar o objetivo).
4. **Carteiras (`/carteiras`)**: Gestão de contas bancárias, cartões, dinheiro e investimentos (`banco`, `cartao`, `dinheiro`, `invest`). Exibe patrimônio líquido, total positivo, total negativo e permite movimentação rápida (`depositar` / `sacar`).
5. **Orçamento (`/orcamento`)**: Define tetos mensais por categoria (padrão ou personalizada via `"Outros"`), exibindo barras de progresso com status `No limite`, `Atenção` (≥80%) e `Limite ultrapassado` (≥100%).
6. **Família (`/familia`)**: Permite criar um grupo familiar (gerando código de convite) ou entrar em um existente (até 5 membros). Possui **atualização automática via polling a cada 5 segundos** (quando a aba está visível) e ao focar a janela, garantindo sincronização entre membros sem precisar recarregar a página. Conta com abas para transações (exibindo quem lançou via `autorNome`), metas, carteiras e gráficos compartilhados.
7. **Histórico (`/historico`)**: Linha do tempo com os últimos 100 eventos registrados na conta, com filtros por tipo (`Todos`, `Transações`, `Metas`, `Carteiras`, `Orçamento`) e busca textual.
8. **Importar (`/importar`)**: Importação em lote de arquivos `.xlsx` ou `.xls` via `SheetJS`. Valida estritamente os cabeçalhos das abas `Transacoes` (`descricao`, `tipo`, `categoria`, `valor`, `data`), `Metas` (`nome`, `objetivo`, `atual`) e `Carteiras` (`nome`, `tipo`, `saldo`), converte datas seriais do Excel ou formato BR/ISO, exibe pré-visualização e erros linha a linha antes de persistir no banco.
9. **Relatório (`/relatorio`)**: Gera e baixa um arquivo PDF formatado via `jsPDF` + `jspdf-autotable` contendo cabeçalho institucional, dados do usuário, período selecionado, cards de KPIs e tabelas detalhadas de transações, metas e carteiras.

---

## 7. Guia de Defesa para a Banca (Perguntas Frequentes e Respostas Técnicas)

### 1. "Como vocês garantem a segurança das senhas e da autenticação?"
- As senhas nunca são armazenadas em texto puro. Utilizamos `bcryptjs` com fator de custo 10 (`salt` automático) antes de persistir no PostgreSQL.
- A autenticação é *stateless* via **JWT** assinado com `JWT_SECRET` (expiração de 7 dias). Toda rota privada passa pelo middleware `auth.js`, que valida o token e extrai `req.usuarioId` diretamente do payload assinado — nunca confiando em um ID enviado no corpo da requisição pelo cliente.
- Na recuperação de senha, geramos um token criptográfico aleatório de 32 bytes (`crypto.randomBytes`), com expiração de 1 hora e uso único (`usado: true` após redefinição), sem revelar na resposta se o e-mail existe no banco (prevenção contra enumeração de usuários).

### 2. "Como o sistema previne SQL Injection e acessos indevidos entre usuários?"
- Todas as consultas passam pelo **Prisma ORM**, que utiliza *prepared statements* (consultas parametrizadas), mitigando SQL Injection por padrão.
- Em todas as operações de leitura, edição e exclusão, o controller filtra explicitamente por `usuarioId: req.usuarioId` (ou `contaId` validado do usuário logado no módulo Família), impedindo ataques do tipo **IDOR** (*Insecure Direct Object Reference*).

### 3. "Por que a importação de planilhas e a geração de PDF são feitas no Frontend?"
- Utilizar `SheetJS (xlsx)` e `jsPDF` no navegador reduz o tráfego de rede (não é necessário fazer upload de arquivos binários para o servidor) e evita processamento pesado de arquivos/PDF no servidor Node.js, tornando a geração do relatório instantânea para o usuário e mantendo a API focada em dados JSON.

### 4. "Como funciona a sincronização da Conta Compartilhada (Família) entre vários usuários?"
- No banco, `ContaCompartilhada` possui um código único e se relaciona com até 5 usuários (`contaId`). Os dados compartilhados ficam em tabelas próprias (`TransacaoCompartilhada`, `MetaCompartilhada`, `CarteiraCompartilhada`), isolados das finanças individuais.
- No frontend, a página `Familia` utiliza **polling inteligente** a cada 5 segundos (pausado automaticamente quando `document.hidden` é verdadeiro) e revalidação ao focar a aba, mantendo os dados atualizados entre membros sem a complexidade de infraestrutura de WebSockets.

### 5. "Quais são as limitações atuais e trabalhos futuros que vocês identificam?"
*(Demonstrar visão crítica de evolução é um diferencial positivo na banca)*:
- **Evolução de Infraestrutura:** Externalizar a `BASE_URL` da API (`src/services/api.js`) para variável de ambiente (`import.meta.env.VITE_API_URL`) para facilitar deploy em produção.
- **Tempo Real:** Migrar o polling de 5s da aba Família para **WebSockets** ou **Server-Sent Events (SSE)** em cenários de maior escala.
- **Paginação e Filtros Server-Side:** Atualmente os filtros de período e ordenação ocorrem no frontend; com grande volume de dados, paginação e agregação podem ser movidas para o backend/PostgreSQL.
- **Vínculo Transação ↔ Carteira:** Permitir vincular opcionalmente uma transação a uma carteira específica para atualização automática de saldo.
- **Testes Automatizados:** Implementação de suíte de testes unitários e de integração (ex: Vitest/Jest e Supertest).
