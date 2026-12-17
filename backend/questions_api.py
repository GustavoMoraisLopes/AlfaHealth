"""Estatísticas de respostas por pergunta (B022)."""

from __future__ import annotations

import psycopg
from flask import Blueprint, current_app, jsonify

try:
    from .database import get_db_connection
except ImportError:
    from database import get_db_connection


SQL_PERGUNTAS = """
    WITH question_totals AS (
        SELECT
            r.id AS resource_id,
            r.name AS resource,
            qt.type AS quiz_type,
            q.id AS question_id,
            q.title AS question,
            COUNT(aa.id) FILTER (WHERE aa.is_correct IS TRUE) AS correct_answers,
            COUNT(aa.id) AS total_answers
        FROM questions q
        JOIN quizzes qu ON qu.id = q.quiz_id
        JOIN quiztypes qt ON qt.id = qu.quiztype_id
        JOIN resources r ON r.id = qu.resource_id
        LEFT JOIN quiz_attempts qa
            ON qa.quiz_id = qu.id
           AND qa.submitted_at IS NOT NULL
        LEFT JOIN attempt_answers aa
            ON aa.quiz_attempt_id = qa.id
           AND aa.question_id = q.id
        GROUP BY r.id, r.name, qt.type, q.id, q.title
    ), question_rates AS (
        SELECT
            *,
            CASE
                WHEN total_answers = 0 THEN NULL
                ELSE 100.0 * correct_answers / total_answers
            END AS exact_percentage
        FROM question_totals
    )
    SELECT
        resource_id,
        resource,
        quiz_type,
        question_id,
        question,
        correct_answers,
        total_answers,
        ROUND(exact_percentage, 2) AS correct_percentage,
        CASE
            -- Limiares aprovados na B022: <3 dados, >85% fácil, <30% difícil.
            WHEN total_answers < 3 THEN 'poucos dados'
            WHEN exact_percentage > 85 THEN 'fácil'
            WHEN exact_percentage < 30 THEN 'difícil'
            ELSE 'normal'
        END AS classification
    FROM question_rates
    ORDER BY resource, quiz_type, question_id
"""


def create_questions_blueprint():
    api = Blueprint("questions_api", __name__, url_prefix="/api/stats")

    @api.errorhandler(RuntimeError)
    def base_de_dados_nao_configurada(error):
        return jsonify({
            "error": {
                "code": "database_not_configured",
                "message": "A base de dados não está configurada.",
            }
        }), 503

    @api.errorhandler(psycopg.Error)
    def base_de_dados_indisponivel(error):
        current_app.logger.exception("Falha ao consultar as estatísticas por pergunta.")
        return jsonify({
            "error": {
                "code": "database_unavailable",
                "message": "Não foi possível consultar as estatísticas por pergunta.",
            }
        }), 503

    @api.get("/questions")
    def estatisticas_por_pergunta():
        """Devolve a taxa de acerto e a classificação de cada pergunta."""
        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute(SQL_PERGUNTAS)
                rows = cursor.fetchall()

        return jsonify([
            {
                "resource_id": row[0],
                "resource": row[1],
                "quiz_type": row[2],
                "question_id": row[3],
                "question": row[4],
                "correct_answers": row[5],
                "total_answers": row[6],
                # Psycopg devolve NUMERIC como Decimal; converter evita que o
                # Flask o serialize como texto em vez de número JSON.
                "correct_percentage": float(row[7]) if row[7] is not None else None,
                "classification": row[8],
            }
            for row in rows
        ])

    return api
