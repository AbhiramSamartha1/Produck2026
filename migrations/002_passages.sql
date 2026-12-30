ALTER TABLE sources ADD COLUMN excluded_passages integer NOT NULL DEFAULT 0;
CREATE INDEX sources_excluded_idx ON sources (id) WHERE excluded_passages > 0;

-- Character offsets use Python's content[start_char:end_char] convention.
CREATE TABLE passages (
    citation_id text PRIMARY KEY,
    source_id text NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
    start_char integer NOT NULL CHECK (start_char >= 0),
    end_char integer NOT NULL,
    passage text NOT NULL CHECK (char_length(passage) BETWEEN 1 AND 800),
    search_vector tsvector GENERATED ALWAYS AS (
        to_tsvector('pg_catalog.simple'::regconfig, passage)
    ) STORED,
    UNIQUE (source_id, start_char),
    CHECK (end_char = start_char + char_length(passage))
);

CREATE INDEX passages_search_idx ON passages USING gin (search_vector);
