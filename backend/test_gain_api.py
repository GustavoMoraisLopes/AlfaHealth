"""Testes do endpoint do ganho de aprendizagem (US B021).

Usam uma ligação falsa: não precisam do PostgreSQL. A query em si foi testada
com o database/seed.sql (resultados esperados no fim desse ficheiro).
Correr na pasta backend com:  python -m unittest test_gain_api
"""

from __future__ import annotations

import unittest
from contextlib import contextmanager
from decimal import Decimal
from unittest.mock import patch

import psycopg

try:
    from .app import create_app
except ImportError:
    from app import create_app


class _FakeCursor:
    def __init__(self, rows):
        self.rows = rows

    def execute(self, sql, params=None):
        pass

    def fetchall(self):
        return self.rows

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        return False


class _FakeConnection:
    def __init__(self, rows):
        self.rows = rows

    def cursor(self):
        return _FakeCursor(self.rows)


# As 4 linhas que a query devolve com o seed.sql (o PostgreSQL devolve NUMERIC como Decimal).
LINHAS_SEED = [
    (4, "Beatriz Sousa", 2, "Alimentação equilibrada no dia a dia", Decimal("66.67"), Decimal("100.00"), Decimal("33.33"), Decimal("1.00")),
    (4, "Beatriz Sousa", 4, "Gerir a ansiedade nos testes", Decimal("33.33"), Decimal("100.00"), Decimal("66.67"), Decimal("1.00")),
    (5, "Rodrigo Pinto", 4, "Gerir a ansiedade nos testes", Decimal("33.33"), Decimal("100.00"), Decimal("66.67"), Decimal("1.00")),
    (6, "Tiago Ferreira", 4, "Gerir a ansiedade nos testes", Decimal("0.00"), Decimal("66.67"), Decimal("66.67"), Decimal("0.67")),
]


class GainApiTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app({"TESTING": True, "DATABASE_URL": "postgresql://test", "SECRET_KEY": "x" * 32})
        self.client = self.app.test_client()

    def _db(self, rows):
        @contextmanager
        def fake_connection():
            yield _FakeConnection(rows)

        return patch("gain_api.get_db_connection", side_effect=fake_connection)

    def test_devolve_o_ganho_de_cada_aluno_e_recurso(self):
        with self._db(LINHAS_SEED):
            response = self.client.get("/api/stats/gain")

        self.assertEqual(response.status_code, 200)
        dados = response.get_json()
        self.assertEqual(len(dados), 4)
        tiago = dados[3]
        self.assertEqual(tiago["aluno"], "Tiago Ferreira")
        self.assertEqual(tiago["pre"], 0.0)
        self.assertEqual(tiago["pos"], 66.67)
        self.assertEqual(tiago["ganho"], 66.67)
        self.assertEqual(tiago["ganho_normalizado"], 0.67)
        # Mesmo ganho absoluto que a Beatriz na ansiedade, mas ganho normalizado diferente.
        self.assertEqual(dados[1]["ganho"], tiago["ganho"])
        self.assertEqual(dados[1]["ganho_normalizado"], 1.0)

    def test_pre_100_da_ganho_normalizado_null(self):
        linha = (4, "Beatriz Sousa", 2, "Alimentação equilibrada no dia a dia", Decimal("100.00"), Decimal("100.00"), Decimal("0.00"), None)
        with self._db([linha]):
            response = self.client.get("/api/stats/gain")

        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.get_json()[0]["ganho_normalizado"])

    def test_sem_dados_devolve_lista_vazia(self):
        with self._db([]):
            response = self.client.get("/api/stats/gain")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), [])

    def test_base_de_dados_em_baixo_da_503(self):
        with patch("gain_api.get_db_connection", side_effect=psycopg.OperationalError("down")):
            response = self.client.get("/api/stats/gain")

        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.get_json()["error"]["code"], "database_unavailable")

    def test_sem_database_url_da_503(self):
        with patch("gain_api.get_db_connection", side_effect=RuntimeError("DATABASE_URL")):
            response = self.client.get("/api/stats/gain")

        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.get_json()["error"]["code"], "database_not_configured")


if __name__ == "__main__":
    unittest.main()
