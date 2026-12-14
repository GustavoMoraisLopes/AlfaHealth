# B010 — API de registo

Este módulo implementa o fluxo do A008: registo, confirmação de email e, para menores, recolha dos dados do encarregado e confirmação do consentimento.

## Preparar ambiente local

1. Criar uma base PostgreSQL e executar `database/schema.sql`.
2. Executar `database/seed.sql` quando estiver disponível. A API precisa dos valores de referência de géneros, anos escolares, estados e perfis.
3. Na pasta `backend`, criar um ambiente virtual e instalar `requirements-b010.txt`.
4. Copiar `.env.example` para `.env` e definir `DATABASE_URL` e `SECRET_KEY`. Sem SMTP configurado, os links de confirmação aparecem no log do Flask para demonstração local.
5. Iniciar com `flask --app registration_api:create_app run --port 5000`.

`MINIMUM_REGISTRATION_AGE` é obrigatório em produção e está definido como 11 anos, conforme decisão da equipa.

## Endpoints

| Método e rota | Função |
|---|---|
| `POST /api/register` | Valida os dados, guarda a palavra-passe com bcrypt, persiste o idioma (`pt`/`en`) e cria a conta em `PendenteEmail`. |
| `POST /api/register/resend-verification` | Pede outro link de confirmação sem revelar se o email tem uma conta. |
| `POST /api/register/verify-email` | Confirma o email. Adultos passam a `Ativo`; menores seguem para a etapa de dados do encarregado. |
| `POST /api/register/guardian-details` | Cria o pedido de consentimento, guarda apenas o hash do token e envia o link ao encarregado. |
| `POST /api/register/consent-details` | Mostra o nome do aluno e a validade do pedido associado ao token, sem o guardar em cache. |
| `POST /api/register/confirm-consent` | Regista o consentimento e ativa a conta do menor. |

O módulo é uma aplicação Flask autónoma para desenvolvimento da B010. Para integrar com a aplicação partilhada da B020, registar o blueprint em `app.py` e consolidar as dependências em `requirements.txt`.

## Notas de operação

- O pedido inicial de consentimento parental expira após 7 dias (`PARENTAL_CONSENT_TTL_DAYS`). Os 30 dias definidos no projeto aplicam-se à obtenção de novo consentimento após revogação.
- A eliminação de pedidos expirados tem um comando Flask (`cleanup-expired-consents`). Em execução real, deve ser agendado para correr periodicamente. A conta sem dados do encarregado expira após o prazo de `GUARDIAN_DETAILS_TTL_HOURS`.
- `users` não tem `created_at`; por isso, o modelo atual não permite apagar automaticamente contas que nunca confirmaram o email.
- A confirmação da caixa de privacidade é validada na API, mas o modelo atual não tem um campo onde guardar a data dessa confirmação.
