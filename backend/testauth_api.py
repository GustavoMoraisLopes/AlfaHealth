from __future__ import annotations

import unittest
from contextlib import contextmanager
from unittest.mock import patch

import bcrypt
import jwt

try:
    from .app import create_app
except ImportError:
    from app import create_app


class _FakeCursor:
    def __init__(self, row):
        self.row = row

    def execute(self, sql, params):
        self.params = params

    def fetchone(self):
        return self.row


class _FakeConnection:
    def __init__(self, row):
        self.row = row

    def cursor(self):
        return _FakeCursorContext(self.row)


class _FakeCursorContext:
    def __init__(self, row):
        self.cursor = _FakeCursor(row)

    def __enter__(self):
        return self.cursor

    def __exit__(self, exc_type, exc_value, traceback):
        return False


@contextmanager
def _fake_connection(row):
    yield _FakeConnection(row)


class LoginApiTests(unittest.TestCase):
    def setUp(self):
        self.password_hash = bcrypt.hashpw(b"Teste1234", bcrypt.gensalt()).decode("utf-8")
        self.app = create_app(
            {
                "TESTING": True,
                "DATABASE_URL": "postgresql://test",
                "SECRET_KEY": "test-secret-at-least-32-bytes-long",
                "JWT_EXPIRATION_MINUTES": 30,
            }
        )
        self.client = self.app.test_client()

    def test_active_user_receives_jwt(self):
        row = (4, "Beatriz Sousa", "beatriz.sousa@alfas.test", self.password_hash, "Ativo", ["UtilizadorRegistado"])
        with patch("auth_api.get_db_connection", side_effect=lambda: _fake_connection(row)):
            response = self.client.post(
                "/api/login",
                json={"email": "BEATRIZ.SOUSA@ALFAS.TEST", "password": "Teste1234"},
            )

        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        payload = jwt.decode(body["token"], "test-secret-at-least-32-bytes-long", algorithms=["HS256"])
        self.assertEqual(payload["sub"], "4")
        self.assertEqual(payload["roles"], ["UtilizadorRegistado"])
        self.assertNotIn("name", payload)
        self.assertNotIn("email", payload)
        self.assertEqual(body["expires_in"], 1800)

    def test_user_receives_all_roles(self):
        row = (1, "Helena Duarte", "admin@alfas.test", self.password_hash, "Ativo", ["Administrador", "UtilizadorRegistado"])
        with patch("auth_api.get_db_connection", side_effect=lambda: _fake_connection(row)):
            response = self.client.post(
                "/api/login",
                json={"email": "admin@alfas.test", "password": "Teste1234"},
            )

        self.assertEqual(response.status_code, 200)
        payload = jwt.decode(
            response.get_json()["token"],
            "test-secret-at-least-32-bytes-long",
            algorithms=["HS256"],
        )
        self.assertEqual(payload["roles"], ["Administrador", "UtilizadorRegistado"])

    def test_wrong_password_returns_401(self):
        row = (4, "Beatriz Sousa", "beatriz.sousa@alfas.test", self.password_hash, "Ativo", ["UtilizadorRegistado"])
        with patch("auth_api.get_db_connection", side_effect=lambda: _fake_connection(row)):
            response = self.client.post(
                "/api/login",
                json={"email": "beatriz.sousa@alfas.test", "password": "errada"},
            )

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.get_json()["error"]["code"], "invalid_credentials")

    def test_inactive_account_returns_403(self):
        row = (8, "Diogo Martins", "diogo.martins@alfas.test", self.password_hash, "PendenteEmail", ["UtilizadorRegistado"])
        with patch("auth_api.get_db_connection", side_effect=lambda: _fake_connection(row)):
            response = self.client.post(
                "/api/login",
                json={"email": "diogo.martins@alfas.test", "password": "Teste1234"},
            )

        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.get_json()["error"]["code"], "account_not_active")


if __name__ == "__main__":
    unittest.main()
