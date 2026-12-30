"""Apply the project's ordered SQL files and data backfills in one transaction."""

import hashlib

import psycopg

from .db import ROOT, connect
from .passages import index_source


def backfill_passages(db) -> int:
    count = 0
    with db.cursor(name="existing_sources") as cursor:
        cursor.itersize = 8
        cursor.execute("SELECT id, content FROM sources ORDER BY id")
        for source in cursor:
            index_source(db, source["id"], source["content"])
            count += 1
    return count


def migrate() -> None:
    files = sorted((ROOT / "migrations").glob("[0-9][0-9][0-9]_*.sql"))
    if not files:
        raise SystemExit("Missing migrations directory or SQL files.")
    applied = []
    with connect(migrate=True) as db:
        db.execute("SELECT pg_advisory_xact_lock(hashtext('proofline.migrations'))")
        db.execute("""
            CREATE TABLE IF NOT EXISTS proofline_migrations (
                name text PRIMARY KEY,
                checksum text NOT NULL,
                applied_at timestamptz NOT NULL DEFAULT now()
            )
        """)
        history = db.execute("SELECT name, checksum FROM proofline_migrations ORDER BY name").fetchall()
        if [r["name"] for r in history] != [p.name for p in files[:len(history)]]:
            raise SystemExit("Migration history differs from this checkout. Restore the original SQL files.")
        for number, path in enumerate(files):
            sql = path.read_text(encoding="utf-8")
            checksum = hashlib.sha256(sql.encode()).hexdigest()
            if number < len(history):
                if history[number]["checksum"] != checksum:
                    raise SystemExit(f"{path.name} has changed. Restore it and add a new migration.")
                continue
            db.execute(sql)
            if path.name == "002_passages.sql":
                count = backfill_passages(db)
                print(f"Indexed {count} existing source(s).")
            db.execute("INSERT INTO proofline_migrations (name, checksum) VALUES (%s, %s)",
                       (path.name, checksum))
            applied.append(path.name)
    print("Applied " + ", ".join(applied) if applied else "Schema is current.")


if __name__ == "__main__":
    try:
        migrate()
    except psycopg.OperationalError as exc:
        raise SystemExit(f"Cannot connect to PostgreSQL. Check the database URL and server.\n{exc}")
    except ValueError as exc:
        raise SystemExit(str(exc))
