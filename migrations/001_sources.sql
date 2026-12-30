-- Adopt the table created by the starter, or create it on a fresh install.
CREATE TABLE IF NOT EXISTS sources (
    id text PRIMARY KEY,
    url text NOT NULL,
    title text NOT NULL,
    content text NOT NULL,
    published_at date,
    created_at timestamptz NOT NULL
);

-- Early versions wrote ISO strings. A failed conversion rolls back the migration.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_attribute
        WHERE attrelid = 'sources'::regclass AND attname = 'published_at'
          AND atttypid = 'text'::regtype
    ) THEN
        ALTER TABLE sources ALTER COLUMN published_at TYPE date
            USING NULLIF(trim(published_at), '')::date;
    END IF;
    IF EXISTS (
        SELECT 1 FROM pg_attribute
        WHERE attrelid = 'sources'::regclass AND attname = 'created_at'
          AND atttypid = 'text'::regtype
    ) THEN
        ALTER TABLE sources ALTER COLUMN created_at TYPE timestamptz
            USING created_at::timestamptz;
    END IF;
END $$;

ALTER TABLE sources ALTER COLUMN created_at SET DEFAULT now();
CREATE INDEX sources_created_idx ON sources (created_at DESC, id);
