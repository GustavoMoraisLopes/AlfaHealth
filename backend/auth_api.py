"""Authentication API for ALFAS."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
import psycopg
from flask import Blueprint, current_app, jsonify, request

try:
    from .database import get_db_connection
except ImportError:
    from database import get_db_connection


def _json_error(code: str, message: str, status: int):
    return jsonify({"error": {"code": code, "message": message}}), status


def _payload():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return None, _json_error("invalid_json", "Envia as credenciais em JSON.", 400)
    return data, None


def create_auth_blueprint():
    api = Blueprint("auth_api", __name__, url_prefix="/api")

    @api.errorhandler(RuntimeError)
    def database_not_configured(error):
        return _json_error("database_not_configured", "A base de dados não está configurada.", 503)

    @api.errorhandler(psycopg.Error)
    def database_unavailable(error):
        current_app.logger.exception("Falha ao autenticar o utilizador.")
        return _json_error("database_unavailable", "Não foi possível consultar a base de dados.", 503)

    @api.post("/login")
    def login():
        data, error = _payload()
        if error:
            return error

        email = data.get("email", "").strip().lower() if isinstance(data.get("email"), str) else ""
        password = data.get("password")
        if not email or not isinstance(password, str) or not password:
            return _json_error("invalid_credentials", "Email ou palavra-passe incorretos.", 401)

        try:
            with get_db_connection() as connection:
                with connection.cursor() as cursor:
                    cursor.execute(
                        """
                        SELECT u.id, u.name, u.email, u.password, us.state,
                               COALESCE(
                                   array_agg(r.name ORDER BY r.id)
                                   FILTER (WHERE r.id IS NOT NULL),
                                   ARRAY[]::VARCHAR[]
                               ) AS roles
                          FROM users u
                          JOIN userstates us ON us.id = u.userstate_id
                          LEFT JOIN role_user ru ON ru.user_id = u.id
                          LEFT JOIN roles r ON r.id = ru.role_id
                         WHERE lower(u.email) = %s
                         GROUP BY u.id, u.name, u.email, u.password, us.state
                        """,
                        (email,),
                    )
                    user = cursor.fetchone()
        except RuntimeError:
            raise
        except psycopg.Error:
            raise

        if user is None:
            return _json_error("invalid_credentials", "Email ou palavra-passe incorretos.", 401)

        user_id, name, stored_email, password_hash, state, roles = user
        try:
            password_matches = bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
        except (AttributeError, ValueError):
            password_matches = False

        if not password_matches:
            return _json_error("invalid_credentials", "Email ou palavra-passe incorretos.", 401)

        if state != "Ativo":
            return _json_error("account_not_active", "A conta ainda não está ativa.", 403)

        now = datetime.now(timezone.utc)
        expires = now + timedelta(minutes=current_app.config["JWT_EXPIRATION_MINUTES"])
        token = jwt.encode(
            {
                "sub": str(user_id),
                "roles": roles,
                "iat": now,
                "exp": expires,
            },
            current_app.config["SECRET_KEY"],
            algorithm="HS256",
        )

        return jsonify(
            {
                "token": token,
                "expires_in": current_app.config["JWT_EXPIRATION_MINUTES"] * 60,
                "user": {
                    "id": user_id,
                    "name": name,
                    "email": stored_email,
                    "roles": roles,
                },
            }
        ), 200

    return api
