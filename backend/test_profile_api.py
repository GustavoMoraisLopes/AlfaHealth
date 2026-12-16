from __future__ import annotations

import unittest
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from unittest.mock import patch

import jwt

try:
    from .app import create_app
except ImportError:
    from app import create_app


SECRET = "test-secret-at-least-32-bytes-long"


class _FakeCursor:
    """Devolve as linhas pela ordem dada e guarda as queries executadas."""

    def __init__(self, rows, executed):
        self.rows = list(rows)
        self.executed = executed

    def execute(self, sql, params):
        self.executed.append((sql, params))

    def fetchone(self):
        return self.rows.pop(0) if self.rows else None


class _FakeCursorContext:
    def __init__(self, cursor):
        self.cursor = cursor

    def __enter__(self):
        return self.cursor

    def __exit__(self, exc_type, exc_value, traceback):
        return False


class _FakeConnection:
    def __init__(self, rows, executed):
        self._cursor = _FakeCursor(rows, executed)

    def cursor(self):
        return _FakeCursorContext(self._cursor)


def _row(user_id=4, name="Beatriz Sousa", schoolyear="10.º ano", state="Ativo", roles=("UtilizadorRegistado",)):
    return (
        user_id, name, "beatriz.sousa@alfas.test", date(2010, 3, 14), "Feminino",
        schoolyear, "pt", None, state, list(roles),
    )


def _token(sub="4", key=SECRET, minutes=30):
    now = datetime.now(timezone.utc)
    payload = {"sub": sub, "roles": ["UtilizadorRegistado"], "iat": now, "exp": now + timedelta(minutes=minutes)}
    return jwt.encode(payload, key, algorithm="HS256")


class ProfileApiTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app({"TESTING": True, "DATABASE_URL": "postgresql://test", "SECRET_KEY": SECRET})
        self.client = self.app.test_client()
        self.executed = []

    def _db(self, *rows):
        @contextmanager
        def fake_connection():
            yield _FakeConnection(rows, self.executed)

        return patch("profile_api.get_db_connection", side_effect=fake_connection)

    def _auth(self, token=None):
        return {"Authorization": f"Bearer {token or _token()}"}

    def test_without_token_returns_401(self):
        response = self.client.get("/api/profile")
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.get_json()["error"]["code"], "missing_token")

    def test_token_signed_with_other_key_returns_401(self):
        response = self.client.get("/api/profile", headers=self._auth(_token(key="outra-chave-com-pelo-menos-32-bytes!!")))
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.get_json()["error"]["code"], "invalid_token")

    def test_expired_token_returns_401(self):
        response = self.client.get("/api/profile", headers=self._auth(_token(minutes=-1)))
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.get_json()["error"]["code"], "token_expired")

    def test_get_profile_uses_the_user_from_the_token(self):
        with self._db(_row()):
            response = self.client.get("/api/profile", headers=self._auth())

        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertEqual(body["name"], "Beatriz Sousa")
        self.assertEqual(body["birth_date"], "2010-03-14")
        self.assertEqual(body["roles"], ["UtilizadorRegistado"])
        self.assertEqual(self.executed[0][1], (4,))

    def test_inactive_account_returns_403(self):
        with self._db(_row(state="Bloqueado")):
            response = self.client.get("/api/profile", headers=self._auth())
        self.assertEqual(response.status_code, 403)

    def test_patch_changes_only_the_fields_sent(self):
        with self._db(_row(), _row(name="Beatriz S.")):
            response = self.client.patch("/api/profile", headers=self._auth(), json={"name": "  Beatriz S. "})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()["name"], "Beatriz S.")
        update_params = self.executed[1][1]
        self.assertEqual(update_params, ("Beatriz S.", "Feminino", "10.º ano", "pt", 4))

    def test_patch_read_only_field_returns_400(self):
        response = self.client.patch("/api/profile", headers=self._auth(), json={"email": "outro@alfas.test"})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.get_json()["error"]["code"], "field_not_editable")

    def test_patch_invalid_gender_returns_400(self):
        response = self.client.patch("/api/profile", headers=self._auth(), json={"gender": ["Feminino"]})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.get_json()["error"]["code"], "invalid_gender")

    def test_student_cannot_remove_schoolyear(self):
        with self._db(_row()):
            response = self.client.patch("/api/profile", headers=self._auth(), json={"schoolyear": None})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(len(self.executed), 1)  # não chegou a fazer o UPDATE


if __name__ == "__main__":
    unittest.main()
