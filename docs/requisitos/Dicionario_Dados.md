# Dicionário de Dados — ALFAS

Este dicionário acompanha o Modelo Relacional v1.1 usado no projeto. Os nomes das tabelas e dos campos ficam em inglês para poderem ser comparados diretamente com o ficheiro `modelos-dados.drawio`.

## Convenções e limites

- `PK` é chave primária, `FK` é chave estrangeira e `UK` indica um valor único.
- `ON DELETE` diz o que acontece a esta linha quando a linha para onde a FK aponta é apagada: `CASCADE` apaga também esta linha; `RESTRICT` impede o apagar enquanto esta linha existir; `SET NULL` mantém esta linha e põe a FK a NULL.
- A coluna **Tipo** segue o esquema físico em `database/schema.sql` (PostgreSQL 18): tipo SQL, tamanho e default, quando existe. `(identity)` indica uma chave gerada automaticamente (`GENERATED ALWAYS AS IDENTITY`). A nulabilidade é indicada nos campos em que as regras do modelo a definem; a definição completa de cada campo está no `schema.sql`.
- As relações e regras abaixo seguem o MRD. Quando uma regra vem de uma nota do diagrama, é indicada junto da tabela correspondente.

## Utilizadores e permissões

### `users`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identifica a conta. |
| `name` | `VARCHAR(100)` |  | Nome do utilizador. |
| `gender_id` | `INTEGER` | FK → `genders.id`, ON DELETE RESTRICT | Género escolhido no perfil. |
| `schoolyear_id` | `INTEGER` | FK → `schoolyears.id`, NULL permitido, ON DELETE RESTRICT | Ano de escolaridade indicado no perfil. Fica NULL nas contas de Administrador e Manager, que não são alunos; no registo de um aluno é obrigatório. |
| `birth_date` | `DATE` |  | Data de nascimento, usada para determinar menoridade. |
| `language_id` | `INTEGER`, default `1` | FK → `languages.id`, ON DELETE RESTRICT | Idioma preferido. O MRD indica PT como valor por omissão. |
| `email` | `VARCHAR(255)` | UNIQUE (sem contar maiúsculas) | Endereço de email do utilizador. Não pode haver dois emails iguais, mesmo com maiúsculas diferentes (índice único em `lower(email)`). |
| `img_url` | `TEXT` |  | URL da imagem do utilizador. |
| `email_verified_at` | `TIMESTAMPTZ` | NULL permitido | Data/hora de confirmação do email; fica NULL enquanto o email não for confirmado. |
| `password` | `VARCHAR(255)` |  | Hash bcrypt da palavra-passe (60 caracteres). A palavra-passe nunca é guardada em texto. |
| `remember_token` | `VARCHAR(100)` |  | Token usado para manter a sessão, quando aplicável. |
| `userstate_id` | `INTEGER` | FK → `userstates.id`, ON DELETE RESTRICT | Estado atual da conta. A nota P5 enumera os estados usados no registo e no consentimento. |

### `genders`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identifica o registo de género. |
| `gender` | `VARCHAR(50)` | UK | Nome do género apresentado. |

**Valores:** Masculino, Feminino, Outro, PrefiroNãoDizer.

### `schoolyears`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identifica o ano de escolaridade. |
| `schoolyear` | `VARCHAR(20)` | UK | Ano de escolaridade apresentado. |

**Valores:** 7.º, 8.º, 9.º, 10.º, 11.º e 12.º ano.

### `userstates`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador do estado da conta. |
| `state` | `VARCHAR(50)` | UK | Estado da conta. A nota P5 menciona PendenteEmail, PendenteConsentimento, Ativo e Bloqueado. |

**Valores:** PendenteEmail, PendenteConsentimento, Ativo, Bloqueado.

### `roles`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identifica o papel. |
| `name` | `VARCHAR(50)` | UK | Nome do papel. Valores: `UtilizadorRegistado`, `Manager`, `Administrador`. |

**Valores:** UtilizadorRegistado, Manager, Administrador.

### `role_user`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `role_id` | `INTEGER` | PK composta, FK1 → `roles.id`, ON DELETE CASCADE | Papel associado ao utilizador. |
| `user_id` | `INTEGER` | PK composta, FK2 → `users.id`, ON DELETE CASCADE | Utilizador associado ao papel. |

## Recursos e conteúdos

### `resources`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identifica o recurso. |
| `name` | `VARCHAR(150)` |  | Nome do recurso. |
| `description` | `TEXT` |  | Descrição do recurso. |
| `healtharea_id` | `INTEGER` | FK → `healthareas.id`, ON DELETE RESTRICT | Área de saúde do recurso. |
| `resourcetype_id` | `INTEGER` | FK → `resourcetypes.id`, ON DELETE RESTRICT | Tipo do recurso. |
| `resourcestate_id` | `INTEGER` | FK → `resourcestates.id`, ON DELETE RESTRICT | Estado de publicação/gestão do recurso. |
| `img_url` | `TEXT` |  | URL da imagem do recurso. |
| `badge_url` | `TEXT` |  | Endereço da imagem do badge do recurso. |

### `healthareas`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identifica a área de saúde. |
| `title` | `VARCHAR(150)` |  | Título da área. |
| `subtitle` | `VARCHAR(255)` |  | Subtítulo da área. |
| `description` | `TEXT` |  | Descrição da área. |
| `icon` | `VARCHAR(100)` |  | Ícone associado à área. |
| `img_url` | `TEXT` |  | URL da imagem da área. |
| `video_url` | `TEXT` |  | URL do vídeo associado à área. |
| `resourcestate_id` | `INTEGER` | FK → `resourcestates.id`, ON DELETE RESTRICT | Estado de publicação da área. |

### `resourcetypes`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identifica o tipo de recurso. |
| `type` | `VARCHAR(50)` | UK | Nome do tipo de recurso. |

**Valores:** Workshop, Webinar.

### `resourcestates`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identifica o estado do recurso. |
| `state` | `VARCHAR(50)` | UK | Nome do estado do recurso. |

**Valores:** Rascunho, Publicado, Arquivado.

### `resourcelevels`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador do nível do recurso. |
| `level` | `INTEGER` |  | Número do nível (1, 2, 3…), único dentro de cada recurso. |
| `title` | `VARCHAR(150)` |  | Título do nível. |
| `description` | `TEXT` |  | Descrição do nível. |
| `video_url` | `TEXT` |  | URL do vídeo do nível. |
| `pdf_url` | `TEXT` |  | URL do PDF do nível. |
| `resource_id` | `INTEGER` | FK → `resources.id`, ON DELETE CASCADE | Recurso a que pertence o nível. |
| `resourcestate_id` | `INTEGER` | FK → `resourcestates.id`, ON DELETE RESTRICT | Estado do nível. |

**Regras no schema:** `UNIQUE(resource_id, level)`: um recurso não pode ter dois níveis com o mesmo número. `CHECK (level > 0)`.

### `contents`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador do conteúdo. |
| `title` | `VARCHAR(150)` |  | Título do conteúdo. |
| `description` | `TEXT` |  | Descrição do conteúdo. |
| `author` | `VARCHAR(150)` |  | Autor do conteúdo. |
| `url` | `TEXT` |  | URL do conteúdo. |
| `healtharea_id` | `INTEGER` | FK → `healthareas.id`, ON DELETE RESTRICT | Área de saúde associada ao conteúdo. |
| `resourcestate_id` | `INTEGER` | FK → `resourcestates.id`, ON DELETE RESTRICT | Estado do conteúdo. |
| `contenttype_id` | `INTEGER` | FK → `contenttypes.id`, ON DELETE RESTRICT | Tipo do conteúdo. |

### `contenttypes`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador do tipo de conteúdo. |
| `type` | `VARCHAR(50)` | UK | Designação do tipo de conteúdo. |

**Valores:** Artigo, Vídeo, Documento, Infografia, Podcast.

### `news`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador da notícia. |
| `title` | `VARCHAR(150)` |  | Título da notícia. |
| `description` | `TEXT` |  | Texto descritivo da notícia. |
| `author` | `VARCHAR(150)` |  | Autor da notícia. |
| `news_date` | `DATE` |  | Data da notícia. |
| `img_url` | `TEXT` |  | URL da imagem da notícia. |
| `healtharea_id` | `INTEGER` | FK → `healthareas.id`, ON DELETE RESTRICT | Área de saúde associada à notícia. |
| `resourcestate_id` | `INTEGER` | FK → `resourcestates.id`, ON DELETE RESTRICT | Estado da notícia. |

### `activities`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador da atividade. |
| `title` | `VARCHAR(150)` |  | Título da atividade. |
| `description` | `TEXT` |  | Descrição da atividade. |
| `activity_datetime` | `TIMESTAMPTZ` |  | Data e hora da atividade. |
| `url` | `TEXT` |  | URL relacionada com a atividade. |
| `healtharea_id` | `INTEGER` | FK → `healthareas.id`, ON DELETE RESTRICT | Área de saúde associada à atividade. |
| `resourcestate_id` | `INTEGER` | FK → `resourcestates.id`, ON DELETE RESTRICT | Estado da atividade. |

## Questionários e avaliação

### `quizzes`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador do questionário. |
| `name` | `VARCHAR(150)` |  | Nome do questionário. |
| `description` | `TEXT` |  | Descrição do questionário. |
| `resource_id` | `INTEGER` | FK → `resources.id`, ON DELETE CASCADE | Recurso a que pertence o questionário. |
| `quiztype_id` | `INTEGER` | FK → `quiztypes.id`, ON DELETE RESTRICT | Tipo do questionário, por exemplo diagnóstico ou final. |
| `qastate_id` | `INTEGER` | FK → `qastates.id`, ON DELETE RESTRICT | Estado do questionário. |
| `max_attempts` | `INTEGER` |  | Número máximo de tentativas; a nota P2 indica 2 para diagnóstico e 1 para final. |
| `pass_grade` | `NUMERIC(5,2)`, default `85` |  | Nota mínima de aprovação; a nota P4 indica default de 85%. |

**Regra indicada no MRD:** existe no máximo um questionário de cada tipo por recurso (`UNIQUE(resource_id, quiztype_id)`).

**Regras no schema:** `CHECK (max_attempts > 0)` e `CHECK (pass_grade BETWEEN 0 AND 100)`. O limite da P2 (diagnóstico 2, final 1) não é verificado pela base de dados: é validado no backend quando se cria a tentativa.

### `quiztypes`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador do tipo de questionário. |
| `type` | `VARCHAR(50)` | UK | Designação do tipo de questionário. |

**Valores:** Diagnóstico, Final.

### `qastates`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador do estado de questionário/pergunta/resposta. |
| `state` | `VARCHAR(50)` | UK | Designação do estado. |

**Valores:** Ativa, Inativa.

### `questions`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador da pergunta. |
| `title` | `TEXT` |  | Enunciado da pergunta. |
| `quiz_id` | `INTEGER` | FK → `quizzes.id`, ON DELETE CASCADE | Questionário a que pertence a pergunta. |
| `qastate_id` | `INTEGER` | FK → `qastates.id`, ON DELETE RESTRICT | Estado da pergunta. |

### `answers`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador da resposta possível. |
| `answer` | `TEXT` |  | Texto da resposta possível. |
| `question_id` | `INTEGER` | FK → `questions.id`, ON DELETE CASCADE | Pergunta a que pertence a resposta. |
| `correct` | `BOOLEAN`, default `false` |  | Indica se a resposta é considerada correta. |
| `qastate_id` | `INTEGER` | FK → `qastates.id`, ON DELETE RESTRICT | Estado da resposta. |

**Regra:** `UNIQUE(id, question_id)`, usado pela FK composta de `attempt_answers`.

### `quiz_attempts`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador da tentativa. |
| `grade` | `NUMERIC(5,2)` | NULL permitido | Nota da tentativa; fica NULL se a tentativa for abandonada antes da submissão. A nota P2 indica escala de 0 a 100%. |
| `submitted_at` | `TIMESTAMPTZ` | NULL permitido | Data e hora de submissão; fica NULL se a tentativa for abandonada. |
| `user_id` | `INTEGER` | FK → `users.id`, ON DELETE CASCADE | Utilizador que respondeu. |
| `quiz_id` | `INTEGER` | FK → `quizzes.id`, ON DELETE RESTRICT | Questionário respondido. |
| `attempt_number` | `INTEGER` |  | Número sequencial da tentativa do utilizador. |
| `started_at` | `TIMESTAMPTZ`, default `now()` |  | Data e hora de início. |

**Regra indicada no MRD:** `UNIQUE(user_id, quiz_id, attempt_number)`. O cálculo do ganho usa a primeira tentativa do diagnóstico que foi submetida (`submitted_at` preenchido). Uma tentativa abandonada não tem nota e não conta para as estatísticas (RNF-R01). Como os materiais só ficam disponíveis depois do diagnóstico (RF06), a tentativa submetida a seguir continua a medir o conhecimento inicial.

**Regras no schema:** `CHECK (grade BETWEEN 0 AND 100)` e `CHECK (attempt_number > 0)`. `CHECK ((grade IS NULL) = (submitted_at IS NULL))`: uma tentativa só tem nota depois de submetida, e uma tentativa submetida tem sempre nota. `CHECK (submitted_at IS NULL OR submitted_at >= started_at)`: não se submete antes de começar. Apagar um utilizador apaga as tentativas dele (`ON DELETE CASCADE`): o MRD diz que os dados pessoais são apagados, e uma tentativa sem utilizador já não serve para calcular o ganho. Um questionário com tentativas não pode ser apagado (`ON DELETE RESTRICT`), para proteger o histórico.

### `attempt_answers`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador do registo de resposta. |
| `quiz_attempt_id` | `INTEGER` | FK → `quiz_attempts.id`, ON DELETE CASCADE | Tentativa a que pertence a resposta. |
| `question_id` | `INTEGER` | FK → `questions.id`, ON DELETE RESTRICT | Pergunta respondida ou deixada em branco. |
| `answer_id` | `INTEGER` | FK composta (`answer_id`, `question_id`) → `answers(id, question_id)`, NULL permitido, ON DELETE RESTRICT | Resposta escolhida. Fica NULL quando a pergunta é deixada em branco; essa resposta conta como errada. |
| `is_correct` | `BOOLEAN`, default `false` |  | Resultado de correção guardado na submissão, preservando o histórico. |

**Regra indicada no MRD:** `UNIQUE(quiz_attempt_id, question_id)`. A base de dados garante que `answer_id` pertence a `question_id`, através da FK composta. Quando `answer_id` é NULL (pergunta em branco), a FK não é verificada.

## Inscrições e conclusão de formações

### `enrollments`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador da inscrição. |
| `user_id` | `INTEGER` | FK → `users.id`, ON DELETE CASCADE | Utilizador inscrito. |
| `resource_id` | `INTEGER` | FK → `resources.id`, ON DELETE RESTRICT | Recurso em que o utilizador se inscreveu. |
| `enrollmentstate_id` | `INTEGER` | FK → `enrollmentstates.id`, ON DELETE RESTRICT | Estado da inscrição. |
| `enrolled_at` | `TIMESTAMPTZ`, default `now()` |  | Data e hora da inscrição. |
| `completed_at` | `TIMESTAMPTZ` | NULL permitido | Data e hora da conclusão; fica NULL enquanto a inscrição não estiver concluída. |

**Regras indicadas no MRD:** `UNIQUE(user_id, resource_id)`. Estados indicados: inscrito, em curso, concluído e cancelado.

**Regras no schema:** `CHECK (completed_at IS NULL OR completed_at >= enrolled_at)`: uma inscrição não pode ser concluída antes de ser feita.

### `enrollmentstates`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador do estado da inscrição. |
| `state` | `VARCHAR(50)` | UK | Designação do estado da inscrição. |

**Valores:** Inscrito, EmCurso, Concluído, Cancelado.

### `favorites`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `user_id` | `INTEGER` | PK composta, FK1 → `users.id`, ON DELETE CASCADE | Utilizador que marcou o recurso como favorito. |
| `resource_id` | `INTEGER` | PK composta, FK2 → `resources.id`, ON DELETE CASCADE | Recurso marcado como favorito. |
| `created_at` | `TIMESTAMPTZ`, default `now()` |  | Data e hora em que o favorito foi criado. |

### `resourcelevel_user`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador do progresso no nível. |
| `enrollment_id` | `INTEGER` | FK → `enrollments.id`, ON DELETE CASCADE | Inscrição a que pertence o progresso. |
| `resourcelevel_id` | `INTEGER` | FK → `resourcelevels.id`, ON DELETE CASCADE | Nível cujo progresso é acompanhado. |
| `progress` | `NUMERIC(5,2)`, default `0` |  | Progresso do utilizador nesse nível. |

**Regras no schema:** `UNIQUE(enrollment_id, resourcelevel_id)`: há um só registo de progresso por nível em cada inscrição. `CHECK (progress BETWEEN 0 AND 100)`.

### `completions`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador do registo de conclusão/certificação. |
| `enrollment_id` | `INTEGER` | FK → `enrollments.id`, UK, ON DELETE CASCADE | Inscrição concluída. |
| `quiz_attempt_id` | `INTEGER` | FK → `quiz_attempts.id`, ON DELETE CASCADE | Tentativa associada à emissão. |
| `certificate_code` | `VARCHAR(50)` | UK | Código único do certificado. |
| `issued_at` | `TIMESTAMPTZ`, default `now()` |  | Data e hora de emissão do certificado. |

**Nota do MRD:** o badge usa `resources.badge_url`; a regra de aprovação é definida em `quizzes.pass_grade` e aplicada no backend.

**Regras no schema:** `UNIQUE(enrollment_id)`: no máximo um certificado por inscrição. `UNIQUE(certificate_code)`: não há dois certificados com o mesmo código.

## Notícias, atividades e destaques

### `highlights`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador do destaque. |
| `resource_id` | `INTEGER` | FK → `resources.id`, NULL se não selecionado, ON DELETE CASCADE | Recurso destacado, quando este é o tipo escolhido. |
| `news_id` | `INTEGER` | FK → `news.id`, NULL se não selecionado, ON DELETE CASCADE | Notícia destacada, quando este é o tipo escolhido. |
| `activity_id` | `INTEGER` | FK → `activities.id`, NULL se não selecionado, ON DELETE CASCADE | Atividade destacada, quando este é o tipo escolhido. |
| `content_id` | `INTEGER` | FK → `contents.id`, NULL se não selecionado, ON DELETE CASCADE | Conteúdo destacado, quando este é o tipo escolhido. |
| `starts_at` | `TIMESTAMPTZ` |  | Início do período do destaque. |
| `ends_at` | `TIMESTAMPTZ` |  | Fim do período do destaque. |
| `position` | `INTEGER` |  | Posição de apresentação do destaque. |
| `created_by` | `INTEGER` | FK → `users.id`, NULL permitido, ON DELETE SET NULL | Utilizador que criou o destaque. Fica NULL se esse utilizador for apagado, para o destaque não desaparecer com ele. |

**Regra indicada no MRD:** exatamente uma das quatro referências (`resource_id`, `news_id`, `activity_id`, `content_id`) deve estar preenchida.

**Regras no schema:** a regra do MRD é garantida com `CHECK (num_nonnulls(resource_id, news_id, activity_id, content_id) = 1)`. `CHECK (ends_at > starts_at)`: o destaque acaba depois de começar. `CHECK (position > 0)`.

## Consentimento parental e idiomas

### `parental_consents`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador do registo de consentimento. |
| `user_id` | `INTEGER` | FK → `users.id`, ON DELETE CASCADE | Conta de menor a que o consentimento se refere. |
| `guardian_name` | `VARCHAR(100)` |  | Nome do encarregado de educação. |
| `guardian_email` | `VARCHAR(255)` |  | Email do encarregado de educação. |
| `token_hash` | `VARCHAR(255)` | UK | Hash do token usado no pedido de consentimento. |
| `requested_at` | `TIMESTAMPTZ`, default `now()` |  | Data e hora do pedido. |
| `expires_at` | `TIMESTAMPTZ` |  | Data e hora de expiração do pedido. |
| `consented_at` | `TIMESTAMPTZ` | NULL permitido | Data e hora em que o consentimento foi dado; fica NULL enquanto não houver consentimento. |
| `revoked_at` | `TIMESTAMPTZ` | NULL permitido | Data e hora da revogação; fica NULL enquanto o consentimento não for revogado. |

**Regra indicada no MRD:** a renovação é registada numa nova linha, preservando a linha anterior e o histórico. Após revogação, a conta fica bloqueada; sem novo consentimento em 30 dias, a conta e os dados pessoais são apagados.

**Regras no schema:** `UNIQUE(token_hash)`. `CHECK (expires_at > requested_at)`: o pedido expira depois de ser feito. `CHECK (consented_at IS NULL OR consented_at >= requested_at)`: o consentimento não pode ser dado antes do pedido. `CHECK (revoked_at IS NULL OR (consented_at IS NOT NULL AND revoked_at >= consented_at))`: só se revoga um consentimento que foi dado, e nunca antes de ter sido dado.

### `languages`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador do idioma. |
| `code` | `VARCHAR(10)` | UK | Código único do idioma. |
| `name` | `VARCHAR(50)` |  | Nome do idioma. |

**Idiomas previstos inicialmente:** PT e EN. A nota P6 prevê que possam ser acrescentados outros idiomas.

## Tabelas de tradução

As tabelas de tradução guardam valores localizados associados à entidade original e ao idioma. O MRD indica unicidade por par entidade/idioma (`UNIQUE(entidade_id, language_id)`). O schema implementa esta regra nas 9 tabelas de tradução. O texto base das tabelas originais é PT; as tabelas abaixo suportam EN e futuros idiomas.

### `resource_translations`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador da tradução. |
| `resource_id` | `INTEGER` | FK → `resources.id`, ON DELETE CASCADE | Recurso traduzido. |
| `language_id` | `INTEGER` | FK → `languages.id`, ON DELETE RESTRICT | Idioma da tradução. |
| `name` | `VARCHAR(150)` |  | Nome traduzido do recurso. |
| `description` | `TEXT` |  | Descrição traduzida do recurso. |

### `resourcelevel_translations`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador da tradução. |
| `resourcelevel_id` | `INTEGER` | FK → `resourcelevels.id`, ON DELETE CASCADE | Nível traduzido. |
| `language_id` | `INTEGER` | FK → `languages.id`, ON DELETE RESTRICT | Idioma da tradução. |
| `title` | `VARCHAR(150)` |  | Título traduzido do nível. |
| `description` | `TEXT` |  | Descrição traduzida do nível. |

### `healtharea_translations`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador da tradução. |
| `healtharea_id` | `INTEGER` | FK → `healthareas.id`, ON DELETE CASCADE | Área de saúde traduzida. |
| `language_id` | `INTEGER` | FK → `languages.id`, ON DELETE RESTRICT | Idioma da tradução. |
| `title` | `VARCHAR(150)` |  | Título traduzido da área. |
| `subtitle` | `VARCHAR(255)` |  | Subtítulo traduzido da área. |
| `description` | `TEXT` |  | Descrição traduzida da área. |

### `news_translations`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador da tradução. |
| `news_id` | `INTEGER` | FK → `news.id`, ON DELETE CASCADE | Notícia traduzida. |
| `language_id` | `INTEGER` | FK → `languages.id`, ON DELETE RESTRICT | Idioma da tradução. |
| `title` | `VARCHAR(150)` |  | Título traduzido da notícia. |
| `description` | `TEXT` |  | Descrição traduzida da notícia. |

### `activity_translations`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador da tradução. |
| `activity_id` | `INTEGER` | FK → `activities.id`, ON DELETE CASCADE | Atividade traduzida. |
| `language_id` | `INTEGER` | FK → `languages.id`, ON DELETE RESTRICT | Idioma da tradução. |
| `title` | `VARCHAR(150)` |  | Título traduzido da atividade. |
| `description` | `TEXT` |  | Descrição traduzida da atividade. |

### `content_translations`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador da tradução. |
| `content_id` | `INTEGER` | FK → `contents.id`, ON DELETE CASCADE | Conteúdo traduzido. |
| `language_id` | `INTEGER` | FK → `languages.id`, ON DELETE RESTRICT | Idioma da tradução. |
| `title` | `VARCHAR(150)` |  | Título traduzido do conteúdo. |
| `description` | `TEXT` |  | Descrição traduzida do conteúdo. |

### `quiz_translations`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador da tradução. |
| `quiz_id` | `INTEGER` | FK → `quizzes.id`, ON DELETE CASCADE | Questionário traduzido. |
| `language_id` | `INTEGER` | FK → `languages.id`, ON DELETE RESTRICT | Idioma da tradução. |
| `name` | `VARCHAR(150)` |  | Nome traduzido do questionário. |
| `description` | `TEXT` |  | Descrição traduzida do questionário. |

### `question_translations`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador da tradução. |
| `question_id` | `INTEGER` | FK → `questions.id`, ON DELETE CASCADE | Pergunta traduzida. |
| `language_id` | `INTEGER` | FK → `languages.id`, ON DELETE RESTRICT | Idioma da tradução. |
| `title` | `TEXT` |  | Enunciado traduzido da pergunta. |

### `answer_translations`

| Campo | Tipo | Chave / relação | Significado |
|---|---|---|---|
| `id` | `INTEGER` (identity) | PK | Identificador da tradução. |
| `answer_id` | `INTEGER` | FK → `answers.id`, ON DELETE CASCADE | Resposta traduzida. |
| `language_id` | `INTEGER` | FK → `languages.id`, ON DELETE RESTRICT | Idioma da tradução. |
| `answer` | `TEXT` |  | Texto traduzido da resposta. |

## Tipos de dados (Sprint B)

O MRD v1.1 não especifica tipos SQL, tamanhos nem defaults. Esses detalhes foram definidos na Sprint B, ao criar a base de dados física em PostgreSQL (US B009). A coluna **Tipo** reproduz o `database/schema.sql`; se o schema mudar, esta coluna tem de ser atualizada.
