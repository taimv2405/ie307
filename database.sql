CREATE TYPE part_of_speech AS ENUM (
    'noun',
    'verb',
    'adjective',
    'adverb',
    'pronoun',
    'preposition',
    'conjunction',
    'determiner',
    'interjection',
    'phrasal_verb',
    'idiom'
);

CREATE TABLE users (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email       text NOT NULL UNIQUE,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE entries (
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    headword      text NOT NULL,
    homograph_no  smallint NOT NULL DEFAULT 1 CHECK (homograph_no >= 1),
    ipa           text,
    audio_url     text,
    UNIQUE (headword, homograph_no)
);

CREATE TABLE senses (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    entry_id        bigint NOT NULL REFERENCES entries (id) ON DELETE CASCADE,
    part_of_speech  part_of_speech NOT NULL,
    definition      text,
    translation     text NOT NULL,
    sort_order      integer NOT NULL DEFAULT 0
);

CREATE TABLE readings (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title       text,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sentences (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reading_id   bigint NOT NULL REFERENCES readings (id) ON DELETE CASCADE,
    sort_order   integer NOT NULL,
    text         text NOT NULL,
    translation  text,
    audio_url    text,
    UNIQUE (reading_id, sort_order)
);

CREATE TABLE sense_annotations (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sense_id     bigint NOT NULL REFERENCES senses (id) ON DELETE CASCADE,
    sentence_id  bigint NOT NULL REFERENCES sentences (id) ON DELETE CASCADE
);

CREATE TABLE sense_annotation_spans (
    sense_annotation_id  bigint NOT NULL REFERENCES sense_annotations (id) ON DELETE CASCADE,
    start_offset         integer NOT NULL,
    end_offset           integer NOT NULL,
    PRIMARY KEY (sense_annotation_id, start_offset),
    CHECK (start_offset >= 0 AND start_offset < end_offset)
);

CREATE TABLE cards (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    sense_id    bigint NOT NULL REFERENCES senses (id) ON DELETE CASCADE,
    due_at      timestamptz NOT NULL DEFAULT now(),
    created_at  timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, sense_id)
);
