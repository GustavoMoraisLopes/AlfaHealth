"""Shared PostgreSQL connection helpers for the ALFAS backend."""

from __future__ import annotations

import psycopg
from flask import current_app


def get_db_connection() -> psycopg.Connection:
    """Open a PostgreSQL connection using the app's DATABASE_URL setting."""
    database_url = current_app.config.get("DATABASE_URL")
    if not database_url:
        raise RuntimeError("DATABASE_URL não está configurado.")
    return psycopg.connect(database_url)
