"""Shared Flask application entry point for ALFAS.

Run from this directory with:
    flask --app app:create_app run --debug
"""

from __future__ import annotations

import psycopg
from flask import current_app, jsonify

try: 
    from .database import get_db_connection
    from .registration_api import create_app as create_registration_app
    from .stats_api import create_stats_blueprint
    from .auth_api import create_auth_blueprint
    from .profile_api import create_profile_blueprint
    from .gain_api import create_gain_blueprint
    from .questions_api import create_questions_blueprint
except ImportError:  
    from database import get_db_connection
    from registration_api import create_app as create_registration_app
    from stats_api import create_stats_blueprint
    from auth_api import create_auth_blueprint
    from profile_api import create_profile_blueprint
    from gain_api import create_gain_blueprint
    from questions_api import create_questions_blueprint


def create_app(test_config=None):
    """Create the shared app, reusing B010 configuration and routes."""
    app = create_registration_app(test_config)
    app.register_blueprint(create_stats_blueprint())  # B013–B015
    app.register_blueprint(create_auth_blueprint())  # B011
    app.register_blueprint(create_profile_blueprint())  # B012
    app.register_blueprint(create_gain_blueprint())  # B021
    app.register_blueprint(create_questions_blueprint())  # B022

    @app.get("/health")
    def health():
        """Report whether the service and its PostgreSQL connection are ready."""
        try:
            with get_db_connection() as connection:
                with connection.cursor() as cursor:
                    cursor.execute("SELECT 1")
                    cursor.fetchone()
        except RuntimeError:
            return jsonify({"status": "unavailable", "database": "not_configured"}), 503
        except psycopg.Error:
            current_app.logger.exception("A verificação da base de dados falhou.")
            return jsonify({"status": "unavailable", "database": "unavailable"}), 503

        return jsonify({"status": "ok", "database": "connected"}), 200

    return app
