# Sistema de Atendimento Médico — React + API REST

Sistema web de uma clínica com três perfis: **secretária**, **médico** e **paciente**.
A interface é em React; a API é em Node.js + Express e usa o banco MySQL `atendimento_medico`,
o mesmo do módulo Java (`poo-atendimento`).

| Camada | Tecnologia | Endereço local |
|---|---|---|
| Interface web | React + Vite, axios, react-icons, react-router-dom | http://localhost:5173 |
| API REST | Node.js + Express + mysql2, bcryptjs, jsonwebtoken, cors, dotenv | http://localhost:5000/api |
| Banco de dados | MySQL 8 | localhost:3306 / `atendimento_medico` |

```
atendimento-medico/
├── banco/                      schema.sql e dados.sql (os mesmos do módulo Java)
├── backend/
│   ├── db.js                   pool de conexões mysql2
│   ├── erros.js                ER_DUP_ENTRY → mensagem em português
│   ├── middleware/auth.js      auth (401) e permitir(...perfis) (403)
│   ├── models/Usuario.js       validação, hash bcrypt e SQL de usuários
│   ├── models/Consulta.js      validação e SQL de consultas (com JOIN)
│   ├── routes/auth.js          POST /login e POST /register
│   ├── routes/consultas.js     rotas de consultas por perfil
│   ├── routes/usuarios.js      GET /usuarios?perfil= (listas da secretária)
│   ├── .env.example
│   └── server.js
├── frontend/
│   ├── .env.example            VITE_API_URL
│   └── src/
│       ├── main.jsx · App.jsx  rotas do React Router
│       ├── Login.jsx · Login.css
│       ├── api.js              axios com interceptor (token e 401)
│       ├── sessao.js           token no localStorage ou sessionStorage
│       ├── components/         RotaProtegida, Cabecalho, Aviso
│       └── pages/              PainelSecretaria, PainelMedico, PainelPaciente
└── atendimento-medico.postman_collection.json
```

## Como executar

1. **Banco:** no MySQL Workbench, execute `banco/schema.sql` e depois `banco/dados.sql`
   (File → Open SQL Script → raio ⚡). Para recomeçar do zero: `DROP DATABASE atendimento_medico;`.
2. **Configuração:**
   - em `backend/`, copie `.env.example` para `.env` e coloque a senha do seu MySQL em `DB_PASSWORD`
     (troque também o `JWT_SECRET` por um texto longo qualquer);
   - em `frontend/`, copie `.env.example` para `.env` (o valor já aponta para `http://localhost:5000/api`).
3. **Terminal 1, em `backend/`:**
   ```
   npm install
   npm run dev
   ```
   Saída esperada: `MySQL conectado` e `API na porta 5000`.
4. **Terminal 2, em `frontend/`:**
   ```
   npm install
   npm run dev
   ```
   Abra http://localhost:5173. Os dois terminais precisam ficar abertos.

Usuários do `dados.sql` (senha `123456`):

| id | Nome | E-mail | Perfil |
|---|---|---|---|
| 1 | Carla Mendes | carla@clinica.com | secretária |
| 2 | Dra. Ana Souza | ana@clinica.com | médica |
| 3 | Dr. Bruno Lima | bruno@clinica.com | médico |
| 4 | Diego Santos | diego@email.com | paciente |
| 5 | Elisa Rocha | elisa@email.com | paciente |
| 6 | Fernanda Alves | fernanda@email.com | paciente |

## O que cada perfil faz

| Ação | Médico | Secretária | Paciente |
|---|---|---|---|
| Entrar e sair | sim | sim | sim |
| Cadastrar pacientes | não | sim | não |
| Agendar, remarcar e cancelar consultas | não | sim | não |
| Ver consultas | as próprias | todas | as próprias |
| Registrar atendimento | nas próprias | não | não |

A interface mostra só as opções do perfil logado, mas quem garante as permissões é o backend:
o mesmo bloqueio vale para chamadas diretas pelo Postman.

## Rotas da API

Todas as rotas, exceto o login, exigem o cabeçalho `Authorization: Bearer <token>`.

| Método | Rota | Quem pode | Respostas |
|---|---|---|---|
| POST  | `/api/auth/login` | qualquer pessoa | 200, 400, 401 |
| POST  | `/api/auth/register` | secretária (só perfil paciente) | 201, 400, 401, 403 |
| GET   | `/api/usuarios?perfil=medico\|paciente` | secretária | 200, 400, 401, 403 |
| POST  | `/api/consultas` | secretária | 201, 400, 401, 403 |
| GET   | `/api/consultas` | secretária (todas; filtros `medico_id`, `paciente_id`, `status`) | 200, 400, 401, 403 |
| PATCH | `/api/consultas/:id` | secretária (remarcar com `data_hora` ou cancelar com `status: "cancelada"`) | 200, 400, 401, 403, 404 |
| GET   | `/api/consultas/medico` | médico (a própria agenda) | 200, 401, 403 |
| PATCH | `/api/consultas/:id/atendimento` | médico da consulta (`observacoes` obrigatórias) | 200, 400, 401, 403, 404 |
| GET   | `/api/consultas/minhas` | paciente | 200, 401, 403 |

Exemplos de corpo:
```json
POST /api/auth/login
{ "email": "carla@clinica.com", "senha": "123456" }

POST /api/auth/register
{ "nome": "Hugo Melo", "email": "hugo@email.com", "senha": "hugo123",
  "perfil": "paciente", "cpf": "93541134780", "telefone": "(83) 90000-0000" }

POST /api/consultas
{ "paciente_id": 7, "medico_id": 2, "data_hora": "2026-12-20 14:30:00" }

PATCH /api/consultas/5/atendimento
{ "observacoes": "Paciente saudável. Retorno em 1 ano." }
```

**Postman:** Import → `atendimento-medico.postman_collection.json`. Rode as pastas na ordem, com o banco
recém-criado. Os logins da pasta 1 guardam os tokens nas variáveis da coleção (aba *Variables*), e as
outras requisições já usam o token certo. Cada requisição tem um teste que confere o código esperado
(aparece no nome, por exemplo `(403)`). As datas de exemplo são de dezembro de 2026: depois disso, troque
por datas futuras.

## Onde cada requisito foi atendido

| Ref. | Como | Onde |
|---|---|---|
| RF01–RF04, RN01–RN03 | cadastro de usuários e consultas, listagem com JOIN, alteração; validações antes do INSERT; `SELECT 1` antes do `app.listen` | `models/`, `routes/`, `server.js` |
| RN04 | `bcrypt.hash(senha, 10)` antes do INSERT; hash com prefixo `$2a$` (o mesmo do jBCrypt do módulo Java, que é aceito no login); senha e hash nunca saem da API | `routes/auth.js`, `models/Usuario.js` |
| RF05, RN05, RN06 | busca pelo e-mail + `bcrypt.compare`; erro sempre `401 "E-mail ou senha inválidos"`; `jwt.sign({ id, perfil }, JWT_SECRET, { expiresIn: "1d" })` | `routes/auth.js` |
| RN07, RN08 | `auth` lê `Authorization: Bearer`, valida com `jwt.verify` (401 sem token, inválido ou expirado); `permitir(...perfis)` devolve 403 | `middleware/auth.js`, todas as rotas |
| RN09 | agenda e atendimento usam o `id` do token; médico de outra consulta recebe 403; paciente só recebe as próprias consultas | `routes/consultas.js` |
| RF06 | avatar, e-mail, senha, Remember me, Forgot Password? e LOGIN; inputs controlados; envio por axios sem recarregar | `frontend/src/Login.jsx`, `Login.css` |
| RF07 | depois do login cada perfil vai para o seu painel | `Login.jsx`, `sessao.js` (`painelDoPerfil`) |
| RF08 | cadastro de paciente, agendamento com listas de pacientes e médicos, remarcar e cancelar na tabela | `pages/PainelSecretaria.jsx` |
| RF09 | agenda do médico e registro do atendimento com observações | `pages/PainelMedico.jsx` |
| RF10 | lista das consultas do paciente | `pages/PainelPaciente.jsx` |
| RF11 | botão Sair apaga o token e volta ao login | `components/Cabecalho.jsx` |
| RN10 | Remember me marcado → `localStorage`, desmarcado → `sessionStorage`; interceptor envia o token em toda requisição; resposta 401 → volta ao login | `sessao.js`, `api.js` |
| RNF01 | 201, 200, 400, 401, 403 e 404; corpo sempre JSON | rotas, `middleware/auth.js`, `server.js` |
| RNF02 | todo SQL com `pool.execute(..., [parâmetros])`; segredos só no `.env`; erros sem SQL nem stack trace | models e `server.js` |
| RNF03 | CORS só para `http://localhost:5173`; `VITE_API_URL` no frontend; `npm run dev` nas duas aplicações | `server.js`, `frontend/.env.example`, `package.json` |
| RNF04 | mensagens em português ao lado da ação que as causou; dados de cada tela carregados com `useEffect` | `components/Aviso.jsx`, `pages/` |

## Decisões de interpretação

- **Cadastro de usuários:** `POST /api/auth/register` é usado pela secretária e só cadastra pacientes
  (outro perfil recebe 403). A secretária e os médicos vêm do `dados.sql`. Não há autocadastro público.
- **Rota extra `GET /api/usuarios?perfil=`:** a secretária precisa escolher paciente e médico pelo nome ao
  agendar; esta rota (só para ela) devolve as listas sem senha nem hash.
- **O que a secretária altera:** pelo `PATCH /api/consultas/:id` ela só remarca (`data_hora`) ou cancela
  (`status: "cancelada"`). Marcar como realizada e escrever observações é do médico, pela rota de atendimento.
- **Situações finais:** consulta realizada ou cancelada não pode mais ser alterada (a mesma regra do módulo Java).
- **Datas:** consulta nova e remarcação precisam ser para data e hora futuras.

## Problemas comuns

- `Erro ao conectar ao MySQL: Access denied` → senha errada no `backend/.env`.
- `Unknown database 'atendimento_medico'` → rode o `schema.sql` no Workbench.
- A tela de login mostra "Não foi possível falar com o servidor" → o terminal do backend não está rodando,
  ou falta o `frontend/.env` (depois de criar o `.env`, reinicie o `npm run dev` do frontend).
- Postman devolvendo 401 em tudo → rode primeiro a pasta 1 (login), que guarda os tokens.
