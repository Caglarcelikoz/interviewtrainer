# Interviewtrainer

A personal trainer for technical interviews: answer out loud, compare with an explanation, and see difficult questions again later. It also teaches system design on an interactive whiteboard.

**Status:** early development. The API can run a full practice round; there are no screens yet.

Built with Spring Boot, PostgreSQL and TanStack Start. The interface is in Dutch; code and documentation are in English.

The terms used in the code are defined in the [glossary](CONTEXT.md).

The repository will contain a sample set of questions. The author's full set is personal and is not included.

## Run it locally

You need Java 21, Docker and Python 3.9 or newer.

```bash
git config core.hooksPath .githooks
docker compose up -d --wait db
cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=local
```

The first start fills the database with the sample questions. Later starts only add new ones and never change existing questions.

| Setting | Default | Purpose |
|---|---|---|
| `DB_PORT` | `5433` | PostgreSQL port on this computer |
| `SEED_PATH` | `../seed/sample/questions.jsonl` | Question set to import |
| `SEED_ENABLED` | `true` | Import at startup, in the local profile |

Run the tests with `./mvnw verify` in `backend`. They start their own PostgreSQL in Docker.
