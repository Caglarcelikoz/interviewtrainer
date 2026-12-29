# Architecture guide

A route through the code, for reading it back or explaining it in an interview. Every stop has the same parts:

- **Look at:** the code that matters
- **Why:** the reason for this approach
- **Could also:** what else works, and why it was not chosen here
- **Proof:** the test that fails when it breaks

The links go to a line. Lines move when code changes, so the text of a link is always a name you can search for. The terms are defined in the [glossary](CONTEXT.md).

## Contents

**[Short of time? Read these five](#short-of-time-read-these-five)** · **[Find it by keyword](#find-it-by-keyword)**

| Backend | Frontend | Both |
|---|---|---|
| [1. Modules](#1-modules-and-who-may-know-whom) | [10. Thin BFF](#10-a-thin-server-between-browser-and-spring-boot) | [17. API contract](#17-one-contract-for-both-sides) |
| [2. Transactions](#2-where-transactional-is-and-where-it-is-not) | [11. Loading data](#11-loading-data-loader-query-component) | [18. Tests](#18-what-is-tested-where) |
| [3. One active round](#3-two-rounds-start-at-the-same-time) | [12. Where state lives](#12-where-state-lives) | [19. Known limits](#19-known-limits) |
| [4. Repeated review](#4-the-same-review-arrives-twice) | [13. Server rendering](#13-server-rendering-and-chance) | |
| [5. Two editors](#5-two-editors-change-the-same-question) | [14. Unsaved work](#14-never-losing-what-was-typed) | |
| [6. Snapshots and deleting](#6-snapshots-and-deleting) | [15. Fast lookup](#15-fast-lookup) | |
| [7. JPA, SQL and JSONB](#7-jpa-sql-and-jsonb) | [16. Keyboard, focus and motion](#16-keyboard-focus-and-motion) | |
| [8. Time and chance](#8-time-and-chance-are-injected) | | |
| [9. Validation and errors](#9-validation-and-errors) | | |

## Short of time? Read these five

1. [PracticeRoundService.start](backend/src/main/java/be/cshine/interview/practice/application/PracticeRoundService.java#L70): deliberately without `@Transactional` ([stop 2](#2-where-transactional-is-and-where-it-is-not))
2. [PracticeRoundService.review](backend/src/main/java/be/cshine/interview/practice/application/PracticeRoundService.java#L125): lock, idempotence and one transaction ([stop 4](#4-the-same-review-arrives-twice))
3. [QuestionService.edit](backend/src/main/java/be/cshine/interview/catalog/application/QuestionService.java#L35): optimistic locking across two requests ([stop 5](#5-two-editors-change-the-same-question))
4. [callBackend](frontend/src/server/backend.server.ts#L7): the only door from the frontend to the backend ([stop 10](#10-a-thin-server-between-browser-and-spring-boot))
5. [EditQuestionPage](frontend/src/routes/questions.$questionId.edit.tsx#L16): why fresh data must not reach an open form ([stop 14](#14-never-losing-what-was-typed))

## Find it by keyword

| Keyword | Where | Reason in one line | Stop |
|---|---|---|---|
| `@Transactional` | [review](backend/src/main/java/be/cshine/interview/practice/application/PracticeRoundService.java#L125) | Review, progress and end of the round are saved together or not at all | 2 |
| No `@Transactional` | [start](backend/src/main/java/be/cshine/interview/practice/application/PracticeRoundService.java#L70) | After a unique violation the transaction is dead, and one more query is needed | 2 |
| `TransactionTemplate` | [start](backend/src/main/java/be/cshine/interview/practice/application/PracticeRoundService.java#L72) | A transaction around part of a method | 2 |
| `readOnly = true` | [QuestionCatalog.get](backend/src/main/java/be/cshine/interview/catalog/application/QuestionCatalog.java#L40) | Hibernate skips looking for changes | 2 |
| `open-in-view: false` | [application.yaml](backend/src/main/resources/application.yaml#L9) | No hidden queries while JSON is written | 2 |
| Partial unique index | [one_active_round](backend/src/main/resources/db/migration/V2__practice.sql#L12) | The database picks the winner | 3 |
| `PESSIMISTIC_WRITE` | [PracticeRoundRepository.lock](backend/src/main/java/be/cshine/interview/practice/infrastructure/PracticeRoundRepository.java#L24) | The second request waits, then sees the first result | 4 |
| Idempotence | [findRepeatedReview](backend/src/main/java/be/cshine/interview/practice/domain/PracticeRound.java#L81) | Sending again is safe | 4 |
| `@Version` | [Question.version](backend/src/main/java/be/cshine/interview/catalog/domain/Question.java#L61) | Two edits at the same moment cannot both win | 5 |
| `@DynamicUpdate` | [Question](backend/src/main/java/be/cshine/interview/catalog/domain/Question.java#L24) | An edit does not write an old favourite flag back | 5 |
| `@Modifying` | [setFavorite](backend/src/main/java/be/cshine/interview/catalog/infrastructure/QuestionRepository.java#L35) | Changes a flag without a new version | 5 |
| `ON DELETE CASCADE` | [V3](backend/src/main/resources/db/migration/V3__delete_question.sql#L7) | Progress goes away with its question | 6 |
| `join fetch` | [findWithItems](backend/src/main/java/be/cshine/interview/practice/infrastructure/PracticeRoundRepository.java#L18) | A whole round in one query, no N+1 | 7 |
| JSONB | [Question.blocks](backend/src/main/java/be/cshine/interview/catalog/domain/Question.java#L45) | Always read and written as a whole | 7 |
| `JdbcClient` | [QuestionFinder](backend/src/main/java/be/cshine/interview/catalog/infrastructure/QuestionFinder.java#L16) | Optional filters and reports read better as SQL | 7 |
| `Clock` | [clock](backend/src/main/java/be/cshine/interview/shared/TimeAndChanceConfiguration.java#L16) | Tests decide what time it is | 8 |
| `ProblemDetail` | [ApiErrorHandler](backend/src/main/java/be/cshine/interview/shared/ApiErrorHandler.java#L20) | One shape for every error, with a code | 9 |
| `createServerFn` | [reviewItem](frontend/src/server/practice.functions.ts#L44) | Runs on the server, called like a function | 10 |
| `queryClient.query` with `staleTime` | [question list loader](frontend/src/routes/questions.index.tsx#L36) | May be cached, must be fresh, may fail | 11 |
| `ssr: "data-only"` | [design exercise route](frontend/src/routes/system-design.oefenen.$key.tsx#L19) | Shuffled options would differ between server and browser | 13 |
| `useReducer` | [draftReducer](frontend/src/features/catalog/draft.ts#L45) | Rules without a screen, easy to test | 12 |
| `useEffectEvent` | [useRoundShortcuts](frontend/src/features/practice/use-round-shortcuts.ts#L9) | One listener that always sees the latest state | 16 |
| `useBlocker` | [QuestionForm](frontend/src/features/catalog/question-form.tsx#L41) | Asks before unsaved text is lost | 14 |
| Highlight API | [useSearchHighlight](frontend/src/features/catalog/use-search-highlight.ts#L12) | Marks words without touching React's DOM | 15 |

---

# Backend

## 1. Modules and who may know whom

**Look at:** the packages [catalog](backend/src/main/java/be/cshine/interview/catalog), [practice](backend/src/main/java/be/cshine/interview/practice) and [reporting](backend/src/main/java/be/cshine/interview/reporting), and [QuestionCatalog](backend/src/main/java/be/cshine/interview/catalog/application/QuestionCatalog.java#L18).

`practice` asks `catalog` for questions. `catalog` never imports `practice`. `reporting` reads the tables of both and never writes. Inside a module, `api` holds controllers, `application` the use cases, `domain` the rules and `infrastructure` the queries.

**Why:** a change in how rounds work cannot break the question list. A round item keeps a plain [questionId](backend/src/main/java/be/cshine/interview/practice/domain/RoundItem.java#L28) instead of a JPA relation, so loading a round can never pull in the catalog by accident.

**Could also:** use folders per layer (`controllers`, `services`), but then every feature is spread over the whole project. Microservices would add a network and distributed transactions for one user.

**Proof:** none automatic, see [known limits](#19-known-limits).

## 2. Where @Transactional is, and where it is not

**On the use case, not on the repository or controller.** One method in a service is one thing that succeeds or fails.

**Look at:** [PracticeRoundService.review](backend/src/main/java/be/cshine/interview/practice/application/PracticeRoundService.java#L125).

**Why:** it saves the review, updates the study progress and may end the round. If the progress cannot be saved, the review must not stay behind.

**Could also:** put it on every repository call. Then there are three transactions, and a failure halfway leaves half a review.

**Proof:** [savesNothingWhenTheProgressCannotBeSaved](backend/src/test/java/be/cshine/interview/practice/ReviewRoundTest.java#L148)

### Deliberately not on start

**Look at:** [PracticeRoundService.start](backend/src/main/java/be/cshine/interview/practice/application/PracticeRoundService.java#L70).

**Why:** if another round is active, the insert breaks a unique index. PostgreSQL then refuses every further query in that transaction, but the id of the active round is still needed for the error. So only `create` runs inside a [TransactionTemplate](backend/src/main/java/be/cshine/interview/practice/application/PracticeRoundService.java#L72), and the lookup happens after it.

**Could also:**
- `@Transactional` on the private `create` method. That does nothing: Spring works through a proxy, and a call inside the same class does not pass it.
- `REQUIRES_NEW` on a second bean. That works, but needs an extra class for one line.

**Proof:** [pointsToTheActiveRoundWhenThereAlreadyIsOne](backend/src/test/java/be/cshine/interview/practice/StartRoundTest.java#L124)

### Reading

**Look at:** `readOnly = true` in [QuestionCatalog](backend/src/main/java/be/cshine/interview/catalog/application/QuestionCatalog.java#L18), and [open-in-view: false](backend/src/main/resources/application.yaml#L9).

**Why:** with `readOnly`, Hibernate does not look for changes to save. Without open-in-view, everything the response needs must be loaded in the service. A forgotten relation fails at once instead of running hidden queries.

**Could also:** leave open-in-view on, the default of Spring Boot. It is easier at first, but it hides N+1 problems and keeps a database connection longer.

### Importing

[SeedImporter.importFrom](backend/src/main/java/be/cshine/interview/catalog/application/SeedImporter.java#L41) is one transaction for the whole file, and the file is checked before anything is saved. A mistake on line 80 never leaves 79 questions behind. Proof: [savesNothingWhenALaterLineIsInvalid](backend/src/test/java/be/cshine/interview/catalog/SeedImportTest.java#L133)

## 3. Two rounds start at the same time

**Look at:** [one_active_round](backend/src/main/resources/db/migration/V2__practice.sql#L12) and the `catch` in [start](backend/src/main/java/be/cshine/interview/practice/application/PracticeRoundService.java#L73).

**Why:** checking first and inserting afterwards leaves a gap, and two requests can both pass the check. The index has no gap. It is partial (`WHERE status = 'ACTIVE'`), so there can be any number of finished rounds.

**Could also:**
- `synchronized` in Java: only works with one server.
- `SERIALIZABLE` isolation: correct, but callers then need to retry.
- A lock on a fixed row: works, but needs a row that exists only for this.

**Proof:** [onlyOneOfTwoSimultaneousStartsWins](backend/src/test/java/be/cshine/interview/practice/StartRoundTest.java#L135)

## 4. The same review arrives twice

A double click, or a retry after the connection dropped.

**Look at, in this order:**
1. [lockAndLoad](backend/src/main/java/be/cshine/interview/practice/application/PracticeRoundService.java#L154): lock the round first, read the items afterwards
2. [findRepeatedReview](backend/src/main/java/be/cshine/interview/practice/domain/PracticeRound.java#L81): the same review returns the stored one, a different one is refused with 409
3. [review](backend/src/main/java/be/cshine/interview/practice/application/PracticeRoundService.java#L125): only now count it

**Why a pessimistic lock:** the second request should wait and then get the normal answer. Optimistic locking would give it an error, although nothing is wrong.

**Why lock before reading:** the other way around, the waiting request would continue with items from before the first one was saved.

**Why PUT:** the client names the item, so sending it again means the same thing.

**Could also:** an `Idempotency-Key` header with its own table. That is the right choice for payments, where the request has no natural key. Here the round item is the key, and `round_item_id` is [unique in review](backend/src/main/resources/db/migration/V2__practice.sql#L29) as a safety net.

**Proof:** [countsARepeatedReviewOnceAlsoAfterTheRoundEnded](backend/src/test/java/be/cshine/interview/practice/ReviewRoundTest.java#L111) and [aSimultaneousReviewWaitsAndIsCountedOnce](backend/src/test/java/be/cshine/interview/practice/ReviewRoundTest.java#L128)

**Outside a round** there is no item to name, so [DirectReviewService](backend/src/main/java/be/cshine/interview/practice/application/DirectReviewService.java) uses time: a second rating within ten minutes corrects the first. That covers a wrong click and a repeated request with one rule. It keeps [the streak from before](backend/src/main/java/be/cshine/interview/practice/domain/DirectReview.java), because the next date depends on it. There is no lock here, so two requests at exactly the same moment can store two reviews; the button is off while a rating is being saved.

**Why its own table:** a round review needs its round item. Making that column optional would weaken a rule that protects every round. The price is one `UNION ALL` in [the history](backend/src/main/java/be/cshine/interview/reporting/infrastructure/ProgressQueries.java).

**Proof:** [DirectReviewTest](backend/src/test/java/be/cshine/interview/practice/DirectReviewTest.java)

## 5. Two editors change the same question

**Look at:** [QuestionService.edit](backend/src/main/java/be/cshine/interview/catalog/application/QuestionService.java#L35) and [@Version](backend/src/main/java/be/cshine/interview/catalog/domain/Question.java#L61).

There are two checks, and both are needed:
1. **Minutes apart:** the client sends the version it started from, and the service compares it. `@Version` alone does not see this, because every request loads the question again.
2. **The same moment:** both requests pass the comparison. Then the version column lets only one of them save.

**Why optimistic:** a person can type for ten minutes. A database lock cannot be held that long, and conflicts are rare.

**Could also:** let the last one win. Simpler, but someone's text disappears without a word.

**Proof:** [anOldVersionIsRefusedAndChangesNothing](backend/src/test/java/be/cshine/interview/catalog/EditQuestionTest.java#L117) and [ofTwoEditsAtTheSameMomentOnlyOneIsSaved](backend/src/test/java/be/cshine/interview/catalog/EditQuestionTest.java#L135)

### A favourite is not an edit

**Look at:** [setFavorite](backend/src/main/java/be/cshine/interview/catalog/infrastructure/QuestionRepository.java#L35) and [@DynamicUpdate](backend/src/main/java/be/cshine/interview/catalog/domain/Question.java#L24).

**Why:** marking a favourite should not give an open editor a conflict. So the flag changes with a direct update that leaves the version alone. The other way around, `@DynamicUpdate` saves only the changed columns, so an edit cannot write an old flag back. `clearAutomatically` makes Hibernate forget copies it already loaded, because a direct update passes them by.

**Could also:** a separate table for flags. Cleaner when more flags or more users come, too much for two columns.

**Proof:** [aFavouriteDoesNotDisturbAnOpenEditor](backend/src/test/java/be/cshine/interview/catalog/EditQuestionTest.java#L162)

## 6. Snapshots and deleting

**Look at:** [QuestionSnapshot](backend/src/main/java/be/cshine/interview/catalog/domain/QuestionSnapshot.java#L7) and [takeSnapshots](backend/src/main/java/be/cshine/interview/catalog/application/QuestionCatalog.java#L53).

**Why:** a round copies every question when it starts. Editing a question later does not change what you were asked, and old results stay readable.

**Could also:** keep every version of a question and point to one. That saves space, but every read needs the right version. For a few hundred questions, copying is simpler.

**Proof:** [anEditDoesNotChangeARunningRound](backend/src/test/java/be/cshine/interview/practice/ReviewRoundTest.java#L204)

### What happens on delete

**Look at:** [QuestionService.delete](backend/src/main/java/be/cshine/interview/catalog/application/QuestionService.java#L62) and [the V3 migration](backend/src/main/resources/db/migration/V3__delete_question.sql#L2).

| What | Happens | Reason |
|---|---|---|
| Rounds | Stay | They have their own copy, so the foreign key could go |
| Study progress | Goes away, by `ON DELETE CASCADE` | Means nothing without the question, and `catalog` does not need to know it exists |
| Direct reviews | Go away, the same way | They have no copy of the question |
| Imported key | Is remembered | The next start would import the question again |
| Topic | Goes away when it is empty | A typo in a topic name should not stay forever |
| Active round | Goes on | [review](backend/src/main/java/be/cshine/interview/practice/application/PracticeRoundService.java#L140) skips only the progress |

**Could also:** a domain event, so that `practice` cleans up after itself. A good choice once more has to happen than one delete.

**Proof:** [aDeletedQuestionStaysAwayButItsRoundCanBeFinishedAndRead](backend/src/test/java/be/cshine/interview/catalog/EditQuestionTest.java#L194)

## 7. JPA, SQL and JSONB

**JPA where something changes.** [PracticeRound](backend/src/main/java/be/cshine/interview/practice/domain/PracticeRound.java#L25) guards its own rules, such as the order of questions. The service cannot skip them, because the [setters of RoundItem](backend/src/main/java/be/cshine/interview/practice/domain/RoundItem.java#L48) are not public.

**SQL where something is only read.** [QuestionFinder.search](backend/src/main/java/be/cshine/interview/catalog/infrastructure/QuestionFinder.java#L49) has optional filters, and [ProgressQueries](backend/src/main/java/be/cshine/interview/reporting/infrastructure/ProgressQueries.java#L21) counts per rating. Loading entities to count them would be slower and longer. All values are parameters, never pasted into the SQL.

**One query per round.** [findWithItems](backend/src/main/java/be/cshine/interview/practice/infrastructure/PracticeRoundRepository.java#L18) loads round, items and reviews together. Without `join fetch`, every item could cost an extra query.

**JSONB for explanations.** The [blocks](backend/src/main/java/be/cshine/interview/catalog/domain/Question.java#L45) of an explanation are always read and saved as a whole. A table would need a join and an order column. The price: the database cannot check the content, so [AnswerBlock](backend/src/main/java/be/cshine/interview/catalog/domain/AnswerBlock.java#L11) does that itself when it is created.

**Flyway changes the tables, Hibernate only checks them.** See [ddl-auto: validate](backend/src/main/resources/application.yaml#L11). Letting Hibernate update tables is quick, but it cannot rename or move data, and nobody reviews what it does.

**Search with ILIKE.** Full-text search ranks better and scales further, but it matches words from their start. During an interview you type `effe` and want `useEffect`. For a few hundred questions, reading all of them is fast enough. With many more, a trigram index (`pg_trgm`) is the first step.

## 8. Time and chance are injected

**Look at:** [TimeAndChanceConfiguration](backend/src/main/java/be/cshine/interview/shared/TimeAndChanceConfiguration.java#L12), [ReviewPolicy.plan](backend/src/main/java/be/cshine/interview/practice/domain/ReviewPolicy.java#L17) and [QuestionSelector](backend/src/main/java/be/cshine/interview/practice/domain/QuestionSelector.java#L15).

**Why:** "due again after exactly ten minutes" can only be tested when the test decides the time. The rules themselves know no Spring and no database, so their tests run in milliseconds.

**Detail:** the clock counts in milliseconds. PostgreSQL keeps fewer digits than Java, and a repeated review has to return exactly the same time.

**Detail:** a planned day depends on where you live. [ProgressQueries](backend/src/main/java/be/cshine/interview/reporting/infrastructure/ProgressQueries.java#L24) therefore groups by the calendar in Brussels, while everything is stored in UTC.

**Could also:** `Instant.now()` in the code and `Thread.sleep` in tests. Slow, and it fails now and then.

**Proof:** [aQuestionRatedAgainIsDueAfterExactlyTenMinutes](backend/src/test/java/be/cshine/interview/practice/QuestionSelectorTest.java#L65) and [plansRepetitionsOnTheCalendarOfTheCandidate](backend/src/test/java/be/cshine/interview/reporting/ProgressTest.java#L94)

## 9. Validation and errors

**Three layers, each with its own job:**

| Layer | Example | Protects against |
|---|---|---|
| Request | [QuestionWrite](backend/src/main/java/be/cshine/interview/catalog/application/QuestionWrite.java#L17) | Wrong input, with a message per field |
| Domain | [AnswerBlock](backend/src/main/java/be/cshine/interview/catalog/domain/AnswerBlock.java#L11), [PracticeRound.reveal](backend/src/main/java/be/cshine/interview/practice/domain/PracticeRound.java#L71) | Impossible state, however it gets there |
| Database | [CHECK constraints](backend/src/main/resources/db/migration/V1__catalog.sql#L14) | Mistakes in the code itself |

**Errors:** every refusal is `application/problem+json` with a `code`, such as [ROUND_ACTIVE](backend/src/main/java/be/cshine/interview/practice/api/PracticeErrorHandler.java#L19). The frontend acts on the code and shows its own Dutch text. Each module handles its own exceptions, the [shared handler](backend/src/main/java/be/cshine/interview/shared/ApiErrorHandler.java#L20) does the rest.

**Could also:** return the text to show from the backend. Then changing a sentence needs a new backend.

**The explanation stays away until you ask.** [RoundView](backend/src/main/java/be/cshine/interview/practice/api/RoundView.java#L51) leaves it out until the reveal is saved. Hiding it in the browser is not enough, because it would still be in the page source. This prevents peeking by accident and is not a security measure: the question list shows every answer.

---

# Frontend

## 10. A thin server between browser and Spring Boot

**Look at:** [callBackend](frontend/src/server/backend.server.ts#L7) and [reviewItem](frontend/src/server/practice.functions.ts#L44).

**Why:** the pages are rendered on the server, and the browser needs no address, CORS rules or knowledge of Spring Boot. `reviewItem` shows the advantage: save the review and fetch the next question, in one request from the browser.

**The limit:** no rules here. The zod schemas only check the shape of a request. Whether a review is allowed is decided by Spring Boot, so a rule never lives in two places.

**Expected refusals are data, surprises are thrown.** [Result](frontend/src/shared/api.ts#L28) forces a screen to handle a 409. A stopped backend throws, and ends at the general error page or at a message next to the button. Details of a server error never reach the browser.

**Could also:** a Vite app that calls Spring Boot directly. Simpler, and enough for this app. The extra server is there to practise server rendering and server functions.

**Proof:** [backend.server.test.ts](frontend/src/server/backend.server.test.ts#L19)

## 11. Loading data: loader, query, component

**Look at:** the [loader of the question list](frontend/src/routes/questions.index.tsx#L36), then [questionsQuery](frontend/src/features/catalog/queries.ts#L17).

The loader fills the cache before the page shows, and the component reads from that cache. It is always `queryClient.query`, and `staleTime` tells how old the data may be:

| Call | Means | Used for |
|---|---|---|
| `staleTime: "static"` | Cached data is fine, however old | Topics, questions |
| `staleTime: 0` | Must be fresh | [A running round](frontend/src/routes/rounds.$roundId.index.tsx#L14), which another tab can finish |
| `.catch(noop)` | Nice to have, may fail | Ratings in the list: looking something up works without them |

Older code and many examples use `ensureQueryData`, `fetchQuery` and `prefetchQuery` for these three. They are deprecated and disappear in version 6.

**One cache per request.** [getRouter](frontend/src/router.tsx#L9) creates the QueryClient inside the function. A global one on the server would share data between visitors. With one user that hurts nobody, but it is a classic mistake.

**After a change:** [storeQuestion](frontend/src/features/catalog/use-question-flags.ts#L8) shows the answer of the backend at once and marks every list as out of date.

**Could also:** `useEffect` with `useState`. Then loading, errors, caching and answers that arrive in the wrong order are all yours to solve.

## 12. Where state lives

| Kind | Place | Example | Reason |
|---|---|---|---|
| Data of the backend | TanStack Query | [roundQuery](frontend/src/features/practice/queries.ts#L25) | One copy that knows when it is old |
| Filters and pages | The address | [search schema](frontend/src/routes/questions.index.tsx#L24) | Survives a refresh, and the back button works |
| Complex, on one screen | `useReducer` | [exerciseReducer](frontend/src/features/system-design/exercise.ts#L44), [draftReducer](frontend/src/features/catalog/draft.ts#L45) | Pure functions, tested without a browser |
| Small and temporary | `useState` | [hint and note](frontend/src/features/practice/question-card.tsx#L20) | Gone with the question |
| Per browser | `localStorage` | [the theme](frontend/src/shared/theme.tsx) | The backend does not need to know it |

**No white flash in the dark theme.** A small script sets the theme before the first paint, because the server cannot know the choice. The colours use `light-dark()`, so [the CSS](frontend/src/styles.css) follows the system without any script. A cookie would also work, and then the server could render the right theme itself.

**Start again with a key.** [QuestionCard](frontend/src/routes/rounds.$roundId.index.tsx#L100) gets the id of the item as `key`, so the hint and the note are empty for the next question. An effect that resets them would first show the old note for a moment.

**Blocks have their own key.** [nextKey](frontend/src/features/catalog/draft.ts#L17) never gives a number twice. With the position as key, React would keep the focus and the text cursor in the wrong block after moving one.

**A broken link still works.** `.catch(...)` in the schema falls back to a default instead of an error page.

**Could also:** Redux or Zustand. There is no state here that is shared and also does not belong to the backend or the address.

**Proof:** [draft.test.ts](frontend/src/features/catalog/draft.test.ts) and [exercise.test.ts](frontend/src/features/system-design/exercise.test.ts)

## 13. Server rendering and chance

**Look at:** [ssr: "data-only"](frontend/src/routes/system-design.oefenen.$key.tsx#L19).

**Why:** the options of a design exercise are shuffled. The server and the browser would each shuffle differently, and React would find another page than it expected. So the server loads the data, and only the browser draws the exercise.

**Could also:**
- Shuffle in an effect: the options visibly jump.
- Send a seed along: correct, but more code for a page that gains nothing from server rendering.

## 14. Never losing what was typed

**Look at, in this order:**
1. [EditQuestionPage](frontend/src/routes/questions.$questionId.edit.tsx#L21): the form keeps the version it was opened with. TanStack Query refreshes in the background, for example when you return to the tab. That must not replace your text, or silently hand you a newer version number.
2. [useBlocker](frontend/src/features/catalog/question-form.tsx#L41): asks before you leave with changes. [isChanged](frontend/src/features/catalog/draft.ts#L99) compares the content, so undoing a change by hand counts as unchanged.
3. [The conflict message](frontend/src/features/catalog/question-form.tsx#L65): on `STALE_VERSION` your text stays, and you choose which version wins.

**Could also:** merge both versions automatically. Fine for separate fields, but for one text it produces sentences nobody wrote.

**Proof:** [two tabs that change the same question](frontend/e2e/question-editor.spec.ts#L85)

## 15. Fast lookup

**Look at:** [useSearchShortcut](frontend/src/features/catalog/use-search-shortcut.ts#L6), [SearchField](frontend/src/features/catalog/search-field.tsx#L14) and [QuestionRowItem](frontend/src/features/catalog/question-row-item.tsx#L22).

- **Waits 150 ms after typing.** Otherwise every letter is a request.
- **The first answer is fetched before you press Enter.** [firstId](frontend/src/routes/questions.index.tsx#L67) prefetches it. For the others, [usePrepareAnswer](frontend/src/features/catalog/use-prepare-answer.ts) waits until the pointer or the focus rests on a row for 100 ms, so passing over a list costs no requests. An answer stays fresh for five minutes, because it rarely changes.
- **The list has no explanations.** They come when a row opens, so the list stays small.
- **Words are marked by the browser.** [useSearchHighlight](frontend/src/features/catalog/use-search-highlight.ts#L12) uses the CSS Custom Highlight API. The usual way is wrapping words in `<mark>`, but that must happen in every component that shows text, including coloured code. A browser without this API shows no marks, and the search still works.

**Proof:** [look something up with the keyboard only](frontend/e2e/questions.spec.ts#L60)

## 16. Keyboard, focus and motion

**Look at:** [useRoundShortcuts](frontend/src/features/practice/use-round-shortcuts.ts#L8), [QuestionCard](frontend/src/features/practice/question-card.tsx#L19) and [withViewTransition](frontend/src/shared/view-transition.ts#L5).

- **`useEffectEvent`:** the listener is added once, but always sees the latest state. With a normal effect you add it again on every change, or work with an old value.
- **A key that is held down** answers nothing (`event.repeat`), and keys typed in a note do not rate.
- **`aria-disabled` instead of `disabled`:** a disabled button loses the focus, and someone with a keyboard is back at the top of the page. The code itself ignores the second click.
- **Focus follows the content:** to the explanation after opening it, to the next question after rating.
- **Reduced motion:** transitions and drawing stop when the system asks for it.
- **Text is never HTML:** [Explanation](frontend/src/shared/explanation.tsx#L21) renders text, so a question with `<script>` in it is harmless. The [colours in code](frontend/src/shared/tokenize.ts#L26) are normal elements too.

**Proof:** [question-card.test.tsx](frontend/src/features/practice/question-card.test.tsx)

---

# Both

## 17. One contract for both sides

**Look at:** [openapi.yaml](contracts/openapi.yaml), [ContractTest](backend/src/test/java/be/cshine/interview/ContractTest.java#L26) and [api.ts](frontend/src/shared/api.ts#L3).

The contract is written by hand. The TypeScript types are generated from it, and a backend test compares it with the real endpoints and fields. If you rename a field in Java, the backend test fails. After changing the contract, the frontend does not compile until it is fixed too.

**Could also:** generate the contract from the Java code. Less work, but then an accidental change in Java silently becomes the new contract.

## 18. What is tested where

| Level | What | Why there |
|---|---|---|
| Unit | Planning, selection, reducers | Many cases, milliseconds each |
| Integration, with a [real PostgreSQL](backend/src/test/java/be/cshine/interview/PostgresTestConfiguration.java#L15) | Locks, constraints, SQL, API | H2 has no JSONB and partial indexes like PostgreSQL, so it would test another app |
| Browser | Whole flows, focus, two tabs | Only a browser shows whether it works together |

**Look at:** [@IntegrationTest](backend/src/test/java/be/cshine/interview/IntegrationTest.java#L17). All classes share one application and one container, because starting them is the slow part. The browser tests run on a [throwaway database](backend/src/test/java/be/cshine/interview/ThrowawayApplication.java#L9) and never touch your own progress.

## 19. Known limits

Good to name them yourself when someone asks what you would improve.

- **Module boundaries are an agreement.** No test stops `catalog` from importing `practice`. ArchUnit or Spring Modulith would.
- **The contract test compares names,** not types or required fields.
- **The home page runs several queries without a shared transaction.** A review saved in between can make two numbers differ until the next refresh.
- **Two rare moments give a general error:** deleting a question while a round starts with it, or while its review is being saved. Nothing is half saved, and trying again works.
- **No login.** The backend only [listens on this computer](backend/src/main/resources/application.yaml#L16). Before hosting it, every table needs an owner, and "one active round" becomes "one per user".
- **Searching reads every question.** Fine for hundreds, not for a hundred thousand.
