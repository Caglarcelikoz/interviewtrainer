-- A round keeps its own copy of every question, so the history stays readable after the question is gone.
ALTER TABLE round_item DROP CONSTRAINT round_item_question_id_fkey;

-- Progress means nothing without its question.
ALTER TABLE study_progress
    DROP CONSTRAINT study_progress_question_id_fkey,
    ADD FOREIGN KEY (question_id) REFERENCES question (id) ON DELETE CASCADE;

-- Without this list the next import would bring a deleted question back.
CREATE TABLE deleted_source_key (
    source_key text        PRIMARY KEY,
    deleted_at timestamptz NOT NULL
);
