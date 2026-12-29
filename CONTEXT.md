# Interviewtrainer

A personal trainer for technical interviews. It asks a question, lets the candidate answer out loud, shows an explanation and brings difficult questions back later.

The interface is Dutch. The Dutch term is given in brackets.

## Language

### Content

**Question** (vraag):
A card with a prompt, a hint and an explanation.
_Avoid_: Card, flashcard, exercise

**Topic** (hoofdstuk):
The one chapter a question belongs to.
_Avoid_: Category, subject

**Tag**:
A technology or theme label. A question can have several, across topics.
_Avoid_: Label, keyword

**Hint** (geheugensteuntje):
A few words that help recall the answer without giving it away.

**Explanation** (uitleg):
The ordered blocks that show a good answer.
_Avoid_: Solution, model answer

**Archived question** (gearchiveerde vraag):
A question that is no longer selected for new rounds but stays visible in past ones.
_Avoid_: Deleted question

**Deleted question** (verwijderde vraag):
A question that is gone for good, together with its study progress. Past rounds keep their own copy.
_Avoid_: Archived question

### Practice

**Practice round** (oefenronde):
A fixed series of questions answered one after another. At most one is active at a time.
_Avoid_: Session, quiz, test

**Question snapshot**:
The question as it was when the round started. Later edits do not change it.
_Avoid_: Copy, version

**Reveal** (uitleg tonen):
The moment the candidate opens the explanation. In a round it has to happen before a review.
_Avoid_: Flip, unlock

**Review** (beoordeling):
The candidate's own judgement of one answer. Given in a round it is final.
_Avoid_: Score, grade, result

**Direct review** (losse beoordeling):
A review given while reading a question, outside a round. Another rating within ten minutes corrects it, unless the question was reviewed in a round in between.
_Avoid_: Manual status, override

**Rating**:
The value of a review: Again (Opnieuw), Hard (Twijfel), Good (Goed) or Easy (Makkelijk).

### Repetition

**Study progress** (voortgang):
Where the candidate stands with one question, across all reviews, in and outside rounds. A question never reviewed has none.

**Streak**:
The number of consecutive Good or Easy ratings for a question. Again and Hard set it to zero.

**Due** (aan de beurt):
The planned repetition moment of a question has arrived.
_Avoid_: Overdue, expired

**Weak question** (lastige vraag):
A question whose latest rating is Again or Hard, whether or not it is due.
_Avoid_: Failed question, wrong answer

**Coverage** (dekking):
The share of active questions in a topic that have been reviewed at least once.

**Mastery** (beheersing):
The share of reviewed questions whose latest rating is Good or Easy. Always shown together with coverage.

### System design

**Base diagram** (basisdiagram):
The general architecture that grows from three to ten blocks in five steps.

**Design case** (klassieke case):
A well-known system design question with its own diagram, such as a URL shortener.

**Walkthrough** (stap voor stap):
Building up a diagram one step at a time, with a new requirement behind every step.

**Design exercise** (zelf ontwerpen):
Choosing the next part of a diagram from three options. Its score never affects study progress.
_Avoid_: Quiz, practice round

**Design decision** (ontwerpkeuze):
One choice within a design exercise. Only the first attempt scores.
