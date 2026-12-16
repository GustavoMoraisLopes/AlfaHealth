"""API do perfil do utilizador (US B012).

GET   /api/profile  devolve os dados de quem tem a sessão iniciada.
PATCH /api/profile  altera o nome, o género, o ano de escolaridade e o idioma.

O utilizador vem sempre do token (g.user_id) e nunca de um id no URL ou no
corpo do pedido. Assim ninguém consegue ver nem alterar o perfil de outra pessoa.
"""

from __future__ import annotations

import psycopg
from flask import Blueprint, current_app, g, jsonify, request

try:
    from .auth_guard import login_required
    from .database import get_db_connection
    from .registration_api import ALLOWED_GENDERS, ALLOWED_LANGUAGES, ALLOWED_SCHOOL_YEARS
except ImportError:
    from auth_guard import login_required
    from database import get_db_connection
    from registration_api import ALLOWED_GENDERS, ALLOWED_LANGUAGES, ALLOWED_SCHOOL_YEARS


# Campos que o utilizador pode mudar no perfil. Os outros ficam de fora:
# - email: é o login e teria de ser confirmado outra vez (fluxo da B010);
# - birth_date: decide se o aluno é menor e precisa de consentimento parental (RF02);
# - password, estado e papéis: têm fluxos próprios ou são geridos pelo administrador.
EDITABLE_FIELDS = ("name", "gender", "schoolyear", "language_code")

PROFILE_COLUMNS = (
    "id", "name", "email", "birth_date", "gender", "schoolyear",
    "language_code", "img_url", "state", "roles",
)

SQL_PERFIL = """
    SELECT u.id, u.name, u.email, u.birth_date, gd.gender, sy.schoolyear,
           lower(l.code) AS language_code, u.img_url, us.state,
           COALESCE(array_agg(r.name ORDER BY r.id) FILTER (WHERE r.id IS NOT NULL),
                    ARRAY[]::VARCHAR[]) AS roles
    FROM users u
    JOIN genders gd          ON gd.id = u.gender_id
    LEFT JOIN schoolyears sy ON sy.id = u.schoolyear_id  -- o admin e o manager não têm ano
    JOIN languages l         ON l.id = u.language_id
    JOIN userstates us       ON us.id = u.userstate_id
    LEFT JOIN role_user ru   ON ru.user_id = u.id
    LEFT JOIN roles r        ON r.id = ru.role_id
    WHERE u.id = %s
    GROUP BY u.id, gd.gender, sy.schoolyear, l.code, us.state
"""

# Um só UPDATE com os 4 campos: os que não vêm no pedido levam o valor atual.
# O texto (ex.: "Feminino") passa a id dentro da própria query.
SQL_ATUALIZAR = """
    UPDATE users
    SET name          = %s,
        gender_id     = (SELECT id FROM genders     WHERE gender     = %s),
        schoolyear_id = (SELECT id FROM schoolyears WHERE schoolyear = %s),
        language_id   = (SELECT id FROM languages   WHERE code       = upper(%s))
    WHERE id = %s
"""


def _json_error(code: str, message: str, status: int, field: str | None = None):
    error = {"code": code, "message": message}
    if field:
        error["field"] = field
    return jsonify({"error": error}), status


def _load_profile(cursor):
    cursor.execute(SQL_PERFIL, (g.user_id,))
    row = cursor.fetchone()
    if row is None:
        return None
    profile = dict(zip(PROFILE_COLUMNS, row))
    profile["birth_date"] = profile["birth_date"].isoformat()
    return profile


def _access_error(profile):
    # O token pode ser válido e a conta ter sido apagada ou bloqueada depois do login.
    if profile is None:
        return _json_error("invalid_token", "Sessão inválida. Inicia sessão outra vez.", 401)
    if profile["state"] != "Ativo":
        return _json_error("account_not_active", "A tua conta não está ativa.", 403)
    return None


def _validate_changes(data):
    """Devolve (alterações, erro). Usa as mesmas regras do registo (B010)."""
    not_editable = sorted(set(data) - set(EDITABLE_FIELDS))
    if not_editable:
        return None, _json_error(
            "field_not_editable", "Este campo não pode ser alterado no perfil.", 400, not_editable[0]
        )
    if not data:
        return None, _json_error("nothing_to_update", "Indica pelo menos um campo para alterar.", 400)

    changes = {}
    if "name" in data:
        name = data["name"].strip() if isinstance(data["name"], str) else ""
        if not name or len(name) > 100:
            return None, _json_error("invalid_name", "Indica um nome até 100 caracteres.", 400, "name")
        changes["name"] = name
    if "gender" in data:
        if not isinstance(data["gender"], str) or data["gender"] not in ALLOWED_GENDERS:
            return None, _json_error("invalid_gender", "Seleciona uma opção de género válida.", 400, "gender")
        changes["gender"] = data["gender"]
    if "schoolyear" in data:
        schoolyear = data["schoolyear"]
        if schoolyear is not None and (not isinstance(schoolyear, str) or schoolyear not in ALLOWED_SCHOOL_YEARS):
            return None, _json_error(
                "invalid_schoolyear", "Seleciona um ano de escolaridade válido.", 400, "schoolyear"
            )
        changes["schoolyear"] = schoolyear
    if "language_code" in data:
        code = data["language_code"].strip().lower() if isinstance(data["language_code"], str) else ""
        if code not in ALLOWED_LANGUAGES:
            return None, _json_error("invalid_language", "Seleciona português ou inglês.", 400, "language_code")
        changes["language_code"] = code
    return changes, None


def create_profile_blueprint():
    api = Blueprint("profile_api", __name__, url_prefix="/api/profile")

    @api.errorhandler(RuntimeError)
    def database_not_configured(error):
        return _json_error("database_not_configured", "A base de dados não está configurada.", 503)

    @api.errorhandler(psycopg.Error)
    def database_unavailable(error):
        current_app.logger.exception("Falha ao consultar o perfil.")
        return _json_error("database_unavailable", "Não foi possível consultar a base de dados.", 503)

    @api.get("")
    @login_required
    def get_profile():
        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                profile = _load_profile(cursor)

        error = _access_error(profile)
        if error:
            return error
        return jsonify(profile), 200

    @api.patch("")
    @login_required
    def update_profile():
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return _json_error("invalid_json", "Envia os dados do perfil em JSON.", 400)
        changes, error = _validate_changes(data)
        if error:
            return error

        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                profile = _load_profile(cursor)
                error = _access_error(profile)
                if error:
                    return error

                new = {field: changes.get(field, profile[field]) for field in EDITABLE_FIELDS}
                # Um aluno tem sempre ano de escolaridade; só o admin e o manager ficam sem ele.
                if new["schoolyear"] is None and "UtilizadorRegistado" in profile["roles"]:
                    return _json_error(
                        "invalid_schoolyear", "Seleciona um ano de escolaridade válido.", 400, "schoolyear"
                    )

                cursor.execute(
                    SQL_ATUALIZAR,
                    (new["name"], new["gender"], new["schoolyear"], new["language_code"], g.user_id),
                )
                profile = _load_profile(cursor)

        return jsonify(profile), 200

    return api
