"""Endpoints de estatísticas do dashboard (US B013, B014 e B015).

Cada rota corre uma só query e devolve JSON. As queries foram testadas no
pgAdmin com o database/seed.sql; os resultados esperados estão no fim desse
ficheiro e no README do backend.
"""

from __future__ import annotations

import psycopg
from flask import Blueprint, current_app, jsonify

try:
    from .database import get_db_connection
except ImportError:
    from database import get_db_connection


# B013: só conta quem tem o papel UtilizadorRegistado, em qualquer estado
# (o admin e o manager ficam de fora). Ativos = os registados no estado Ativo.
SQL_UTILIZADORES = """
    SELECT
        COUNT(*)                                   AS registados,
        COUNT(*) FILTER (WHERE us.state = 'Ativo') AS ativos
    FROM users u
    JOIN userstates us ON us.id = u.userstate_id
    WHERE EXISTS (
        SELECT 1
        FROM role_user ru
        JOIN roles r ON r.id = ru.role_id
        WHERE ru.user_id = u.id
          AND r.name = 'UtilizadorRegistado'
    )
"""

# B014: uma subquery por tabela. Juntar recursos e inscrições num só JOIN
# multiplicava as linhas e as contagens ficavam erradas.
SQL_RECURSOS = """
    SELECT
        (SELECT COUNT(*)
           FROM resources r
           JOIN resourcestates rs ON rs.id = r.resourcestate_id
          WHERE rs.state = 'Publicado')  AS recursos_publicados,
        (SELECT COUNT(*)
           FROM enrollments e
           JOIN enrollmentstates es ON es.id = e.enrollmentstate_id
          WHERE es.state <> 'Cancelado') AS inscricoes
"""

# B015: um recurso conta como concluído quando a inscrição tem certificado
# (tabela completions). Os LEFT JOIN mantêm o utilizador mesmo sem inscrições,
# para devolver 0; se o id não existir, a query não devolve nenhuma linha.
SQL_CONCLUIDOS = """
    SELECT
        u.id,
        COUNT(c.id) AS recursos_concluidos
    FROM users u
    LEFT JOIN enrollments e ON e.user_id = u.id
    LEFT JOIN completions c ON c.enrollment_id = e.id
    WHERE u.id = %s
    GROUP BY u.id
"""


def _erro(code: str, message: str, status: int):
    return jsonify({"error": {"code": code, "message": message}}), status


def _primeira_linha(sql: str, params: tuple | None = None):
    """Corre a query e devolve a primeira linha, ou None se não houver linhas."""
    with get_db_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(sql, params)
            return cursor.fetchone()


def create_stats_blueprint():
    api = Blueprint("stats_api", __name__, url_prefix="/api/stats")

    @api.errorhandler(RuntimeError)
    def base_de_dados_nao_configurada(error):
        # get_db_connection lança RuntimeError quando falta o DATABASE_URL.
        return _erro("database_not_configured", "A base de dados não está configurada.", 503)

    @api.errorhandler(psycopg.Error)
    def base_de_dados_indisponivel(error):
        current_app.logger.exception("Falha ao consultar as estatísticas.")
        return _erro("database_unavailable", "Não foi possível consultar a base de dados.", 503)

    @api.get("/users")
    def utilizadores():
        """B013: número total de utilizadores registados e ativos."""
        registados, ativos = _primeira_linha(SQL_UTILIZADORES)
        return jsonify({"registados": registados, "ativos": ativos})

    @api.get("/resources")
    def recursos():
        """B014: número total de recursos publicados e de inscrições (sem as canceladas)."""
        publicados, inscricoes = _primeira_linha(SQL_RECURSOS)
        return jsonify({"recursos_publicados": publicados, "inscricoes": inscricoes})

    @api.get("/users/<int:user_id>/completed")
    def recursos_concluidos(user_id: int):
        """B015: número de recursos concluídos por um utilizador."""
        # O id entra como parâmetro (%s) e nunca colado no texto do SQL.
        linha = _primeira_linha(SQL_CONCLUIDOS, (user_id,))
        if linha is None:
            return _erro("user_not_found", "Utilizador não encontrado.", 404)
        return jsonify({"user_id": linha[0], "recursos_concluidos": linha[1]})

    return api
