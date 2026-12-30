"""PostgreSQL connection settings shared by the API and migration command."""

import os
from pathlib import Path

import psycopg
from dotenv import load_dotenv
from psycopg.conninfo import conninfo_to_dict
from psycopg.rows import dict_row

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env", interpolate=False)
LOCAL_URL = "postgresql://postgres:postgres@127.0.0.1:5432/proofline"


def connect(*, migrate: bool = False):
    url = os.getenv("DATABASE_URL") or LOCAL_URL
    if migrate:
        url = os.getenv("DATABASE_URL_UNPOOLED") or url
        host = conninfo_to_dict(url).get("host", "")
        if "-pooler." in host:
            raise ValueError("Set DATABASE_URL_UNPOOLED to the direct URL for this Neon branch.")
    return psycopg.connect(url, row_factory=dict_row, connect_timeout=10, prepare_threshold=None)
