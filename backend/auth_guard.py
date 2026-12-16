"""Proteção das rotas com o token JWT do login (US B011).

As rotas que precisam de sessão iniciada usam @login_required. O decorador lê
o cabeçalho "Authorization: Bearer <token>", confirma a assinatura e a validade
do token e guarda o id do utilizador em g.user_id e os papéis em g.roles.
"""

from __future__ import annotations

from functools import wraps

import jwt
from flask import current_app, g, jsonify, request


def _unauthorized(code: str, message: str):
    return jsonify({"error": {"code": code, "message": message}}), 401


def login_required(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        scheme, _, token = request.headers.get("Authorization", "").partition(" ")
        token = token.strip()
        if scheme.lower() != "bearer" or not token:
            return _unauthorized("missing_token", "Inicia sessão para continuar.")

        try:
            payload = jwt.decode(
                token,
                current_app.config["SECRET_KEY"],
                algorithms=["HS256"],  # só o algoritmo usado no login; recusa tokens "alg: none"
                options={"require": ["sub", "exp"]},
            )
            user_id = int(payload["sub"])
        except jwt.ExpiredSignatureError:
            return _unauthorized("token_expired", "A sessão expirou. Inicia sessão outra vez.")
        except (jwt.InvalidTokenError, ValueError):
            return _unauthorized("invalid_token", "Sessão inválida. Inicia sessão outra vez.")

        g.user_id = user_id
        g.roles = payload.get("roles", [])
        return view(*args, **kwargs)

    return wrapper
