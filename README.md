# Interviewtrainer

A personal trainer for technical interviews: answer out loud, compare with an explanation, and see difficult questions again later. It also teaches system design on an interactive whiteboard.

![The ticket sales case, drawn in five steps](assets/design-case.png)

What it does:

- **Practise:** a round of questions, one at a time. You rate your own answer, and difficult questions come back sooner.
- **Look up:** search all questions and unfold the answer in the list, with the keyboard only.
- **Design:** build twelve classic system design cases step by step, or choose every next part yourself.
- **Track:** see per topic what you practised, what you master and what comes back when.
- **Manage:** write your own questions, mark favourites, and archive or delete what you no longer need.

It runs on one computer for one person, so there is no login and no hosting.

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

![Search results with the best answer unfolded](assets/quick-lookup.png)

## How it fits together

```mermaid
flowchart LR
  Browser --> Start["TanStack Start<br/>pages and server functions"]
  Start -->|OpenAPI contract| Spring["Spring Boot<br/>every rule"]
  Spring --> DB[(PostgreSQL)]
```

| Module | Responsibility |
|---|---|
| `catalog` | Topics, questions, import and search. Knows nothing about rounds. |
| `practice` | Rounds, reviews and the planning of repetitions |
| `reporting` | Progress. Only reads. |

[contracts/openapi.yaml](contracts/openapi.yaml) describes the API. The frontend types are generated from it, and a backend test fails when it no longer matches the code.

## Decisions worth a look

The short list. The [architecture guide](ARCHITECTURE.md) walks through the code step by step, with the reason for every choice and what else was possible.

| Problem | Solution | Where |
|---|---|---|
| Two rounds are started at the same time | A partial unique index lets the database pick one winner | [V2__practice.sql](backend/src/main/resources/db/migration/V2__practice.sql) |
| The connection drops after a review was saved | Sending the same review again returns the stored one, a different one gets 409 | [PracticeRound](backend/src/main/java/be/cshine/interview/practice/domain/PracticeRound.java) |
| A question changes while it is being practised | A round keeps its own snapshot of every question | [QuestionSnapshot](backend/src/main/java/be/cshine/interview/catalog/domain/QuestionSnapshot.java) |
| Two tabs edit the same question | Optimistic locking, and the form keeps your text and lets you choose | [QuestionService](backend/src/main/java/be/cshine/interview/catalog/application/QuestionService.java) |
| The answer must not be in the page before you ask for it | The backend leaves it out until the reveal is stored | [practice.spec.ts](frontend/e2e/practice.spec.ts) |
| One good answer out of twenty looks like 100% | Mastery is always shown together with coverage | [TopicProgress](backend/src/main/java/be/cshine/interview/reporting/application/TopicProgress.java) |

On the frontend: diagrams that draw themselves and move when a part is added, view transitions between questions, search words marked with the CSS Custom Highlight API, and all of it calm when the system asks for reduced motion.

**Left out on purpose:** login, hosting, a message broker and microservices. One person on one computer does not need them.

## Tests

| Command | Folder | What it does |
|---|---|---|
| `./mvnw verify` | `backend` | All backend tests, on their own PostgreSQL in Docker |
| `npm run check` | `frontend` | Generates the types, then checks types, tests and build |
| `npm run e2e` | `frontend` | Practises in Chrome against a temporary backend and database |

None of them touch your own progress.
