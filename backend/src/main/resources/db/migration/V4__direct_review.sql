-- A review given while reading a question, outside a round.
CREATE TABLE direct_review (
    id              uuid        PRIMARY KEY,
    question_id     uuid        NOT NULL REFERENCES question (id) ON DELETE CASCADE,
    rating          text        NOT NULL CHECK (rating IN ('AGAIN', 'HARD', 'GOOD', 'EASY')),
    previous_streak integer     NOT NULL CHECK (previous_streak >= 0),
    reviewed_at     timestamptz NOT NULL,
    next_due_at     timestamptz NOT NULL
);

CREATE INDEX direct_reviews_by_question ON direct_review (question_id, reviewed_at);
