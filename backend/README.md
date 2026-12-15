# ALFAS — Backend Flask

## Preparar o ambiente local

1. Cria uma base de dados PostgreSQL local e, a partir da raiz do repositório, executa `database/schema.sql` e depois `database/seed.sql`.
2. Na pasta `backend`, cria e ativa um ambiente virtual:

   ```bash
   python -m venv .venv
   source .venv/bin/activate
   ```

   No Windows, ativa-o com `.venv\\Scripts\\activate`.

3. Instala as dependências:

   ```bash
   pip install -r requirements.txt
   ```

4. Copia `.env.example` para `.env` e ajusta `DATABASE_URL` à tua instalação PostgreSQL. O `.env` está excluído do Git; não o commits.
5. Inicia o servidor, a partir da pasta `backend`:

   ```bash
   flask --app app:create_app run --debug
   ```

## Verificação do serviço

`GET /health` executa `SELECT 1` na base de dados e devolve:

- `200` com `{"status":"ok","database":"connected"}` quando a ligação funciona;
- `503` quando `DATABASE_URL` está ausente ou a base de dados não está acessível.

O endpoint não devolve a URL, credenciais ou detalhes internos da ligação.

O `app.py` reutiliza a configuração e as rotas do registo B010. A função de ligação em `database.py` é partilhada pelo endpoint de saúde e pelo módulo de registo.

## Autenticação (B011)

`POST /api/login` recebe `{"email":"...","password":"..."}`.

- Credenciais inválidas: `401` com `invalid_credentials`.
- Conta cujo estado não é `Ativo`: `403` com `account_not_active`.
- Login válido: `200` com `token`, `expires_in` e dados básicos do utilizador.

Os tokens JWT são assinados com `SECRET_KEY` e expiram ao fim de `JWT_EXPIRATION_MINUTES` (60 por defeito).

Em desenvolvimento, `SECRET_KEY` pode ser omitida, mas a aplicação gera uma chave temporária que muda em cada reinício e invalida os tokens anteriores. Em produção, `SECRET_KEY` é obrigatória e deve ter pelo menos 32 caracteres. Usa uma chave aleatória longa e estável, por exemplo gerada com `python -c "import secrets; print(secrets.token_urlsafe(48))"`.

## Estatísticas do dashboard (B013–B015)

Estão em `stats_api.py`, registadas no `app.py`. Cada rota corre uma só query e devolve JSON.

| Método e rota | US | Resposta com o `database/seed.sql` |
|---|---|---|
| `GET /api/stats/users` | B013 | `{"registados": 7, "ativos": 4}`: só conta o papel UtilizadorRegistado |
| `GET /api/stats/resources` | B014 | `{"recursos_publicados": 3, "inscricoes": 7}`: as inscrições canceladas não contam |
| `GET /api/stats/users/<id>/completed` | B015 | `{"user_id": 4, "recursos_concluidos": 2}` para a Beatriz; `404` se o utilizador não existir |

Se a base de dados não estiver configurada ou acessível, as três rotas devolvem `503`.
