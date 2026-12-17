-- =====================================================================
-- ALFAS – Dados de exemplo (US B016)
-- Correr DEPOIS do schema.sql, no Query Tool ligado à base alfas.
-- Pode correr várias vezes: o TRUNCATE limpa tudo e põe os ids a contar do 1.
--
-- Password de todos os utilizadores de teste: Teste1234
-- Emails no domínio .test (reservado para testes, nunca é real).
-- As idades foram pensadas para dezembro de 2026 (menor = menos de 18 anos, RF02).
-- Os resultados esperados das queries estão no fim do ficheiro.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- crypt() e gen_salt() para os hashes bcrypt; digest() para os tokens

TRUNCATE
    answer_translations, question_translations, quiz_translations,
    content_translations, activity_translations, news_translations,
    healtharea_translations, resourcelevel_translations, resource_translations,
    completions, attempt_answers, answers, resourcelevel_user, quiz_attempts,
    questions, highlights, favorites, enrollments, quizzes, resourcelevels,
    activities, news, contents, resources, parental_consents, role_user,
    healthareas, users,
    enrollmentstates, qastates, quiztypes, contenttypes, resourcetypes,
    resourcestates, roles, languages, userstates, schoolyears, genders
RESTART IDENTITY CASCADE;


-- =====================================================================
-- NÍVEL 1 – valores fixos (escritos exatamente como no dicionário de dados)
-- =====================================================================

INSERT INTO genders (gender) VALUES
    ('Masculino'), ('Feminino'), ('Outro'), ('PrefiroNãoDizer');

INSERT INTO schoolyears (schoolyear) VALUES
    ('7.º ano'), ('8.º ano'), ('9.º ano'), ('10.º ano'), ('11.º ano'), ('12.º ano');

INSERT INTO userstates (state) VALUES
    ('PendenteEmail'), ('PendenteConsentimento'), ('Ativo'), ('Bloqueado');

INSERT INTO roles (name) VALUES
    ('UtilizadorRegistado'), ('Manager'), ('Administrador');

-- PT tem de ser o primeiro: users.language_id tem DEFAULT 1.
INSERT INTO languages (code, name) VALUES
    ('PT', 'Português'), ('EN', 'English');

INSERT INTO resourcetypes (type) VALUES
    ('Workshop'), ('Webinar');

INSERT INTO resourcestates (state) VALUES
    ('Rascunho'), ('Publicado'), ('Arquivado');

INSERT INTO contenttypes (type) VALUES
    ('Artigo'), ('Vídeo'), ('Documento'), ('Infografia'), ('Podcast');

INSERT INTO quiztypes (type) VALUES
    ('Diagnóstico'), ('Final');

INSERT INTO qastates (state) VALUES
    ('Ativa'), ('Inativa');

INSERT INTO enrollmentstates (state) VALUES
    ('Inscrito'), ('EmCurso'), ('Concluído'), ('Cancelado');


-- =====================================================================
-- Daqui para baixo não há ids escritos à mão.
-- Cada INSERT lê uma lista (VALUES) com nomes e vai buscar os ids com JOIN.
-- Se um nome estiver mal escrito, o JOIN não encontra nada e a linha não entra,
-- por isso os testes no fim do ficheiro apanham o erro.
-- =====================================================================


-- =====================================================================
-- NÍVEL 2 – users e healthareas
-- =====================================================================

-- 9 contas: 1 admin, 1 manager e 7 alunos.
-- Alunos em estados diferentes para a B013:
--   Ativo: Beatriz, Tiago, Inês, Rodrigo
--   PendenteConsentimento: Marta (menor, o encarregado ainda não respondeu)
--   PendenteEmail: Diogo (ainda não confirmou o email)
--   Bloqueado: Carolina (o encarregado revogou o consentimento)
INSERT INTO users (name, gender_id, schoolyear_id, birth_date, language_id,
                   email, password, userstate_id, email_verified_at)
SELECT v.name, g.id, s.id, v.birth_date, l.id,
       v.email,
       crypt('Teste1234', gen_salt('bf')),        -- hash bcrypt, nunca a password em texto
       us.id, v.email_verified_at
FROM (VALUES
    ('Helena Duarte',    'Feminino',        NULL,       DATE '1984-03-12', 'PT', 'admin@alfas.test',             'Ativo',                 TIMESTAMPTZ '2026-09-01 09:00'),
    ('Paulo Vieira',     'Masculino',       NULL,       DATE '1990-07-08', 'PT', 'manager@alfas.test',           'Ativo',                 TIMESTAMPTZ '2026-09-01 09:30'),
    ('Beatriz Sousa',    'Feminino',        '10.º ano', DATE '2010-03-15', 'PT', 'beatriz.sousa@alfas.test',     'Ativo',                 TIMESTAMPTZ '2026-09-02 09:55'),  -- 16 anos
    ('Tiago Ferreira',   'Masculino',       '12.º ano', DATE '2008-05-20', 'EN', 'tiago.ferreira@alfas.test',    'Ativo',                 TIMESTAMPTZ '2026-09-04 20:10'),  -- 18 anos, não precisa de consentimento
    ('Inês Carvalho',    'Feminino',        '9.º ano',  DATE '2011-09-02', 'PT', 'ines.carvalho@alfas.test',     'Ativo',                 TIMESTAMPTZ '2026-09-05 19:40'),  -- 15 anos
    ('Rodrigo Pinto',    'Masculino',       '11.º ano', DATE '2009-11-30', 'PT', 'rodrigo.pinto@alfas.test',     'Ativo',                 TIMESTAMPTZ '2026-09-10 17:20'),  -- 17 anos
    ('Marta Lopes',      'PrefiroNãoDizer', '8.º ano',  DATE '2012-06-10', 'PT', 'marta.lopes@alfas.test',       'PendenteConsentimento', TIMESTAMPTZ '2026-12-10 18:00'),  -- 14 anos
    ('Diogo Martins',    'Outro',           '12.º ano', DATE '2007-02-14', 'PT', 'diogo.martins@alfas.test',     'PendenteEmail',         NULL),                             -- 19 anos
    ('Carolina Ribeiro', 'Feminino',        '7.º ano',  DATE '2013-01-25', 'PT', 'carolina.ribeiro@alfas.test',  'Bloqueado',             TIMESTAMPTZ '2026-09-15 16:00')   -- 13 anos
) AS v(name, gender, schoolyear, birth_date, language, email, state, email_verified_at)
JOIN      genders     g  ON g.gender      = v.gender
LEFT JOIN schoolyears s  ON s.schoolyear  = v.schoolyear     -- LEFT: o admin e o manager ficam com NULL
JOIN      languages   l  ON l.code        = v.language
JOIN      userstates  us ON us.state      = v.state;

INSERT INTO healthareas (title, subtitle, description, icon, img_url, video_url, resourcestate_id)
SELECT v.title, v.subtitle, v.description, v.icon, v.img_url, NULL, rs.id
FROM (VALUES
    ('Saúde Mental',         'Cuidar da cabeça também é saúde',  'Emoções, stress e onde pedir ajuda.',               'brain', '/img/areas/saude-mental.jpg', 'Publicado'),
    ('Alimentação Saudável', 'Comer bem sem complicar',          'Refeições equilibradas, hidratação e rótulos.',     'apple', '/img/areas/alimentacao.jpg',  'Publicado'),
    ('Sono',                 'Dormir bem para render mais',      'Rotinas de sono e o efeito dos ecrãs.',             'moon',  '/img/areas/sono.jpg',         'Publicado'),
    ('Saúde Oral',           'Um sorriso saudável',              'Higiene oral e prevenção de cáries.',               'tooth', '/img/areas/saude-oral.jpg',   'Rascunho')
) AS v(title, subtitle, description, icon, img_url, state)
JOIN resourcestates rs ON rs.state = v.state;


-- =====================================================================
-- NÍVEL 3 – role_user, parental_consents, resources, contents, news, activities
-- =====================================================================

-- Um papel por user: 1 Administrador, 1 Manager e os restantes UtilizadorRegistado.
INSERT INTO role_user (role_id, user_id)
SELECT r.id, u.id
FROM (VALUES
    ('admin@alfas.test',            'Administrador'),
    ('manager@alfas.test',          'Manager'),
    ('beatriz.sousa@alfas.test',    'UtilizadorRegistado'),
    ('tiago.ferreira@alfas.test',   'UtilizadorRegistado'),
    ('ines.carvalho@alfas.test',    'UtilizadorRegistado'),
    ('rodrigo.pinto@alfas.test',    'UtilizadorRegistado'),
    ('marta.lopes@alfas.test',      'UtilizadorRegistado'),
    ('diogo.martins@alfas.test',    'UtilizadorRegistado'),
    ('carolina.ribeiro@alfas.test', 'UtilizadorRegistado')
) AS v(email, role)
JOIN users u ON u.email = v.email
JOIN roles r ON r.name  = v.role;

-- Menores Ativos: consentimento dado (consented_at preenchido).
-- Marta (PendenteConsentimento): pedido feito há 2 dias, ainda sem resposta e dentro do prazo.
-- Carolina (Bloqueado): consentimento revogado há 5 dias (ainda dentro dos 30 dias, por isso a conta existe).
-- O token_hash é o SHA-256 de um token inventado, como o backend vai guardar.
INSERT INTO parental_consents (user_id, guardian_name, guardian_email, token_hash,
                               requested_at, expires_at, consented_at, revoked_at)
SELECT u.id, v.guardian_name, v.guardian_email,
       encode(digest(v.email || '-token-exemplo', 'sha256'), 'hex'),
       v.requested_at, v.requested_at + interval '7 days', v.consented_at, v.revoked_at
FROM (VALUES
    ('beatriz.sousa@alfas.test',    'Sofia Sousa',     'enc.beatriz@alfas.test',  TIMESTAMPTZ '2026-09-02 10:00', TIMESTAMPTZ '2026-09-03 18:30', NULL::timestamptz),
    ('ines.carvalho@alfas.test',    'Miguel Carvalho', 'enc.ines@alfas.test',     TIMESTAMPTZ '2026-09-05 19:45', TIMESTAMPTZ '2026-09-05 21:10', NULL),
    ('rodrigo.pinto@alfas.test',    'Teresa Pinto',    'enc.rodrigo@alfas.test',  TIMESTAMPTZ '2026-09-10 17:25', TIMESTAMPTZ '2026-09-11 08:15', NULL),
    ('marta.lopes@alfas.test',      'Rita Lopes',      'enc.marta@alfas.test',    now() - interval '2 days',      NULL,                            NULL),
    ('carolina.ribeiro@alfas.test', 'Nuno Ribeiro',    'enc.carolina@alfas.test', TIMESTAMPTZ '2026-09-15 16:05', TIMESTAMPTZ '2026-09-16 12:00', now() - interval '5 days')
) AS v(email, guardian_name, guardian_email, requested_at, consented_at, revoked_at)
JOIN users u ON u.email = v.email;

-- 5 recursos: 3 Publicado, 1 Rascunho e 1 Arquivado (estes dois não contam na B014).
INSERT INTO resources (name, description, healtharea_id, resourcetype_id, resourcestate_id, img_url, badge_url)
SELECT v.name, v.description, h.id, rt.id, rs.id, v.img_url, v.badge_url
FROM (VALUES
    ('Gerir a ansiedade nos testes',          'Perceber a ansiedade e aprender técnicas simples para a controlar.', 'Saúde Mental',         'Workshop', 'Publicado', '/img/recursos/ansiedade.jpg',     '/img/badges/ansiedade.png'),
    ('Alimentação equilibrada no dia a dia',  'Como montar refeições equilibradas com a Roda dos Alimentos.',        'Alimentação Saudável', 'Webinar',  'Publicado', '/img/recursos/alimentacao.jpg',   '/img/badges/alimentacao.png'),
    ('Dormir bem para aprender melhor',       'A relação entre o sono, a memória e os resultados escolares.',       'Sono',                 'Workshop', 'Publicado', '/img/recursos/sono.jpg',          '/img/badges/sono.png'),
    ('Redes sociais e bem-estar',             'Usar as redes sociais sem prejudicar o bem-estar.',                  'Saúde Mental',         'Webinar',  'Rascunho',  '/img/recursos/redes-sociais.jpg', '/img/badges/redes-sociais.png'),
    ('Pequeno-almoço saudável (edição 2025)', 'Edição antiga do webinar sobre o pequeno-almoço.',                   'Alimentação Saudável', 'Webinar',  'Arquivado', '/img/recursos/pequeno-almoco.jpg','/img/badges/pequeno-almoco.png')
) AS v(name, description, area, type, state, img_url, badge_url)
JOIN healthareas    h  ON h.title  = v.area
JOIN resourcetypes  rt ON rt.type  = v.type
JOIN resourcestates rs ON rs.state = v.state;

-- Conteúdos da biblioteca (os URLs usam example.com, um domínio reservado para exemplos).
INSERT INTO contents (title, description, author, url, healtharea_id, resourcestate_id, contenttype_id)
SELECT v.title, v.description, v.author, v.url, h.id, rs.id, ct.id
FROM (VALUES
    ('5 sinais de que precisas de uma pausa',  'Artigo curto sobre stress e descanso.',            'Equipa ALFAS', 'https://example.com/alfas/pausa',        'Saúde Mental',         'Publicado', 'Artigo'),
    ('Como ler um rótulo alimentar',           'Vídeo de 4 minutos com exemplos de rótulos.',      'Equipa ALFAS', 'https://example.com/alfas/rotulos',      'Alimentação Saudável', 'Publicado', 'Vídeo'),
    ('Rotina de sono numa imagem',             'Infografia com os passos de uma boa rotina.',      'Equipa ALFAS', 'https://example.com/alfas/rotina-sono',  'Sono',                 'Publicado', 'Infografia')
) AS v(title, description, author, url, area, state, type)
JOIN healthareas    h  ON h.title  = v.area
JOIN resourcestates rs ON rs.state = v.state
JOIN contenttypes   ct ON ct.type  = v.type;

-- 4 notícias: 3 Publicado e 1 Rascunho (a do Rascunho não pode aparecer no site público, B007).
INSERT INTO news (title, description, author, news_date, img_url, healtharea_id, resourcestate_id)
SELECT v.title, v.description, v.author, v.news_date, v.img_url, h.id, rs.id
FROM (VALUES
    ('ALFAS chega às escolas do Porto',         'A plataforma começa a ser usada em turmas do 3.º ciclo e do secundário.', 'Paulo Vieira', DATE '2026-09-20', '/img/noticias/lancamento.jpg', 'Saúde Mental',         'Publicado'),
    ('Novo workshop sobre ansiedade nos testes', 'Já estão abertas as inscrições para o novo workshop.',                    'Paulo Vieira', DATE '2026-10-01', '/img/noticias/ansiedade.jpg',  'Saúde Mental',         'Publicado'),
    ('Semana da alimentação saudável',          'Atividades e desafios para toda a semana.',                               'Paulo Vieira', DATE '2026-10-16', '/img/noticias/alimentacao.jpg','Alimentação Saudável', 'Publicado'),
    ('Webinar sobre sono em preparação',        'Rascunho: datas ainda por confirmar.',                                    'Paulo Vieira', DATE '2026-12-10', '/img/noticias/sono.jpg',       'Sono',                 'Rascunho')
) AS v(title, description, author, news_date, img_url, area, state)
JOIN healthareas    h  ON h.title  = v.area
JOIN resourcestates rs ON rs.state = v.state;

-- 4 atividades para a agenda (B007): 1 já passada, 2 no futuro e 1 em Rascunho.
-- As datas futuras são relativas a hoje, para continuarem no futuro quando o seed for corrido mais tarde.
INSERT INTO activities (title, description, activity_datetime, url, healtharea_id, resourcestate_id)
SELECT v.title, v.description, v.activity_datetime, v.url, h.id, rs.id
FROM (VALUES
    ('Sessão de abertura ALFAS',            'Apresentação da plataforma aos alunos.',     TIMESTAMPTZ '2026-11-20 15:00',                          'https://example.com/alfas/abertura',    'Saúde Mental',         'Publicado'),  -- passada
    ('Conversa aberta: stress e exames',    'Sessão de perguntas com uma psicóloga.',     date_trunc('day', now()) + interval '10 days 15 hours', 'https://example.com/alfas/conversa',    'Saúde Mental',         'Publicado'),  -- futura
    ('Desafio do pequeno-almoço',           'Uma semana a registar o pequeno-almoço.',    date_trunc('day', now()) + interval '25 days 9 hours',  'https://example.com/alfas/desafio',     'Alimentação Saudável', 'Publicado'),  -- futura
    ('Workshop de rotinas de sono',         'Ainda por confirmar.',                       date_trunc('day', now()) + interval '40 days 16 hours', 'https://example.com/alfas/rotinas-sono', 'Sono',                 'Rascunho')    -- futura, mas Rascunho
) AS v(title, description, activity_datetime, url, area, state)
JOIN healthareas    h  ON h.title  = v.area
JOIN resourcestates rs ON rs.state = v.state;


-- =====================================================================
-- NÍVEL 4 – resourcelevels, quizzes, enrollments
-- (favorites e highlights ficam vazias até à Sprint C)
-- =====================================================================

INSERT INTO resourcelevels (level, title, description, video_url, pdf_url, resource_id, resourcestate_id)
SELECT v.level, v.title, v.description, v.video_url, v.pdf_url, r.id, rs.id
FROM (VALUES
    ('Gerir a ansiedade nos testes',         1, 'O que é a ansiedade',      'Perceber o que acontece no corpo.',  'https://example.com/alfas/ansiedade-1.mp4',   'https://example.com/alfas/ansiedade-1.pdf'),
    ('Gerir a ansiedade nos testes',         2, 'Técnicas para acalmar',    'Respiração e pausas no estudo.',     'https://example.com/alfas/ansiedade-2.mp4',   'https://example.com/alfas/ansiedade-2.pdf'),
    ('Gerir a ansiedade nos testes',         3, 'Quando pedir ajuda',       'A quem recorrer na escola e fora.',  'https://example.com/alfas/ansiedade-3.mp4',   'https://example.com/alfas/ansiedade-3.pdf'),
    ('Alimentação equilibrada no dia a dia', 1, 'A Roda dos Alimentos',     'Os grupos e as proporções.',         'https://example.com/alfas/alimentacao-1.mp4', 'https://example.com/alfas/alimentacao-1.pdf'),
    ('Alimentação equilibrada no dia a dia', 2, 'Hidratação',               'Porque a água é a melhor escolha.',  'https://example.com/alfas/alimentacao-2.mp4', 'https://example.com/alfas/alimentacao-2.pdf')
) AS v(resource, level, title, description, video_url, pdf_url)
JOIN resources      r  ON r.name   = v.resource
JOIN resourcestates rs ON rs.state = 'Publicado';

-- Um Diagnóstico e um Final para cada recurso publicado (UNIQUE(resource_id, quiztype_id)).
-- P2: diagnóstico com 2 tentativas, final com 1. P4: pass_grade fica com o default de 85.
INSERT INTO quizzes (name, description, resource_id, quiztype_id, qastate_id, max_attempts)
SELECT t.type || ' – ' || r.name,
       CASE t.type WHEN 'Diagnóstico' THEN 'Responde antes de começar, para veres o que já sabes.'
                   ELSE 'Responde no fim, para veres o que aprendeste.' END,
       r.id, t.id, qs.id,
       CASE t.type WHEN 'Diagnóstico' THEN 2 ELSE 1 END
FROM resources r
CROSS JOIN quiztypes t
JOIN resourcestates rs ON rs.id    = r.resourcestate_id
JOIN qastates       qs ON qs.state = 'Ativa'
WHERE rs.state = 'Publicado';

-- 8 inscrições, só em recursos publicados:
--   Beatriz: 2 Concluído + 1 Inscrito | Rodrigo: 1 Concluído + 1 EmCurso | Tiago: 1 EmCurso
--   Inês: 1 Cancelado + 1 Inscrito
-- O completed_at é preenchido mais abaixo, depois de existirem os certificados.
INSERT INTO enrollments (user_id, resource_id, enrollmentstate_id, enrolled_at)
SELECT u.id, r.id, es.id, v.enrolled_at
FROM (VALUES
    ('beatriz.sousa@alfas.test',  'Gerir a ansiedade nos testes',         'Concluído', TIMESTAMPTZ '2026-10-01 16:50'),
    ('beatriz.sousa@alfas.test',  'Alimentação equilibrada no dia a dia', 'Concluído', TIMESTAMPTZ '2026-10-05 17:50'),
    ('beatriz.sousa@alfas.test',  'Dormir bem para aprender melhor',      'Inscrito',  TIMESTAMPTZ '2026-11-20 10:00'),
    ('rodrigo.pinto@alfas.test',  'Gerir a ansiedade nos testes',         'Concluído', TIMESTAMPTZ '2026-10-08 15:50'),
    ('rodrigo.pinto@alfas.test',  'Dormir bem para aprender melhor',      'EmCurso',   TIMESTAMPTZ '2026-11-15 20:50'),
    ('tiago.ferreira@alfas.test', 'Gerir a ansiedade nos testes',         'EmCurso',   TIMESTAMPTZ '2026-10-12 18:50'),
    ('ines.carvalho@alfas.test',  'Gerir a ansiedade nos testes',         'Cancelado', TIMESTAMPTZ '2026-10-03 12:00'),
    ('ines.carvalho@alfas.test',  'Alimentação equilibrada no dia a dia', 'Inscrito',  TIMESTAMPTZ '2026-10-10 12:00')
) AS v(email, resource, state, enrolled_at)
JOIN users            u  ON u.email  = v.email
JOIN resources        r  ON r.name   = v.resource
JOIN enrollmentstates es ON es.state = v.state;


-- =====================================================================
-- NÍVEL 5 e 6 – questions e answers
-- O Diagnóstico e o Final do mesmo recurso têm as mesmas perguntas,
-- para se poder comparar a nota antes e depois (ganho).
-- =====================================================================

INSERT INTO questions (title, quiz_id, qastate_id)
SELECT v.title, z.id, qs.id
FROM (VALUES
    ('Gerir a ansiedade nos testes',         'O que é a ansiedade?'),
    ('Gerir a ansiedade nos testes',         'Qual destas técnicas ajuda a acalmar antes de um teste?'),
    ('Gerir a ansiedade nos testes',         'Quando deves pedir ajuda a um adulto?'),
    ('Alimentação equilibrada no dia a dia', 'Quantas refeições por dia são recomendadas?'),
    ('Alimentação equilibrada no dia a dia', 'Qual é a melhor bebida para te hidratares?'),
    ('Alimentação equilibrada no dia a dia', 'Que grupo ocupa a maior parte da Roda dos Alimentos?'),
    ('Dormir bem para aprender melhor',      'Quantas horas deve dormir um adolescente por noite?'),
    ('Dormir bem para aprender melhor',      'O que prejudica mais o sono?'),
    ('Dormir bem para aprender melhor',      'Porque é que dormir ajuda a aprender?')
) AS v(resource, title)
JOIN resources r  ON r.name        = v.resource
JOIN quizzes   z  ON z.resource_id = r.id          -- entra uma vez no Diagnóstico e outra no Final
JOIN qastates  qs ON qs.state      = 'Ativa';

-- 3 respostas por pergunta, 1 certa.
INSERT INTO answers (answer, question_id, correct, qastate_id)
SELECT v.answer, q.id, v.correct, qs.id
FROM (VALUES
    ('O que é a ansiedade?',                                    'Uma reação normal do corpo ao stress',              true),
    ('O que é a ansiedade?',                                    'Uma doença rara',                                    false),
    ('O que é a ansiedade?',                                    'Falta de vontade de estudar',                        false),
    ('Qual destas técnicas ajuda a acalmar antes de um teste?', 'Respirar devagar e fundo',                           true),
    ('Qual destas técnicas ajuda a acalmar antes de um teste?', 'Beber uma bebida energética',                        false),
    ('Qual destas técnicas ajuda a acalmar antes de um teste?', 'Estudar a noite toda',                               false),
    ('Quando deves pedir ajuda a um adulto?',                   'Quando a ansiedade te impede de fazer o dia a dia', true),
    ('Quando deves pedir ajuda a um adulto?',                   'Nunca, tens de resolver sozinho',                    false),
    ('Quando deves pedir ajuda a um adulto?',                   'Só quando tiveres negativa',                         false),
    ('Quantas refeições por dia são recomendadas?',             '5 a 6 refeições',                                    true),
    ('Quantas refeições por dia são recomendadas?',             '1 refeição grande',                                  false),
    ('Quantas refeições por dia são recomendadas?',             '2 refeições',                                        false),
    ('Qual é a melhor bebida para te hidratares?',              'Água',                                               true),
    ('Qual é a melhor bebida para te hidratares?',              'Refrigerante',                                       false),
    ('Qual é a melhor bebida para te hidratares?',              'Sumo com açúcar',                                    false),
    ('Que grupo ocupa a maior parte da Roda dos Alimentos?',    'Cereais, derivados e tubérculos',                    true),
    ('Que grupo ocupa a maior parte da Roda dos Alimentos?',    'Gorduras e óleos',                                   false),
    ('Que grupo ocupa a maior parte da Roda dos Alimentos?',    'Carne, pescado e ovos',                              false),
    ('Quantas horas deve dormir um adolescente por noite?',     '8 a 10 horas',                                       true),
    ('Quantas horas deve dormir um adolescente por noite?',     '4 a 5 horas',                                        false),
    ('Quantas horas deve dormir um adolescente por noite?',     '6 horas chegam',                                     false),
    ('O que prejudica mais o sono?',                            'Usar o telemóvel na cama',                           true),
    ('O que prejudica mais o sono?',                            'Ler um livro antes de dormir',                       false),
    ('O que prejudica mais o sono?',                            'Deitar sempre à mesma hora',                         false),
    ('Porque é que dormir ajuda a aprender?',                   'O cérebro organiza o que aprendeu durante o dia',   true),
    ('Porque é que dormir ajuda a aprender?',                   'Não ajuda',                                          false),
    ('Porque é que dormir ajuda a aprender?',                   'Só serve para descansar os músculos',                false)
) AS v(question, answer, correct)
JOIN questions q  ON q.title  = v.question         -- entra na pergunta do Diagnóstico e na do Final
JOIN qastates  qs ON qs.state = 'Ativa';


-- =====================================================================
-- NÍVEL 5 e 7 – quiz_attempts e attempt_answers
-- As tentativas são criadas por submeter. Depois gravam-se as respostas e,
-- no fim, a tentativa é submetida com a nota calculada a partir das respostas,
-- como o backend vai fazer. Uma tentativa sem respostas fica abandonada.
-- =====================================================================

INSERT INTO quiz_attempts (user_id, quiz_id, attempt_number, started_at)
SELECT u.id, z.id, v.attempt_number, v.started_at
FROM (VALUES
    ('beatriz.sousa@alfas.test',  'Gerir a ansiedade nos testes',         'Diagnóstico', 1, TIMESTAMPTZ '2026-10-01 17:00'),
    ('beatriz.sousa@alfas.test',  'Gerir a ansiedade nos testes',         'Final',       1, TIMESTAMPTZ '2026-10-20 17:00'),
    ('beatriz.sousa@alfas.test',  'Alimentação equilibrada no dia a dia', 'Diagnóstico', 1, TIMESTAMPTZ '2026-10-05 18:00'),
    ('beatriz.sousa@alfas.test',  'Alimentação equilibrada no dia a dia', 'Final',       1, TIMESTAMPTZ '2026-11-02 18:00'),
    ('rodrigo.pinto@alfas.test',  'Gerir a ansiedade nos testes',         'Diagnóstico', 1, TIMESTAMPTZ '2026-10-08 16:00'),  -- abandonada
    ('rodrigo.pinto@alfas.test',  'Gerir a ansiedade nos testes',         'Diagnóstico', 2, TIMESTAMPTZ '2026-10-09 16:00'),
    ('rodrigo.pinto@alfas.test',  'Gerir a ansiedade nos testes',         'Final',       1, TIMESTAMPTZ '2026-11-05 16:00'),
    ('rodrigo.pinto@alfas.test',  'Dormir bem para aprender melhor',      'Diagnóstico', 1, TIMESTAMPTZ '2026-11-15 21:00'),
    ('tiago.ferreira@alfas.test', 'Gerir a ansiedade nos testes',         'Diagnóstico', 1, TIMESTAMPTZ '2026-10-12 19:00'),
    ('tiago.ferreira@alfas.test', 'Gerir a ansiedade nos testes',         'Diagnóstico', 2, TIMESTAMPTZ '2026-10-13 19:00'),
    ('tiago.ferreira@alfas.test', 'Gerir a ansiedade nos testes',         'Final',       1, TIMESTAMPTZ '2026-11-10 19:00')   -- B021: abaixo dos 85, sem certificado
) AS v(email, resource, quiztype, attempt_number, started_at)
JOIN users     u ON u.email = v.email
JOIN resources r ON r.name  = v.resource
JOIN quiztypes t ON t.type  = v.quiztype
JOIN quizzes   z ON z.resource_id = r.id AND z.quiztype_id = t.id;

-- Uma linha por pergunta em cada tentativa. answer NULL = pergunta em branco (conta como errada, P1).
-- A FK composta (answer_id, question_id) garante que a resposta é mesmo daquela pergunta.
INSERT INTO attempt_answers (quiz_attempt_id, question_id, answer_id, is_correct)
SELECT qa.id, q.id, a.id, COALESCE(a.correct, false)
FROM (VALUES
    -- Beatriz, ansiedade: diagnóstico 1 de 3 certas, final 3 de 3
    ('beatriz.sousa@alfas.test',  'Gerir a ansiedade nos testes', 'Diagnóstico', 1, 'O que é a ansiedade?',                                    'Uma reação normal do corpo ao stress'),
    ('beatriz.sousa@alfas.test',  'Gerir a ansiedade nos testes', 'Diagnóstico', 1, 'Qual destas técnicas ajuda a acalmar antes de um teste?', 'Estudar a noite toda'),
    ('beatriz.sousa@alfas.test',  'Gerir a ansiedade nos testes', 'Diagnóstico', 1, 'Quando deves pedir ajuda a um adulto?',                   'Só quando tiveres negativa'),
    ('beatriz.sousa@alfas.test',  'Gerir a ansiedade nos testes', 'Final',       1, 'O que é a ansiedade?',                                    'Uma reação normal do corpo ao stress'),
    ('beatriz.sousa@alfas.test',  'Gerir a ansiedade nos testes', 'Final',       1, 'Qual destas técnicas ajuda a acalmar antes de um teste?', 'Respirar devagar e fundo'),
    ('beatriz.sousa@alfas.test',  'Gerir a ansiedade nos testes', 'Final',       1, 'Quando deves pedir ajuda a um adulto?',                   'Quando a ansiedade te impede de fazer o dia a dia'),
    -- Beatriz, alimentação: diagnóstico 2 de 3, final 3 de 3
    ('beatriz.sousa@alfas.test',  'Alimentação equilibrada no dia a dia', 'Diagnóstico', 1, 'Quantas refeições por dia são recomendadas?',          '5 a 6 refeições'),
    ('beatriz.sousa@alfas.test',  'Alimentação equilibrada no dia a dia', 'Diagnóstico', 1, 'Qual é a melhor bebida para te hidratares?',           'Água'),
    ('beatriz.sousa@alfas.test',  'Alimentação equilibrada no dia a dia', 'Diagnóstico', 1, 'Que grupo ocupa a maior parte da Roda dos Alimentos?', 'Gorduras e óleos'),
    ('beatriz.sousa@alfas.test',  'Alimentação equilibrada no dia a dia', 'Final',       1, 'Quantas refeições por dia são recomendadas?',          '5 a 6 refeições'),
    ('beatriz.sousa@alfas.test',  'Alimentação equilibrada no dia a dia', 'Final',       1, 'Qual é a melhor bebida para te hidratares?',           'Água'),
    ('beatriz.sousa@alfas.test',  'Alimentação equilibrada no dia a dia', 'Final',       1, 'Que grupo ocupa a maior parte da Roda dos Alimentos?', 'Cereais, derivados e tubérculos'),
    -- Rodrigo, ansiedade: diagnóstico 1 abandonado (sem respostas); diagnóstico 2 com uma em branco; final 3 de 3
    ('rodrigo.pinto@alfas.test',  'Gerir a ansiedade nos testes', 'Diagnóstico', 2, 'O que é a ansiedade?',                                    'Uma reação normal do corpo ao stress'),
    ('rodrigo.pinto@alfas.test',  'Gerir a ansiedade nos testes', 'Diagnóstico', 2, 'Qual destas técnicas ajuda a acalmar antes de um teste?', NULL),
    ('rodrigo.pinto@alfas.test',  'Gerir a ansiedade nos testes', 'Diagnóstico', 2, 'Quando deves pedir ajuda a um adulto?',                   'Nunca, tens de resolver sozinho'),
    ('rodrigo.pinto@alfas.test',  'Gerir a ansiedade nos testes', 'Final',       1, 'O que é a ansiedade?',                                    'Uma reação normal do corpo ao stress'),
    ('rodrigo.pinto@alfas.test',  'Gerir a ansiedade nos testes', 'Final',       1, 'Qual destas técnicas ajuda a acalmar antes de um teste?', 'Respirar devagar e fundo'),
    ('rodrigo.pinto@alfas.test',  'Gerir a ansiedade nos testes', 'Final',       1, 'Quando deves pedir ajuda a um adulto?',                   'Quando a ansiedade te impede de fazer o dia a dia'),
    -- Rodrigo, sono: diagnóstico 2 de 3 (ainda não fez o final)
    ('rodrigo.pinto@alfas.test',  'Dormir bem para aprender melhor', 'Diagnóstico', 1, 'Quantas horas deve dormir um adolescente por noite?',  '8 a 10 horas'),
    ('rodrigo.pinto@alfas.test',  'Dormir bem para aprender melhor', 'Diagnóstico', 1, 'O que prejudica mais o sono?',                         'Usar o telemóvel na cama'),
    ('rodrigo.pinto@alfas.test',  'Dormir bem para aprender melhor', 'Diagnóstico', 1, 'Porque é que dormir ajuda a aprender?',                'Não ajuda'),
    -- Tiago, ansiedade: diagnóstico 1 com 0 de 3, diagnóstico 2 com 2 de 3, final 2 de 3 (falha a do pedir ajuda)
    ('tiago.ferreira@alfas.test', 'Gerir a ansiedade nos testes', 'Diagnóstico', 1, 'O que é a ansiedade?',                                    'Uma doença rara'),
    ('tiago.ferreira@alfas.test', 'Gerir a ansiedade nos testes', 'Diagnóstico', 1, 'Qual destas técnicas ajuda a acalmar antes de um teste?', 'Beber uma bebida energética'),
    ('tiago.ferreira@alfas.test', 'Gerir a ansiedade nos testes', 'Diagnóstico', 1, 'Quando deves pedir ajuda a um adulto?',                   'Nunca, tens de resolver sozinho'),
    ('tiago.ferreira@alfas.test', 'Gerir a ansiedade nos testes', 'Diagnóstico', 2, 'O que é a ansiedade?',                                    'Uma reação normal do corpo ao stress'),
    ('tiago.ferreira@alfas.test', 'Gerir a ansiedade nos testes', 'Diagnóstico', 2, 'Qual destas técnicas ajuda a acalmar antes de um teste?', 'Respirar devagar e fundo'),
    ('tiago.ferreira@alfas.test', 'Gerir a ansiedade nos testes', 'Diagnóstico', 2, 'Quando deves pedir ajuda a um adulto?',                   'Só quando tiveres negativa'),
    ('tiago.ferreira@alfas.test', 'Gerir a ansiedade nos testes', 'Final',       1, 'O que é a ansiedade?',                                    'Uma reação normal do corpo ao stress'),
    ('tiago.ferreira@alfas.test', 'Gerir a ansiedade nos testes', 'Final',       1, 'Qual destas técnicas ajuda a acalmar antes de um teste?', 'Respirar devagar e fundo'),
    ('tiago.ferreira@alfas.test', 'Gerir a ansiedade nos testes', 'Final',       1, 'Quando deves pedir ajuda a um adulto?',                   'Nunca, tens de resolver sozinho')
) AS v(email, resource, quiztype, attempt_number, question, answer)
JOIN users         u  ON u.email = v.email
JOIN resources     r  ON r.name  = v.resource
JOIN quiztypes     t  ON t.type  = v.quiztype
JOIN quizzes       z  ON z.resource_id = r.id AND z.quiztype_id = t.id
JOIN quiz_attempts qa ON qa.user_id = u.id AND qa.quiz_id = z.id AND qa.attempt_number = v.attempt_number
JOIN questions     q  ON q.quiz_id = z.id AND q.title = v.question
LEFT JOIN answers  a  ON a.question_id = q.id AND a.answer = v.answer;   -- LEFT: em branco fica NULL

-- Submeter: as tentativas com respostas ficam com submitted_at e nota (0 a 100, P2).
-- A nota é a percentagem de respostas certas; as em branco contam como erradas.
UPDATE quiz_attempts qa
SET submitted_at = qa.started_at + interval '15 minutes',
    grade = (SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE aa.is_correct) / COUNT(*), 2)
             FROM attempt_answers aa
             WHERE aa.quiz_attempt_id = qa.id)
WHERE EXISTS (SELECT 1 FROM attempt_answers aa WHERE aa.quiz_attempt_id = qa.id);


-- =====================================================================
-- NÍVEL 7 – completions (certificados)
-- Precisa da inscrição e da tentativa do quiz Final, aprovada (nota >= pass_grade).
-- =====================================================================

INSERT INTO completions (enrollment_id, quiz_attempt_id, certificate_code, issued_at)
SELECT e.id, qa.id, v.certificate_code, qa.submitted_at
FROM (VALUES
    ('beatriz.sousa@alfas.test', 'Gerir a ansiedade nos testes',         'ALFAS-2026-0001'),
    ('beatriz.sousa@alfas.test', 'Alimentação equilibrada no dia a dia', 'ALFAS-2026-0002'),
    ('rodrigo.pinto@alfas.test', 'Gerir a ansiedade nos testes',         'ALFAS-2026-0003')
) AS v(email, resource, certificate_code)
JOIN users         u  ON u.email = v.email
JOIN resources     r  ON r.name  = v.resource
JOIN enrollments   e  ON e.user_id = u.id AND e.resource_id = r.id
JOIN quiztypes     t  ON t.type  = 'Final'
JOIN quizzes       z  ON z.resource_id = r.id AND z.quiztype_id = t.id
JOIN quiz_attempts qa ON qa.user_id = u.id AND qa.quiz_id = z.id
WHERE qa.submitted_at IS NOT NULL
  AND qa.grade >= z.pass_grade;

-- As inscrições concluídas ficam com a data de conclusão igual à do certificado.
UPDATE enrollments e
SET completed_at = c.issued_at
FROM completions c
WHERE c.enrollment_id = e.id;


-- =====================================================================
-- RESULTADOS ESPERADOS (para comparar com as queries e tirar print)
--
-- B013 – Utilizadores registados e ativos (papel UtilizadorRegistado):
--   esperado 7 registados, 4 ativos
--   (Beatriz, Tiago, Inês e Rodrigo estão Ativo;
--    Marta, Diogo e Carolina não contam como ativos.
--    O admin e o manager não contam: no total há 9 contas, 6 em Ativo.)
--
-- B014 – Recursos publicados e inscrições (total da plataforma):
--   esperado 3 recursos publicados (de 5; 1 Rascunho e 1 Arquivado ficam de fora)
--   esperado 7 inscrições válidas e 1 cancelada (8 linhas em enrollments)
--
-- B015 – Recursos concluídos por utilizador:
--   Beatriz 2, Rodrigo 1, Tiago 0, Inês 0
--
-- B007 – Site público:
--   notícias: 3 publicadas (a do Rascunho não aparece)
--   agenda: 2 atividades futuras publicadas, 1 passada; a do Rascunho não aparece
--
-- B021 – Ganho de aprendizagem (métricas, A009):
--   pré = nota da 1.ª tentativa de diagnóstico submetida
--   (uma tentativa abandonada não tem nota e não conta, RNF-R01); pós = nota do final
--   ganho = pós - pré;  ganho normalizado g = (pós - pré) / (100 - pré), null se pré = 100
--   Beatriz, ansiedade:   100 - 33.33 = 66.67   g = 1.00
--   Beatriz, alimentação: 100 - 66.67 = 33.33   g = 1.00
--   Rodrigo, ansiedade:   100 - 33.33 = 66.67   g = 1.00 (a tentativa 1 foi abandonada, conta a 2)
--   Tiago, ansiedade:   66.67 -  0.00 = 66.67   g = 0.67 (mesmo ganho da Beatriz, mas partiu do zero)
--   Rodrigo/sono não entra: ainda não fez o final.
--
-- B022 – Taxa de acerto por pergunta (só tentativas submetidas):
--   diagnóstico da ansiedade (4 respostas): "O que é a ansiedade?" 75%,
--     "Qual destas técnicas…" 25%, "Quando deves pedir ajuda…" 0%
--   final da ansiedade (3 respostas): 100%, 100% e "Quando deves pedir ajuda…" 66.67%
-- =====================================================================
