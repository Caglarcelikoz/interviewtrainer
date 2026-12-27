CREATE TABLE practice_round (
    id         uuid        PRIMARY KEY,
    mode       text        NOT NULL CHECK (mode IN ('MIXED', 'DUE', 'WEAK', 'RANDOM', 'RETRY')),
    filters    jsonb       NOT NULL,
    status     text        NOT NULL CHECK (status IN ('ACTIVE', 'COMPLETED', 'ABANDONED')),
    started_at timestamptz NOT NULL,
    ended_at   timestamptz,
    CHECK ((status = 'ACTIVE') = (ended_at IS NULL))
);

-- The database decides who wins when two rounds are started at the same time.
CREATE UNIQUE INDEX one_active_round ON practice_round (status) WHERE status = 'ACTIVE';

CREATE TABLE round_item (
    id          uuid        PRIMARY KEY,
    round_id    uuid        NOT NULL REFERENCES practice_round (id),
    question_id uuid        NOT NULL REFERENCES question (id),
    position    integer     NOT NULL CHECK (position >= 1),
    snapshot    jsonb       NOT NULL,
    revealed_at timestamptz,
    UNIQUE (round_id, position),
    UNIQUE (round_id, question_id)
);

CREATE INDEX history_by_question ON round_item (question_id, round_id);

CREATE TABLE review (
    id            uuid        PRIMARY KEY,
    round_item_id uuid        NOT NULL UNIQUE REFERENCES round_item (id),
    rating        text        NOT NULL CHECK (rating IN ('AGAIN', 'HARD', 'GOOD', 'EASY')),
    note          text        CHECK (char_length(note) BETWEEN 1 AND 2000),
    reviewed_at   timestamptz NOT NULL,
    next_due_at   timestamptz NOT NULL
);

CREATE TABLE study_progress (
    question_id      uuid        PRIMARY KEY REFERENCES question (id),
    attempts         integer     NOT NULL CHECK (attempts >= 1),
    streak           integer     NOT NULL CHECK (streak >= 0),
    last_rating      text        NOT NULL CHECK (last_rating IN ('AGAIN', 'HARD', 'GOOD', 'EASY')),
    last_reviewed_at timestamptz NOT NULL,
    next_due_at      timestamptz NOT NULL
);
