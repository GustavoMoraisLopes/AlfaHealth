"""Registration and parental-consent API for the ALFAS Sprint B prototype.

Run locally from this directory with:
    flask --app registration_api:create_app run --port 5000

This module is kept separate from app.py so it can be registered in the shared
Flask application without taking ownership of the B020 application scaffold.
"""

from __future__ import annotations

import hashlib
import os
import re
import secrets
import smtplib
from datetime import date, datetime, timezone
from email.message import EmailMessage
from urllib.parse import urlencode
from zoneinfo import ZoneInfo

import bcrypt
import psycopg
from flask import Blueprint, Flask, current_app, jsonify, request
from dotenv import load_dotenv
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from psycopg.errors import UniqueViolation

try:  
    from .database import get_db_connection
except ImportError:
    from database import get_db_connection


EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
ALLOWED_GENDERS = {"Masculino", "Feminino", "Outro", "PrefiroNãoDizer"}
ALLOWED_SCHOOL_YEARS = {f"{year}.º ano" for year in range(7, 13)}
ALLOWED_LANGUAGES = {"pt", "en"}


def _json_error(code: str, message: str, status: int, field: str | None = None):
    error = {"code": code, "message": message}
    if field:
        error["field"] = field
    return jsonify({"error": error}), status


def _payload():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return None, _json_error("invalid_json", "Envia os dados do formulário em JSON.", 400)
    return data, None


def _calculate_age(birth_date: date, today: date | None = None) -> int:
    today = today or datetime.now(timezone.utc).date()
    return today.year - birth_date.year - (
        (today.month, today.day) < (birth_date.month, birth_date.day)
    )


def _parse_birth_date(value):
    if not isinstance(value, str):
        return None
    try:
        parsed = date.fromisoformat(value)
    except ValueError:
        return None
    if parsed > datetime.now(timezone.utc).date():
        return None
    return parsed


def _serializer(purpose: str):
    return URLSafeTimedSerializer(current_app.config["SECRET_KEY"], salt=f"alfas-{purpose}-v1")


def _send_email(recipient: str, subject: str, body: str):
    """Send mail via configured SMTP; in local development log the link instead."""
    host = current_app.config.get("SMTP_HOST")
    if not host:
        if current_app.config["ENVIRONMENT"] == "production":
            raise RuntimeError("SMTP_HOST tem de estar configurado em produção.")
        current_app.logger.warning("Email de desenvolvimento para %s:\n%s", recipient, body)
        return

    message = EmailMessage()
    message["From"] = current_app.config["EMAIL_FROM"]
    message["To"] = recipient
    message["Subject"] = subject
    message.set_content(body)

    port = current_app.config["SMTP_PORT"]
    with smtplib.SMTP(host, port, timeout=15) as smtp:
        if current_app.config["SMTP_USE_TLS"]:
            smtp.starttls()
        username = current_app.config.get("SMTP_USERNAME")
        password = current_app.config.get("SMTP_PASSWORD")
        if username and password:
            smtp.login(username, password)
        smtp.send_message(message)


def _frontend_link(path: str, token: str):
    query = urlencode({"token": token})
    return f"{current_app.config['FRONTEND_URL'].rstrip('/')}{path}?{query}"


def _db_connection():
    return get_db_connection()


def _lookup_id(cursor, table: str, column: str, value: str):
    # Table/column values come only from the fixed allowlisted call sites below.
    cursor.execute(f"SELECT id FROM {table} WHERE {column} = %s", (value,))
    result = cursor.fetchone()
    return result[0] if result else None


def _minor_from_user(cursor, user_id: int):
    cursor.execute("SELECT birth_date FROM users WHERE id = %s", (user_id,))
    row = cursor.fetchone()
    return _calculate_age(row[0]) < 18 if row else False


def _cleanup_expired_requests(cursor):
    """Remove users whose initial parental-consent request expired.

    Called opportunistically on API writes. A scheduled invocation is still
    needed if the team requires deletion exactly at expiry during idle periods.
    """
    cursor.execute(
        """DELETE FROM users u
           USING parental_consents pc, userstates us
           WHERE pc.user_id = u.id
             AND us.id = u.userstate_id
             AND us.state = 'PendenteConsentimento'
             AND pc.consented_at IS NULL
             AND pc.revoked_at IS NULL
             AND pc.expires_at <= now()"""
    )
    deleted = cursor.rowcount
    cursor.execute(
        """DELETE FROM users u
           USING userstates us
           WHERE us.id = u.userstate_id
             AND us.state = 'PendenteConsentimento'
             AND u.email_verified_at <= now() - (%s * interval '1 second')
             AND NOT EXISTS (SELECT 1 FROM parental_consents pc WHERE pc.user_id = u.id)""",
        (current_app.config["GUARDIAN_DETAILS_TTL_SECONDS"],),
    )
    return deleted + cursor.rowcount


def create_registration_blueprint():
    api = Blueprint("registration_api", __name__, url_prefix="/api/register")

    @api.post("")
    def register():
        data, error = _payload()
        if error:
            return error

        name = data.get("name", "").strip() if isinstance(data.get("name"), str) else ""
        email = data.get("email", "").strip().lower() if isinstance(data.get("email"), str) else ""
        password = data.get("password", "")
        birth_date = _parse_birth_date(data.get("birth_date"))
        gender = data.get("gender")
        schoolyear = data.get("schoolyear")
        language_code = data.get("language_code", "pt")
        language_code = language_code.strip().lower() if isinstance(language_code, str) else ""

        if not name or len(name) > 100:
            return _json_error("invalid_name", "Indica um nome até 100 caracteres.", 400, "name")
        if len(email) > 255 or not EMAIL_RE.fullmatch(email):
            return _json_error("invalid_email", "Indica um endereço de email válido.", 400, "email")
        if not isinstance(password, str) or len(password) < 8:
            return _json_error("weak_password", "A palavra-passe deve ter pelo menos 8 caracteres.", 400, "password")
        if len(password.encode("utf-8")) > 72:
            return _json_error("weak_password", "A palavra-passe não pode exceder 72 bytes.", 400, "password")
        if not birth_date:
            return _json_error("invalid_birth_date", "Indica uma data de nascimento válida.", 400, "birth_date")
        minimum_age = current_app.config["MINIMUM_REGISTRATION_AGE"]
        if _calculate_age(birth_date) < minimum_age:
            return _json_error(
                "age_below_minimum",
                f"A plataforma destina-se a alunos com pelo menos {minimum_age} anos.",
                400,
                "birth_date",
            )
        if gender not in ALLOWED_GENDERS:
            return _json_error("invalid_gender", "Seleciona uma opção de género válida.", 400, "gender")
        if schoolyear not in ALLOWED_SCHOOL_YEARS:
            return _json_error("invalid_schoolyear", "Seleciona um ano de escolaridade válido.", 400, "schoolyear")
        if language_code not in ALLOWED_LANGUAGES:
            return _json_error("invalid_language", "Seleciona português ou inglês.", 400)
        if data.get("privacy_accepted") is not True:
            return _json_error("privacy_required", "Confirma que leste a informação de privacidade.", 400, "privacy_accepted")

        password_hash = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("ascii")
        email_token = _serializer("email-verification").dumps({"purpose": "email", "email": email})

        try:
            with _db_connection() as connection:
                with connection.cursor() as cursor:
                    _cleanup_expired_requests(cursor)
                    cursor.execute("SELECT 1 FROM users WHERE lower(email) = %s", (email,))
                    if cursor.fetchone():
                        return _json_error("email_in_use", "Já existe uma conta com este email.", 409, "email")

                    state_id = _lookup_id(cursor, "userstates", "state", "PendenteEmail")
                    gender_id = _lookup_id(cursor, "genders", "gender", gender)
                    schoolyear_id = _lookup_id(cursor, "schoolyears", "schoolyear", schoolyear)
                    language_id = _lookup_id(cursor, "languages", "code", language_code.upper())
                    role_id = _lookup_id(cursor, "roles", "name", "UtilizadorRegistado")
                    if not all((state_id, gender_id, schoolyear_id, language_id, role_id)):
                        current_app.logger.error("Dados de referência em falta; confirma database/seed.sql.")
                        return _json_error("reference_data_missing", "A configuração inicial da base de dados está incompleta.", 503)

                    cursor.execute(
                        """INSERT INTO users
                           (name, gender_id, schoolyear_id, birth_date, email, password, userstate_id, language_id)
                           VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                           RETURNING id""",
                        (name, gender_id, schoolyear_id, birth_date, email, password_hash, state_id, language_id),
                    )
                    user_id = cursor.fetchone()[0]
                    cursor.execute("INSERT INTO role_user (role_id, user_id) VALUES (%s, %s)", (role_id, user_id))
        except UniqueViolation:
            return _json_error("email_in_use", "Já existe uma conta com este email.", 409, "email")
        except (psycopg.Error, RuntimeError):
            current_app.logger.exception("Falha ao criar a conta.")
            return _json_error("registration_unavailable", "Não foi possível concluir o registo. Tenta novamente.", 503)

        link = _frontend_link("/registo/confirmar-email", email_token)
        try:
            _send_email(
                email,
                "Confirma o teu email — ALFAS",
                f"Olá {name},\n\nConfirma o teu email para continuares o registo: {link}\n\nSe não pediste esta conta, ignora esta mensagem.",
            )
        except Exception:
            current_app.logger.exception("A conta foi criada, mas o email de confirmação não foi enviado.")
            return _json_error("email_delivery_failed", "Não conseguimos enviar o email. Pede um novo link e tenta novamente.", 503)

        return jsonify({"message": "Conta criada. Confirma o email para continuares.", "next_step": "email_verification"}), 201

    @api.post("/resend-verification")
    def resend_verification():
        data, error = _payload()
        if error:
            return error
        email = data.get("email", "").strip().lower() if isinstance(data.get("email"), str) else ""
        if not EMAIL_RE.fullmatch(email) or len(email) > 255:
            return _json_error("invalid_email", "Indica um endereço de email válido.", 400, "email")

        # Return the same response for unknown and eligible addresses.
        email_to_send = None
        try:
            with _db_connection() as connection, connection.cursor() as cursor:
                _cleanup_expired_requests(cursor)
                cursor.execute(
                    """SELECT u.id, u.name, u.birth_date, u.email_verified_at, us.state
                       FROM users u JOIN userstates us ON us.id = u.userstate_id
                       WHERE lower(u.email) = %s""",
                    (email,),
                )
                user = cursor.fetchone()
                if user:
                    user_id, name, birth_date, verified_at, state = user
                    if not verified_at:
                        email_to_send = (name, False)
                    elif state == "PendenteConsentimento" and _calculate_age(birth_date) < 18:
                        cursor.execute(
                            """SELECT 1 FROM parental_consents
                               WHERE user_id = %s AND consented_at IS NULL
                                 AND revoked_at IS NULL AND expires_at > now()""",
                            (user_id,),
                        )
                        if not cursor.fetchone():
                            email_to_send = (name, True)
        except (psycopg.Error, RuntimeError):
            current_app.logger.exception("Falha ao procurar conta pendente de confirmação.")
            return _json_error("verification_unavailable", "Não foi possível processar o pedido.", 503)

        if email_to_send:
            name, resume_registration = email_to_send
            token = _serializer("email-verification").dumps({"purpose": "email", "email": email})
            link = _frontend_link("/registo/confirmar-email", token)
            if resume_registration:
                subject = "Continua o teu registo — ALFAS"
                body = f"Olá {name},\n\nUsa este link para continuares o registo e indicares os dados do encarregado: {link}"
            else:
                subject = "Novo link de confirmação — ALFAS"
                body = f"Olá {name},\n\nUsa este link para confirmar o teu email: {link}"
            try:
                _send_email(email, subject, body)
            except Exception:
                current_app.logger.exception("Não foi possível enviar o link de continuação.")
        return jsonify({"message": "Se existir uma conta pendente para esse endereço, será enviado um novo link."}), 202

    @api.post("/verify-email")
    def verify_email():
        data, error = _payload()
        if error:
            return error
        token = data.get("token")
        if not isinstance(token, str) or not token:
            return _json_error("invalid_token", "O link de confirmação é inválido.", 400)
        try:
            token_data = _serializer("email-verification").loads(
                token, max_age=current_app.config["EMAIL_VERIFICATION_TTL_SECONDS"]
            )
        except SignatureExpired:
            return _json_error("token_expired", "O link expirou. Pede um novo email de confirmação.", 400)
        except BadSignature:
            return _json_error("invalid_token", "O link de confirmação é inválido.", 400)

        if token_data.get("purpose") != "email":
            return _json_error("invalid_token", "O link de confirmação é inválido.", 400)
        email = token_data.get("email")

        try:
            with _db_connection() as connection:
                with connection.cursor() as cursor:
                    _cleanup_expired_requests(cursor)
                    cursor.execute("SELECT id, birth_date, email_verified_at FROM users WHERE lower(email) = %s FOR UPDATE", (email,))
                    user = cursor.fetchone()
                    if not user:
                        return _json_error("invalid_token", "A conta associada a este link não existe.", 404)
                    user_id, birth_date, verified_at = user
                    if verified_at:
                        if _calculate_age(birth_date) < 18:
                            cursor.execute(
                                """SELECT 1 FROM parental_consents
                                   WHERE user_id = %s AND consented_at IS NULL AND expires_at > now()""",
                                (user_id,),
                            )
                            if cursor.fetchone():
                                response = {"message": "O email já foi confirmado. Aguarda a resposta do encarregado.", "next_step": "consent_pending"}
                            else:
                                state_id = _lookup_id(cursor, "userstates", "state", "PendenteConsentimento")
                                cursor.execute("SELECT userstate_id FROM users WHERE id = %s", (user_id,))
                                current_state = cursor.fetchone()[0]
                                if state_id and current_state == state_id:
                                    details_token = _serializer("guardian-details").dumps(
                                        {"purpose": "guardian-details", "user_id": user_id}
                                    )
                                    response = {
                                        "message": "O email já foi confirmado. Continua com os dados do encarregado.",
                                        "next_step": "guardian_details",
                                        "registration_token": details_token,
                                    }
                                else:
                                    response = {"message": "O email já foi confirmado.", "next_step": "complete"}
                        else:
                            response = {"message": "O email já foi confirmado.", "next_step": "complete"}
                        return jsonify(response), 200

                    age = _calculate_age(birth_date)
                    if age < 18:
                        state_id = _lookup_id(cursor, "userstates", "state", "PendenteConsentimento")
                        if not state_id:
                            return _json_error("reference_data_missing", "Falta o estado PendenteConsentimento na base de dados.", 503)
                        cursor.execute(
                            "UPDATE users SET email_verified_at = now(), userstate_id = %s WHERE id = %s",
                            (state_id, user_id),
                        )
                        details_token = _serializer("guardian-details").dumps(
                            {"purpose": "guardian-details", "user_id": user_id}
                        )
                        response = {
                            "message": "Email confirmado. Indica os dados do encarregado para pedir o consentimento.",
                            "next_step": "guardian_details",
                            "registration_token": details_token,
                        }
                    else:
                        state_id = _lookup_id(cursor, "userstates", "state", "Ativo")
                        if not state_id:
                            return _json_error("reference_data_missing", "Falta o estado Ativo na base de dados.", 503)
                        cursor.execute(
                            "UPDATE users SET email_verified_at = now(), userstate_id = %s WHERE id = %s",
                            (state_id, user_id),
                        )
                        response = {"message": "Email confirmado. A tua conta está ativa.", "next_step": "complete"}
            return jsonify(response), 200
        except (psycopg.Error, RuntimeError):
            current_app.logger.exception("Falha ao confirmar o email.")
            return _json_error("verification_unavailable", "Não foi possível confirmar o email. Tenta novamente.", 503)

    @api.post("/guardian-details")
    def submit_guardian_details():
        data, error = _payload()
        if error:
            return error
        details_token = data.get("registration_token")
        guardian_name = data.get("guardian_name", "").strip() if isinstance(data.get("guardian_name"), str) else ""
        guardian_email = data.get("guardian_email", "").strip().lower() if isinstance(data.get("guardian_email"), str) else ""
        if not isinstance(details_token, str) or not details_token:
            return _json_error("invalid_token", "Confirma primeiro o email do aluno.", 401)
        if not guardian_name or len(guardian_name) > 100:
            return _json_error("invalid_guardian_name", "Indica o nome do encarregado.", 400, "guardian_name")
        if len(guardian_email) > 255 or not EMAIL_RE.fullmatch(guardian_email):
            return _json_error("invalid_guardian_email", "Indica um email válido para o encarregado.", 400, "guardian_email")
        try:
            token_data = _serializer("guardian-details").loads(
                details_token, max_age=current_app.config["GUARDIAN_DETAILS_TTL_SECONDS"]
            )
        except (SignatureExpired, BadSignature):
            return _json_error("invalid_token", "A autorização expirou. Confirma novamente o email do aluno.", 401)
        user_id = token_data.get("user_id")
        if token_data.get("purpose") != "guardian-details" or not user_id:
            return _json_error("invalid_token", "A autorização é inválida.", 401)

        consent_token = secrets.token_urlsafe(32)
        consent_hash = hashlib.sha256(consent_token.encode("utf-8")).hexdigest()
        ttl_days = current_app.config["PARENTAL_CONSENT_TTL_DAYS"]
        try:
            with _db_connection() as connection:
                with connection.cursor() as cursor:
                    _cleanup_expired_requests(cursor)
                    cursor.execute(
                        """SELECT email, birth_date, email_verified_at FROM users
                           WHERE id = %s AND userstate_id = (SELECT id FROM userstates WHERE state = 'PendenteConsentimento')
                           FOR UPDATE""",
                        (user_id,),
                    )
                    user = cursor.fetchone()
                    if not user or not user[2] or _calculate_age(user[1]) >= 18:
                        return _json_error("registration_not_pending", "Esta conta já não aguarda consentimento parental.", 409)
                    if guardian_email == user[0].strip().lower():
                        return _json_error(
                            "guardian_email_matches_student",
                            "O email do encarregado tem de ser diferente do email do aluno.",
                            400,
                            "guardian_email",
                        )
                    cursor.execute(
                        "SELECT 1 FROM parental_consents WHERE user_id = %s AND consented_at IS NULL AND expires_at > now()",
                        (user_id,),
                    )
                    if cursor.fetchone():
                        return _json_error("consent_request_exists", "Já existe um pedido de consentimento pendente.", 409)
                    cursor.execute(
                        """INSERT INTO parental_consents
                           (user_id, guardian_name, guardian_email, token_hash, expires_at)
                           VALUES (%s, %s, %s, %s, now() + (%s * interval '1 day'))
                           RETURNING id, expires_at""",
                        (user_id, guardian_name, guardian_email, consent_hash, ttl_days),
                    )
                    consent_id, expires_at = cursor.fetchone()
                    cursor.execute("SELECT name FROM users WHERE id = %s", (user_id,))
                    student_name = cursor.fetchone()[0]
        except (psycopg.Error, RuntimeError):
            current_app.logger.exception("Falha ao criar o pedido de consentimento.")
            return _json_error("consent_request_unavailable", "Não foi possível criar o pedido. Tenta novamente.", 503)

        link = _frontend_link("/registo/confirmar-consentimento", consent_token)
        expiry_local = expires_at.astimezone(ZoneInfo("Europe/Lisbon"))
        expiry_display = f"{expiry_local:%d/%m/%Y às %H:%M} (hora de Portugal continental)"
        try:
            _send_email(
                guardian_email,
                "Pedido de consentimento parental — ALFAS",
                f"Olá {guardian_name},\n\nFoi pedido consentimento para ativar a conta de {student_name}.\nConfirma apenas se reconheces o pedido: {link}\n\nO pedido expira em {expiry_display}.",
            )
        except Exception:
            current_app.logger.exception("O pedido foi criado, mas o email ao encarregado não foi enviado.")
            try:
                with _db_connection() as connection, connection.cursor() as cursor:
                    cursor.execute(
                        "DELETE FROM parental_consents WHERE id = %s AND consented_at IS NULL",
                        (consent_id,),
                    )
            except psycopg.Error:
                current_app.logger.exception("Não foi possível reverter o pedido sem email enviado.")
            return _json_error("email_delivery_failed", "O pedido foi criado, mas não conseguimos enviar o email.", 503)

        return jsonify({"message": "Pedido enviado ao encarregado.", "next_step": "parental_consent"}), 201

    @api.post("/confirm-consent")
    def confirm_consent():
        data, error = _payload()
        if error:
            return error
        token = data.get("token")
        if not isinstance(token, str) or not token:
            return _json_error("invalid_token", "O link de consentimento é inválido.", 400)
        token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
        try:
            with _db_connection() as connection:
                with connection.cursor() as cursor:
                    _cleanup_expired_requests(cursor)
                    cursor.execute(
                        """SELECT pc.id, pc.user_id FROM parental_consents pc
                           WHERE pc.token_hash = %s AND pc.consented_at IS NULL
                             AND pc.revoked_at IS NULL AND pc.expires_at > now()
                           FOR UPDATE""",
                        (token_hash,),
                    )
                    consent = cursor.fetchone()
                    if not consent:
                        return _json_error("invalid_or_expired_consent", "O pedido já foi usado ou expirou.", 400)
                    consent_id, user_id = consent
                    active_id = _lookup_id(cursor, "userstates", "state", "Ativo")
                    if not active_id:
                        return _json_error("reference_data_missing", "Falta o estado Ativo na base de dados.", 503)
                    cursor.execute("UPDATE parental_consents SET consented_at = now() WHERE id = %s", (consent_id,))
                    cursor.execute(
                        "UPDATE users SET userstate_id = %s WHERE id = %s AND email_verified_at IS NOT NULL",
                        (active_id, user_id),
                    )
                    if cursor.rowcount != 1:
                        raise RuntimeError("A conta não está pronta para ativação.")
        except (psycopg.Error, RuntimeError):
            current_app.logger.exception("Falha ao confirmar consentimento parental.")
            return _json_error("consent_confirmation_unavailable", "Não foi possível confirmar o consentimento.", 503)
        return jsonify({"message": "Consentimento confirmado. A conta está ativa.", "next_step": "complete"}), 200

    @api.post("/consent-details")
    def consent_details():
        data, error = _payload()
        if error:
            return error
        token = data.get("token")
        if not isinstance(token, str) or not token:
            return _json_error("invalid_token", "O link de consentimento é inválido.", 400)
        token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
        try:
            with _db_connection() as connection, connection.cursor() as cursor:
                _cleanup_expired_requests(cursor)
                cursor.execute(
                    """SELECT u.name, pc.expires_at
                       FROM parental_consents pc
                       JOIN users u ON u.id = pc.user_id
                       WHERE pc.token_hash = %s AND pc.consented_at IS NULL
                         AND pc.revoked_at IS NULL AND pc.expires_at > now()""",
                    (token_hash,),
                )
                row = cursor.fetchone()
        except (psycopg.Error, RuntimeError):
            current_app.logger.exception("Falha ao consultar o pedido de consentimento.")
            return _json_error("consent_details_unavailable", "Não foi possível abrir o pedido.", 503)
        if not row:
            return _json_error("invalid_or_expired_consent", "O pedido já foi usado ou expirou.", 404)
        student_name, expires_at = row
        response = jsonify({
            "student_name": student_name,
            "expires_at": expires_at.astimezone(timezone.utc).isoformat(),
        })
        response.headers["Cache-Control"] = "no-store"
        return response, 200

    return api


def create_app(test_config=None):
    load_dotenv()
    app = Flask(__name__)
    environment = os.getenv("ALFAS_ENV", "development")
    secret_key = os.getenv("SECRET_KEY")
    minimum_age_value = os.getenv("MINIMUM_REGISTRATION_AGE")
    if not secret_key and environment == "production":
        raise RuntimeError("SECRET_KEY tem de estar configurado em produção.")
    if secret_key and len(secret_key.encode("utf-8")) < 32:
        if environment == "production":
            raise RuntimeError("SECRET_KEY deve ter pelo menos 32 caracteres em produção.")
    if environment == "production" and not minimum_age_value:
        raise RuntimeError("MINIMUM_REGISTRATION_AGE tem de ser definido e aprovado antes da produção.")
    try:
        minimum_registration_age = int(minimum_age_value or "11")
    except ValueError as error:
        raise RuntimeError("MINIMUM_REGISTRATION_AGE tem de ser um número inteiro.") from error
    if not 1 <= minimum_registration_age < 18:
        raise RuntimeError("MINIMUM_REGISTRATION_AGE tem de estar entre 1 e 17.")

    app.config.from_mapping(
        ENVIRONMENT=environment,
        SECRET_KEY=secret_key or secrets.token_urlsafe(32),
        DATABASE_URL=os.getenv("DATABASE_URL"),
        FRONTEND_URL=os.getenv("FRONTEND_URL", "http://localhost:5173"),
        EMAIL_FROM=os.getenv("EMAIL_FROM", "noreply@alfas.local"),
        SMTP_HOST=os.getenv("SMTP_HOST"),
        SMTP_PORT=int(os.getenv("SMTP_PORT", "587")),
        SMTP_USERNAME=os.getenv("SMTP_USERNAME"),
        SMTP_PASSWORD=os.getenv("SMTP_PASSWORD"),
        SMTP_USE_TLS=os.getenv("SMTP_USE_TLS", "true").lower() == "true",
        MINIMUM_REGISTRATION_AGE=minimum_registration_age,
        EMAIL_VERIFICATION_TTL_SECONDS=int(os.getenv("EMAIL_VERIFICATION_TTL_HOURS", "24")) * 3600,
        GUARDIAN_DETAILS_TTL_SECONDS=int(os.getenv("GUARDIAN_DETAILS_TTL_HOURS", "24")) * 3600,
        # Team-approved deadline for the initial parental-consent request.
        PARENTAL_CONSENT_TTL_DAYS=int(os.getenv("PARENTAL_CONSENT_TTL_DAYS", "7")),
        JWT_EXPIRATION_MINUTES=int(os.getenv("JWT_EXPIRATION_MINUTES", "60")),
    )
    if test_config:
        app.config.update(test_config)

    if not secret_key:
        app.logger.warning(
            "SECRET_KEY não está definida; será usada uma chave temporária que muda em cada reinício."
        )
    elif len(secret_key.encode("utf-8")) < 32:
        app.logger.warning("SECRET_KEY deve ter pelo menos 32 caracteres.")

    @app.after_request
    def add_local_cors_headers(response):
        allowed_origin = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
        if request.headers.get("Origin") == allowed_origin:
            response.headers["Access-Control-Allow-Origin"] = allowed_origin
            response.headers["Vary"] = "Origin"
            response.headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type"
            response.headers["Access-Control-Allow-Methods"] = "GET, POST, PATCH, OPTIONS"
        return response

    app.register_blueprint(create_registration_blueprint())

    @app.cli.command("cleanup-expired-consents")
    def cleanup_expired_consents_command():
        """Delete accounts whose initial parental-consent request has expired."""
        with _db_connection() as connection, connection.cursor() as cursor:
            deleted = _cleanup_expired_requests(cursor)
        print(f"Contas pendentes expiradas apagadas: {deleted}")

    return app
