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
