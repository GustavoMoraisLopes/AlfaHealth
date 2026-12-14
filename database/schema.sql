-- =====================================================================
-- ALFAS – Esquema da base de dados (US B009)
-- Modelo Relacional de Dados v1.1 · PostgreSQL 18
-- Correr no pgAdmin (Query Tool ligado à base alfas) ou com psql -f.
-- Apaga e recria todas as tabelas, por isso pode correr várias vezes.
-- =====================================================================

-- Apagar as tabelas (com CASCADE a ordem não importa)
DROP TABLE IF EXISTS answer_translations        CASCADE;
DROP TABLE IF EXISTS question_translations      CASCADE;
DROP TABLE IF EXISTS quiz_translations          CASCADE;
DROP TABLE IF EXISTS content_translations       CASCADE;
DROP TABLE IF EXISTS activity_translations      CASCADE;
DROP TABLE IF EXISTS news_translations          CASCADE;
DROP TABLE IF EXISTS healtharea_translations    CASCADE;
DROP TABLE IF EXISTS resourcelevel_translations CASCADE;
DROP TABLE IF EXISTS resource_translations      CASCADE;
DROP TABLE IF EXISTS completions                CASCADE;
DROP TABLE IF EXISTS attempt_answers            CASCADE;
DROP TABLE IF EXISTS answers                    CASCADE;
DROP TABLE IF EXISTS resourcelevel_user         CASCADE;
DROP TABLE IF EXISTS quiz_attempts              CASCADE;
DROP TABLE IF EXISTS questions                  CASCADE;
DROP TABLE IF EXISTS highlights                 CASCADE;
DROP TABLE IF EXISTS favorites                  CASCADE;
DROP TABLE IF EXISTS enrollments                CASCADE;
DROP TABLE IF EXISTS quizzes                    CASCADE;
DROP TABLE IF EXISTS resourcelevels             CASCADE;
DROP TABLE IF EXISTS activities                 CASCADE;
DROP TABLE IF EXISTS news                       CASCADE;
DROP TABLE IF EXISTS contents                   CASCADE;
DROP TABLE IF EXISTS resources                  CASCADE;
DROP TABLE IF EXISTS parental_consents          CASCADE;
DROP TABLE IF EXISTS role_user                  CASCADE;
DROP TABLE IF EXISTS healthareas                CASCADE;
DROP TABLE IF EXISTS users                      CASCADE;
DROP TABLE IF EXISTS enrollmentstates           CASCADE;
DROP TABLE IF EXISTS qastates                   CASCADE;
DROP TABLE IF EXISTS quiztypes                  CASCADE;
DROP TABLE IF EXISTS contenttypes               CASCADE;
DROP TABLE IF EXISTS resourcetypes              CASCADE;
DROP TABLE IF EXISTS resourcestates             CASCADE;
DROP TABLE IF EXISTS roles                      CASCADE;
DROP TABLE IF EXISTS languages                  CASCADE;
DROP TABLE IF EXISTS userstates                 CASCADE;
DROP TABLE IF EXISTS schoolyears                CASCADE;
DROP TABLE IF EXISTS genders                    CASCADE;

-- ---------------------------------------------------------------------
-- NÍVEL 1 - tabelas sem FK
-- ---------------------------------------------------------------------

CREATE TABLE genders (
    id     INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    gender VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE schoolyears (
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    schoolyear VARCHAR(20) NOT NULL UNIQUE
);

CREATE TABLE userstates (
    id    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    state VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE languages (
    id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(10) NOT NULL UNIQUE,
    name VARCHAR(50) NOT NULL
);

CREATE TABLE roles (
    id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE resourcestates (
    id    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    state VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE resourcetypes (
    id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    type VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE contenttypes (
    id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    type VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE quiztypes (
    id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    type VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE qastates (
    id    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    state VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE enrollmentstates (
    id    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    state VARCHAR(50) NOT NULL UNIQUE
);

-- ---------------------------------------------------------------------
-- NÍVEL 2 - só apontam para o nível 1
-- ---------------------------------------------------------------------

CREATE TABLE users (
    id                INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name              VARCHAR(100) NOT NULL,
    gender_id         INTEGER      NOT NULL
                      REFERENCES genders(id)     ON DELETE RESTRICT,
    -- Pode ser NULL: o admin e o manager não são alunos, por isso não têm ano de escolaridade.
    -- No registo de um aluno o ano é obrigatório (validado na API).
    schoolyear_id     INTEGER
                      REFERENCES schoolyears(id) ON DELETE RESTRICT,
    birth_date        DATE         NOT NULL,
    -- DEFAULT 1 = PT: o seed.sql tem de inserir o PT como primeiro idioma.
    language_id       INTEGER      NOT NULL DEFAULT 1
                      REFERENCES languages(id)   ON DELETE RESTRICT,
    -- Único sem contar maiúsculas: ver o índice users_email_lower_uk (DECISÃO 1).
    email             VARCHAR(255) NOT NULL,
    img_url           TEXT,
    email_verified_at TIMESTAMPTZ,
    password          VARCHAR(255) NOT NULL,
    remember_token    VARCHAR(100),
    userstate_id      INTEGER      NOT NULL
                      REFERENCES userstates(id)  ON DELETE RESTRICT
);

-- DECISÃO 1: a BD não deixa haver dois emails iguais, mesmo que um tenha
-- maiúsculas (Ana@Mail.pt e ana@mail.pt contam como o mesmo email).
CREATE UNIQUE INDEX users_email_lower_uk ON users (lower(email));

CREATE TABLE healthareas (
    id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title            VARCHAR(150) NOT NULL,
    subtitle         VARCHAR(255),
    description      TEXT,
    icon             VARCHAR(100),
    img_url          TEXT,
    video_url        TEXT,
    resourcestate_id INTEGER      NOT NULL
                     REFERENCES resourcestates(id) ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------
-- NÍVEL 3 - apontam para users ou healthareas
-- ---------------------------------------------------------------------

CREATE TABLE role_user (
    role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, user_id)
);

CREATE TABLE parental_consents (
    id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id        INTEGER      NOT NULL
                   REFERENCES users(id) ON DELETE CASCADE,
    guardian_name  VARCHAR(100) NOT NULL,
    guardian_email VARCHAR(255) NOT NULL,
    token_hash     VARCHAR(255) NOT NULL UNIQUE,
    requested_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    expires_at     TIMESTAMPTZ  NOT NULL,
    consented_at   TIMESTAMPTZ,
    revoked_at     TIMESTAMPTZ,
    CHECK (expires_at > requested_at),
    CHECK (consented_at IS NULL OR consented_at >= requested_at),
    CHECK (revoked_at IS NULL OR (consented_at IS NOT NULL AND revoked_at >= consented_at))

);

CREATE TABLE resources (
    id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name             VARCHAR(150) NOT NULL,
    description      TEXT,
    healtharea_id    INTEGER      NOT NULL
                     REFERENCES healthareas(id)    ON DELETE RESTRICT,
    resourcetype_id  INTEGER      NOT NULL
                     REFERENCES resourcetypes(id)  ON DELETE RESTRICT,
    resourcestate_id INTEGER      NOT NULL
                     REFERENCES resourcestates(id) ON DELETE RESTRICT,
    img_url          TEXT,
    badge_url        TEXT
);

CREATE TABLE contents (
    id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title            VARCHAR(150) NOT NULL,
    description      TEXT,
    author           VARCHAR(150),
    url              TEXT         NOT NULL,
    healtharea_id    INTEGER      NOT NULL
                     REFERENCES healthareas(id)    ON DELETE RESTRICT,
    resourcestate_id INTEGER      NOT NULL
                     REFERENCES resourcestates(id) ON DELETE RESTRICT,
    contenttype_id   INTEGER      NOT NULL
                     REFERENCES contenttypes(id)   ON DELETE RESTRICT
);

CREATE TABLE news (
    id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title            VARCHAR(150) NOT NULL,
    description      TEXT,
    author           VARCHAR(150),
    news_date        DATE         NOT NULL,
    img_url          TEXT,
    healtharea_id    INTEGER      NOT NULL
                     REFERENCES healthareas(id)    ON DELETE RESTRICT,
    resourcestate_id INTEGER      NOT NULL
                     REFERENCES resourcestates(id) ON DELETE RESTRICT
);

CREATE TABLE activities (
    id                INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title             VARCHAR(150) NOT NULL,
    description       TEXT,
    activity_datetime TIMESTAMPTZ  NOT NULL,
    url               TEXT,
    healtharea_id     INTEGER      NOT NULL
                      REFERENCES healthareas(id)    ON DELETE RESTRICT,
    resourcestate_id  INTEGER      NOT NULL
                      REFERENCES resourcestates(id) ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------
-- NÍVEL 4 - apontam para resources
-- ---------------------------------------------------------------------

CREATE TABLE resourcelevels (
    id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    level            INTEGER      NOT NULL CHECK (level > 0),
    title            VARCHAR(150) NOT NULL,
    description      TEXT,
    video_url        TEXT,
    pdf_url          TEXT,
    resource_id      INTEGER      NOT NULL
                     REFERENCES resources(id)      ON DELETE CASCADE,
    resourcestate_id INTEGER      NOT NULL
                     REFERENCES resourcestates(id) ON DELETE RESTRICT,
    UNIQUE (resource_id, level)
);

CREATE TABLE quizzes (
    id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name         VARCHAR(150) NOT NULL,
    description  TEXT,
    resource_id  INTEGER      NOT NULL
                 REFERENCES resources(id) ON DELETE CASCADE,
    quiztype_id  INTEGER      NOT NULL
                 REFERENCES quiztypes(id) ON DELETE RESTRICT,
    qastate_id   INTEGER      NOT NULL
                 REFERENCES qastates(id)  ON DELETE RESTRICT,
    -- O limite da P2 (diagnóstico 2, final 1) é validado no backend ao criar a tentativa.
    max_attempts INTEGER      NOT NULL CHECK (max_attempts > 0),
    pass_grade   NUMERIC(5,2) NOT NULL DEFAULT 85
                 CHECK (pass_grade BETWEEN 0 AND 100),
    UNIQUE (resource_id, quiztype_id)
);

CREATE TABLE enrollments (
    id                 INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id            INTEGER     NOT NULL
                       REFERENCES users(id)            ON DELETE CASCADE,
    resource_id        INTEGER     NOT NULL
                       REFERENCES resources(id)        ON DELETE RESTRICT,
    enrollmentstate_id INTEGER     NOT NULL
                       REFERENCES enrollmentstates(id) ON DELETE RESTRICT,
    enrolled_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at       TIMESTAMPTZ,
    UNIQUE (user_id, resource_id),
    CHECK (completed_at IS NULL OR completed_at >= enrolled_at)
);

CREATE TABLE favorites (
    user_id     INTEGER     NOT NULL REFERENCES users(id)     ON DELETE CASCADE,
    resource_id INTEGER     NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, resource_id)
);

CREATE TABLE highlights (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    resource_id INTEGER REFERENCES resources(id)  ON DELETE CASCADE,
    news_id     INTEGER REFERENCES news(id)       ON DELETE CASCADE,
    activity_id INTEGER REFERENCES activities(id) ON DELETE CASCADE,
    content_id  INTEGER REFERENCES contents(id)   ON DELETE CASCADE,
    starts_at   TIMESTAMPTZ NOT NULL,
    ends_at     TIMESTAMPTZ NOT NULL,
    position    INTEGER     NOT NULL CHECK (position > 0),
    created_by  INTEGER
                REFERENCES users(id) ON DELETE SET NULL,
    CHECK (num_nonnulls(resource_id, news_id, activity_id, content_id) = 1),
    CHECK (ends_at > starts_at)
);

-- ---------------------------------------------------------------------
-- NÍVEL 5 - apontam para quizzes ou enrollments
-- ---------------------------------------------------------------------

CREATE TABLE questions (
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title      TEXT    NOT NULL,
    quiz_id    INTEGER NOT NULL
               REFERENCES quizzes(id)  ON DELETE CASCADE,
    qastate_id INTEGER NOT NULL
               REFERENCES qastates(id) ON DELETE RESTRICT
);

CREATE TABLE quiz_attempts (
    id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    grade          NUMERIC(5,2)
                   CHECK (grade BETWEEN 0 AND 100),
    submitted_at   TIMESTAMPTZ,
    -- DECISÃO 3: apagar o user apaga as tentativas dele (CASCADE). O MRD diz que os
    --            dados pessoais são apagados, e uma tentativa sem user já não serve
    --            para calcular o ganho.
    user_id        INTEGER     NOT NULL
                   REFERENCES users(id)   ON DELETE CASCADE,
    quiz_id        INTEGER     NOT NULL
                   REFERENCES quizzes(id) ON DELETE RESTRICT,
    attempt_number INTEGER     NOT NULL CHECK (attempt_number > 0),
    started_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, quiz_id, attempt_number),
    CHECK ((grade IS NULL) = (submitted_at IS NULL)),
    CHECK (submitted_at IS NULL OR submitted_at >= started_at)
);

CREATE TABLE resourcelevel_user (
    id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    enrollment_id    INTEGER      NOT NULL
                     REFERENCES enrollments(id)    ON DELETE CASCADE,
    resourcelevel_id INTEGER      NOT NULL
                     REFERENCES resourcelevels(id) ON DELETE CASCADE,
    progress         NUMERIC(5,2) NOT NULL DEFAULT 0
                     CHECK (progress BETWEEN 0 AND 100),
    UNIQUE (enrollment_id, resourcelevel_id)
);

-- ---------------------------------------------------------------------
-- NÍVEL 6 - aponta para questions
-- ---------------------------------------------------------------------

CREATE TABLE answers (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    answer      TEXT    NOT NULL,
    question_id INTEGER NOT NULL
                REFERENCES questions(id) ON DELETE CASCADE,
    correct     BOOLEAN NOT NULL DEFAULT false,
    qastate_id  INTEGER NOT NULL
                REFERENCES qastates(id)  ON DELETE RESTRICT,
    UNIQUE (id, question_id)        -- necessário para a FK composta de attempt_answers
);

-- ---------------------------------------------------------------------
-- NÍVEL 7 - apontam para quiz_attempts e answers
-- ---------------------------------------------------------------------

-- DECISÃO 2: a BD não deixa gravar uma resposta que não pertence à pergunta
-- (FK composta). Pergunta em branco = answer_id NULL, e aí a FK não é verificada.
CREATE TABLE attempt_answers (
    id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    quiz_attempt_id INTEGER NOT NULL
                    REFERENCES quiz_attempts(id) ON DELETE CASCADE,
    question_id     INTEGER NOT NULL
                    REFERENCES questions(id)     ON DELETE RESTRICT,
    answer_id       INTEGER,
    is_correct      BOOLEAN NOT NULL DEFAULT false,
    UNIQUE (quiz_attempt_id, question_id),
    FOREIGN KEY (answer_id, question_id)
        REFERENCES answers(id, question_id) ON DELETE RESTRICT
);

CREATE TABLE completions (
    id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    enrollment_id    INTEGER     NOT NULL UNIQUE
                     REFERENCES enrollments(id)   ON DELETE CASCADE,
    quiz_attempt_id  INTEGER     NOT NULL
                     REFERENCES quiz_attempts(id) ON DELETE CASCADE,
    certificate_code VARCHAR(50) NOT NULL UNIQUE,
    issued_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- NÍVEL 8 - tabelas de tradução
-- O MRD usa id como PK e UNIQUE(entidade_id, language_id).
-- Apagar a entidade apaga as traduções; um idioma em uso não pode ser apagado.
-- ---------------------------------------------------------------------

CREATE TABLE resource_translations (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    resource_id INTEGER      NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    language_id INTEGER      NOT NULL REFERENCES languages(id) ON DELETE RESTRICT,
    name        VARCHAR(150) NOT NULL,
    description TEXT,
    UNIQUE (resource_id, language_id)
);

CREATE TABLE resourcelevel_translations (
    id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    resourcelevel_id INTEGER      NOT NULL REFERENCES resourcelevels(id) ON DELETE CASCADE,
    language_id      INTEGER      NOT NULL REFERENCES languages(id)      ON DELETE RESTRICT,
    title            VARCHAR(150) NOT NULL,
    description      TEXT,
    UNIQUE (resourcelevel_id, language_id)
);

CREATE TABLE healtharea_translations (
    id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    healtharea_id INTEGER      NOT NULL REFERENCES healthareas(id) ON DELETE CASCADE,
    language_id   INTEGER      NOT NULL REFERENCES languages(id)   ON DELETE RESTRICT,
    title         VARCHAR(150) NOT NULL,
    subtitle      VARCHAR(255),
    description   TEXT,
    UNIQUE (healtharea_id, language_id)
);

CREATE TABLE news_translations (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    news_id     INTEGER      NOT NULL REFERENCES news(id)      ON DELETE CASCADE,
    language_id INTEGER      NOT NULL REFERENCES languages(id) ON DELETE RESTRICT,
    title       VARCHAR(150) NOT NULL,
    description TEXT,
    UNIQUE (news_id, language_id)
);

CREATE TABLE activity_translations (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    activity_id INTEGER      NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
    language_id INTEGER      NOT NULL REFERENCES languages(id)  ON DELETE RESTRICT,
    title       VARCHAR(150) NOT NULL,
    description TEXT,
    UNIQUE (activity_id, language_id)
);

CREATE TABLE content_translations (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    content_id  INTEGER      NOT NULL REFERENCES contents(id)  ON DELETE CASCADE,
    language_id INTEGER      NOT NULL REFERENCES languages(id) ON DELETE RESTRICT,
    title       VARCHAR(150) NOT NULL,
    description TEXT,
    UNIQUE (content_id, language_id)
);

CREATE TABLE quiz_translations (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    quiz_id     INTEGER      NOT NULL REFERENCES quizzes(id)   ON DELETE CASCADE,
    language_id INTEGER      NOT NULL REFERENCES languages(id) ON DELETE RESTRICT,
    name        VARCHAR(150) NOT NULL,
    description TEXT,
    UNIQUE (quiz_id, language_id)
);

CREATE TABLE question_translations (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE RESTRICT,
    title       TEXT    NOT NULL,
    UNIQUE (question_id, language_id)
);

CREATE TABLE answer_translations (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    answer_id   INTEGER NOT NULL REFERENCES answers(id)   ON DELETE CASCADE,
    language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE RESTRICT,
    answer      TEXT    NOT NULL,
    UNIQUE (answer_id, language_id)
);
