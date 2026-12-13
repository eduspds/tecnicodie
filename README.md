# DIE Hub — Central de Trabalho (SEDUC Feira de Santana)

Plataforma web fullstack para organizar o trabalho do técnico dos **Anos Iniciais (1º ao 5º ano)** na **Divisão de Informações Educacionais (DIE)** da Secretaria de Educação de Feira de Santana.

---

## Arquitetura do Projeto

O projeto é dividido em **duas pastas independentes**, facilitando tanto o estudo quanto a manutenção e o deploy separado:

```text
chamados/
├── backend/                 # API REST em Node.js + NestJS + Prisma ORM + PostgreSQL
│   ├── prisma/
│   │   ├── schema.prisma    # Modelagem do banco (tabelas, enums, relacionamentos)
│   │   ├── migrations/      # Histórico de alterações do banco (PostgreSQL)
│   │   └── seed.ts          # Dados iniciais de exemplo + usuário técnico
│   └── src/
│       ├── main.ts          # Bootstrap, CORS, validações globais e Swagger (/docs)
│       ├── app.module.ts    # Módulo raiz que conecta todos os recursos
│       ├── prisma/          # Conexão com PostgreSQL via PrismaService
│       ├── auth/            # Login, registro, JWT Strategy e Guards
│       ├── schools/         # Cadastro de escolas e ficha completa
│       ├── contacts/        # Diretores, coordenadores, professores e auxiliares
│       ├── demands/         # Central de demandas, prazos, SAC e timeline
│       ├── knowledge/       # Meu Guia DIE (idades, data de corte, portarias, etc.)
│       └── dashboard/       # Indicadores do dia e filas prioritárias
│
├── frontend/                # Interface Web em React + Next.js (App Router) + Tailwind CSS
│   └── src/
│       ├── app/
│       │   ├── login/       # Tela de login e cadastro
│       │   └── (dashboard)/ # Área autenticada (Sidebar + "+ Registro Rápido")
│       │       ├── page.tsx          # Dashboard do dia
│       │       ├── demandas/         # Lista, Kanban e Detalhes/Timeline/SAC
│       │       ├── escolas/          # Diretório de escolas e contatos (WhatsApp)
│       │       └── conhecimento/     # Meu Guia DIE
│       ├── components/      # Componentes React reutilizáveis (ex: QuickDemandModal)
│       └── lib/             # Cliente HTTP com JWT (api.ts) e tipos/helpers (types.ts)
│
├── docker-compose.yml       # Opcional: PostgreSQL local caso queira rodar sem Neon
└── .neon / neon.ts          # Vinculação com o banco PostgreSQL na nuvem (Neon)
```

---

## Como Rodar Localmente

Abra **dois terminais** (um para o backend, outro para o frontend):

### Terminal 1 — Backend (`http://localhost:3001`)
```powershell
cd backend
npm install
npx prisma generate
npm run start:dev
```
- Documentação interativa da API (Swagger): `http://localhost:3001/docs`

### Terminal 2 — Frontend (`http://localhost:3000`)
```powershell
cd frontend
npm install
npm run dev
```
- Aplicação Web: `http://localhost:3000`
- **Credenciais iniciais (seed):** `tecnico@die.local` / `die123456`

---

## Comandos Úteis de Banco de Dados (dentro de `backend/`)

```powershell
# Criar uma nova migration após editar prisma/schema.prisma
npx prisma migrate dev --name nome_da_mudanca

# Abrir interface visual para ver e editar tabelas no navegador
npx prisma studio

# Rodar testes unitários do backend (Jest)
npm run test
```

> **Nota sobre LGPD:** Utilize a plataforma para dados funcionais e administrativos (escolas, contatos institucionais, descrições de demandas e protocolos de SAC). Evite cadastrar dados pessoais sensíveis de alunos (CPF, RG, endereço residencial ou laudos médicos).
