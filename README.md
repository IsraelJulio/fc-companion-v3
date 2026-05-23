# FC Companion — Cadastro de Ligas de Futebol

Aplicação web completa para cadastro e gerenciamento de ligas de futebol, com design moderno inspirado na UEFA Champions League e Sofascore.

## Stack

| Camada    | Tecnologia                     |
|-----------|-------------------------------|
| Frontend  | React 18 + Vite 5             |
| Backend   | Node.js + Express             |
| Banco     | PostgreSQL                    |
| Upload    | Multer (armazenamento local)  |

## Funcionalidades

- CRUD completo de ligas (nome, foto, país, ano de fundação)
- Visualização em **grade** (3 colunas) e **lista** (tabela)
- Busca em tempo real por nome
- Upload e pré-visualização de imagem no formulário
- Dark Mode / Light Mode com persistência no `localStorage`
- Animações: staggered cards, shimmer skeleton, ripple, modal scale, exit fade
- Glassmorphism nos cards com backdrop blur
- Fundo com mesh gradient animado e grain overlay
- Design responsivo (desktop, tablet, mobile)
(TODO: adicionar requisito de chave de API para get inicial)
---

## Pré-requisitos

- [Node.js](https://nodejs.org/) 18+
- [PostgreSQL](https://www.postgresql.org/) 14+

---

## 1. Criar o banco de dados

Conecte-se ao PostgreSQL e crie o banco:

```sql
CREATE DATABASE leagues_db;
```

A tabela é criada automaticamente ao subir o servidor.

---

## 2. Configurar o `.env`

Edite o arquivo `.env` na raiz do projeto com suas credenciais:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=leagues_db
PORT=3001
```

---

## 3. Instalar dependências

```bash
# Na raiz do projeto:
npm run install:all
```

Isso instala as dependências da raiz, do backend e do frontend.

---

## 4. Rodar o projeto

```bash
npm run dev
```

Isso inicia ambos em paralelo:
- **Backend** → [http://localhost:3001](http://localhost:3001)
- **Frontend** → [http://localhost:5173](http://localhost:5173)

---

## Scripts disponíveis

| Comando              | Descrição                              |
|----------------------|----------------------------------------|
| `npm run dev`        | Inicia backend e frontend juntos       |
| `npm run dev:backend`| Inicia apenas o backend                |
| `npm run dev:frontend`| Inicia apenas o frontend              |
| `npm run install:all`| Instala todas as dependências          |

---

## API REST

Base URL: `http://localhost:3001`

| Método | Rota               | Descrição              |
|--------|--------------------|------------------------|
| GET    | `/api/leagues`     | Lista todas as ligas   |
| GET    | `/api/leagues/:id` | Busca liga por ID      |
| POST   | `/api/leagues`     | Cria nova liga         |
| PUT    | `/api/leagues/:id` | Atualiza liga          |
| DELETE | `/api/leagues/:id` | Remove liga            |
| GET    | `/uploads/:file`   | Serve imagem estática  |

Todas as rotas de criação/edição aceitam `multipart/form-data` com os campos:
- `name` (obrigatório)
- `country`
- `founded_year`
- `image` (arquivo de imagem)

---

## Estrutura do projeto

```
fc-companion-v3/
├── .env                        # Credenciais do banco
├── package.json                # Scripts raiz + concurrently
├── backend/
│   ├── server.js               # Express + inicialização do DB
│   ├── db.js                   # Pool PostgreSQL + CREATE TABLE
│   ├── routes/leagues.js       # CRUD completo + multer
│   └── uploads/                # Imagens salvas localmente
└── frontend/
    ├── index.html              # Carrega Google Fonts + anti-flash de tema
    ├── vite.config.js          # Proxy /api e /uploads → backend
    └── src/
        ├── main.jsx            # Ponto de entrada React
        ├── index.css           # Design system completo (variáveis, animações)
        └── App.jsx             # Todos os componentes + lógica CRUD
```
