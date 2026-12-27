# Interviewtrainer

A personal trainer for technical interviews: answer out loud, compare with an explanation, and see difficult questions again later. It also teaches system design on an interactive whiteboard.

**Status:** early development. You can practise a full round, search and read all questions, build up system designs step by step, design twelve classic cases yourself, see per topic what you master, and add or change questions yourself.

Built with Spring Boot, PostgreSQL and TanStack Start. The interface is in Dutch; code and documentation are in English.

The terms used in the code are defined in the [glossary](CONTEXT.md).

The repository contains a sample set of questions. The author's full set is personal and is not included.

## Run it locally

You need Java 21, Node 24, Docker and Python 3.9 or newer.

```bash
git config core.hooksPath .githooks
docker compose up -d --wait db
cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=local
```

Then, in a second terminal:

```bash
cd frontend && npm install && npm run dev
```

Open http://localhost:3000.

The first start fills the database with the sample questions. Later starts only add what is missing and never overwrite your changes.

| Setting | Default | Purpose |
|---|---|---|
| `DB_PORT` | `5433` | PostgreSQL port on this computer |
| `SEED_PATH` | `../seed/sample/questions.jsonl` | Question set to import |
| `SEED_ENABLED` | `true` | Import at startup, in the local profile |
| `BACKEND_URL` | `http://localhost:8080` | Where the frontend server finds the API |

## Look something up quickly

Press `/` or `Cmd+K` on any page, type a word and press Enter: the best answer unfolds in the list. The up and down arrows move through the other results.

## How it fits together

The browser only talks to the TanStack Start server, and that server passes requests on to Spring Boot. Spring Boot owns every rule and is the only one that uses the database. An explanation leaves the backend only after you ask for it.

[contracts/openapi.yaml](contracts/openapi.yaml) describes the API. The frontend types are generated from it, and a backend test fails when it no longer matches the code.

## Tests

| Command | Folder | What it does |
|---|---|---|
| `./mvnw verify` | `backend` | All backend tests, on their own PostgreSQL in Docker |
| `npm run check` | `frontend` | Generates the types, then checks types, tests and build |
| `npm run e2e` | `frontend` | Practises in Chrome against a temporary backend and database |

None of them touch your own progress.
