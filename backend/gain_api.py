"""Ganho de aprendizagem por aluno e recurso (US B021).

Compara a nota do diagnóstico (pré) com a nota do questionário final (pós)
de cada aluno em cada recurso, como pede a especificação:
- ganho absoluto = pós − pré;
- ganho normalizado g = (pós − pré) / (100 − pré), a fração do que faltava
  aprender que foi mesmo aprendida. Permite comparar alunos que partiram de
  notas diferentes.

Os resultados esperados com o database/seed.sql estão no fim desse ficheiro.
"""

from __future__ import annotations

import psycopg
from flask import Blueprint, current_app, jsonify

try:
    from .database import get_db_connection
except ImportError:
    from database import get_db_connection


# Pré: a 1.ª tentativa de diagnóstico SUBMETIDA (uma abandonada não tem nota e
# não conta, RNF-R01). Pós: a tentativa final submetida (o final só tem uma,
# P2; se houvesse mais, contava a última). Só entram alunos com as duas.
# Se pré = 100 não há nada para aprender e o ganho normalizado fica NULL,
# em vez de dividir por zero.
SQL_GANHO = """
    WITH tentativas AS (
        SELECT qa.user_id, z.resource_id, qt.type AS tipo,
               qa.attempt_number, qa.grade
        FROM quiz_attempts qa
        JOIN quizzes   z  ON z.id  = qa.quiz_id
        JOIN quiztypes qt ON qt.id = z.quiztype_id
        WHERE qa.submitted_at IS NOT NULL
    ),
    pre AS (
        SELECT DISTINCT ON (user_id, resource_id) user_id, resource_id, grade
        FROM tentativas
        WHERE tipo = 'Diagnóstico'
        ORDER BY user_id, resource_id, attempt_number
    ),
    pos AS (
        SELECT DISTINCT ON (user_id, resource_id) user_id, resource_id, grade
        FROM tentativas
        WHERE tipo = 'Final'
        ORDER BY user_id, resource_id, attempt_number DESC
    )
    SELECT
        u.id                  AS user_id,
        u.name                AS aluno,
        r.id                  AS resource_id,
        r.name                AS recurso,
        pre.grade             AS pre,
        pos.grade             AS pos,
        pos.grade - pre.grade AS ganho,
        CASE WHEN pre.grade = 100 THEN NULL
             ELSE ROUND((pos.grade - pre.grade) / (100 - pre.grade), 2)
        END                   AS ganho_normalizado
    FROM pre
    JOIN pos       ON pos.user_id = pre.user_id AND pos.resource_id = pre.resource_id
    JOIN users     u ON u.id = pre.user_id
    JOIN resources r ON r.id = pre.resource_id
    ORDER BY u.name, r.name
"""


def _erro(code: str, message: str, status: int):
    return jsonify({"error": {"code": code, "message": message}}), status


def _numero(valor):
    """Converte o NUMERIC do PostgreSQL para número no JSON (None fica null)."""
    return None if valor is None else float(valor)


def create_gain_blueprint():
    api = Blueprint("gain_api", __name__, url_prefix="/api/stats")

    @api.errorhandler(RuntimeError)
    def base_de_dados_nao_configurada(error):
        # get_db_connection lança RuntimeError quando falta o DATABASE_URL.
        return _erro("database_not_configured", "A base de dados não está configurada.", 503)

    @api.errorhandler(psycopg.Error)
    def base_de_dados_indisponivel(error):
        current_app.logger.exception("Falha ao calcular o ganho de aprendizagem.")
        return _erro("database_unavailable", "Não foi possível consultar a base de dados.", 503)

    @api.get("/gain")
    def ganho_de_aprendizagem():
        """B021: ganho absoluto e normalizado por aluno e recurso."""
        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute(SQL_GANHO)
                linhas = cursor.fetchall()

        return jsonify([
            {
                "user_id": user_id,
                "aluno": aluno,
                "resource_id": resource_id,
                "recurso": recurso,
                "pre": _numero(pre),
                "pos": _numero(pos),
                "ganho": _numero(ganho),
                "ganho_normalizado": _numero(normalizado),
            }
            for user_id, aluno, resource_id, recurso, pre, pos, ganho, normalizado in linhas
        ])

    return api
