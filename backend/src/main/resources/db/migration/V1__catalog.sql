CREATE TABLE topic (
    id         uuid        PRIMARY KEY,
    slug       text        NOT NULL UNIQUE,
    name       text        NOT NULL,
    sort_order integer     NOT NULL,
    created_at timestamptz NOT NULL,
    updated_at timestamptz NOT NULL
);

CREATE TABLE question (
    id          uuid        PRIMARY KEY,
    topic_id    uuid        NOT NULL REFERENCES topic (id),
    source_key  text        UNIQUE,
    prompt      text        NOT NULL CHECK (char_length(prompt) BETWEEN 1 AND 500),
    hint        text        NOT NULL CHECK (char_length(hint) <= 300),
    blocks      jsonb       NOT NULL CHECK (jsonb_typeof(blocks) = 'array' AND blocks <> '[]'::jsonb),
    diagram     jsonb,
    source_url  text        CHECK (source_url LIKE 'https://%'),
    difficulty  text        NOT NULL DEFAULT 'UNSPECIFIED'
                            CHECK (difficulty IN ('UNSPECIFIED', 'BASIC', 'INTERMEDIATE', 'ADVANCED')),
    tags        text[]      NOT NULL DEFAULT '{}',
    favorite    boolean     NOT NULL DEFAULT false,
    archived_at timestamptz,
    version     bigint      NOT NULL,
    created_at  timestamptz NOT NULL,
    updated_at  timestamptz NOT NULL
);

-- Archived questions are never selected for a round, so the index leaves them out.
CREATE INDEX questions_by_topic ON question (topic_id, difficulty) WHERE archived_at IS NULL;
