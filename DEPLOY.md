# Deploy e ambientes

|                  | Produção                                     | Staging                                                              |
| ---------------- | -------------------------------------------- | -------------------------------------------------------------------- |
| Branch           | `main` (só recebe PR vindo da `dev`)         | `dev`                                                                |
| Workflow         | `.github/workflows/deploy.yml`               | `.github/workflows/deploy-dev.yml`                                   |
| Pasta na VPS     | `~/ontime`                                   | `~/ontime-dev`                                                       |
| Compose          | `docker-compose.yml`                         | `docker-compose.yml` + `docker-compose.staging.yml`, `-p ontime-dev` |
| Banco            | Postgres do compose (volume `postgres_data`) | Neon (`DATABASE_URL` no `.env` do staging)                           |
| Porta (loopback) | 3050                                         | 3051                                                                 |
| Dados            | reais; primeira empresa via `db:bootstrap`   | seed de demonstração (`db:seed`)                                     |
| `APP_ENV`        | `production` (o seed recusa)                 | `staging`                                                            |

Os dois workflows rodam "Verificar" (check, lint, testes unitários) e só então entram por SSH
(secrets `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`), fazem `git pull` e reconstroem o container na
própria VPS. Compartilham o grupo de `concurrency` `vps-build`: um build espera o outro, porque dois
ao mesmo tempo estouram os 2 GB da máquina.

## Fluxo de branches

`feature/*` → PR para `dev` → staging publica sozinho → validado, PR `dev` → `main` → produção.
O `origin` empurra para GitHub e GitLab juntos; as Actions só rodam no GitHub.

## Staging: primeira instalação

```bash
git clone https://github.com/giangarima/GestaoPontoDigital.git ~/ontime-dev
cd ~/ontime-dev && git checkout dev
cp .env.example .env   # DATABASE_URL do Neon (?sslmode=require), PORT=3051,
                       # ORIGIN=https://dev.<domínio>, JWT_SECRET próprio, COMPROVANTE_SKIP_SIGN=true,
                       # ASSISTENTE_URL=http://assistente:3000 (ver "Assistente de RH" abaixo)
docker compose -p ontime-dev -f docker-compose.yml -f docker-compose.staging.yml up -d --build app
docker compose -p ontime-dev -f docker-compose.yml -f docker-compose.staging.yml exec app npm run db:seed
```

O proxy da VPS é o **Caddy** (portas 80/443, HTTPS automático). Acrescente ao
`/etc/caddy/Caddyfile`:

```
dev.<domínio> {
	reverse_proxy 127.0.0.1:3051
}
```

e rode `sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile && sudo systemctl reload caddy`.
O certificado sai sozinho quando o registro A `dev` apontar para a VPS. O `ORIGIN` precisa bater
exatamente com a URL pública.

Cuidado com `source .env` no shell: as variáveis exportadas têm prioridade sobre o `.env` no compose,
e o `.env` da produção carregado na sessão faz o staging subir na porta e no banco errados. Use um
subshell: `(set -a; source .env; set +a; comando)`.

## Assistente de RH

O chat do admin vem de um serviço separado ([portaria-llm](https://github.com/angelofonseca/portaria-llm)),
que roda na mesma VPS em compose próprio e atende produção e staging. Ele não publica porta: os
dois apps falam com ele pela rede Docker `ontime-assistente`, que o compose do assistente cria e
o `docker-compose.yml` daqui declara como externa. **Suba o assistente antes**: sem a rede, o
`up` do OnTime falha.

```bash
git clone https://github.com/angelofonseca/portaria-llm.git ~/assistente
cd ~/assistente
cp .env.example .env   # OPENROUTER_API_KEY; CORS_ORIGEM pode ficar restrito, o navegador não chega nele
docker compose up -d --build
```

Nos `.env` de `~/ontime` e `~/ontime-dev`: `ASSISTENTE_URL=http://assistente:3000`, depois
recrie o app (`up -d app`). Vazio, o admin fica sem o chat e o resto segue igual. Perguntas
que a base não soube responder: `docker compose exec assistente node scripts/lacunas.js`.

## Produção: banco novo (sem seed)

```bash
cd ~/ontime
docker compose exec -T postgres pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" | gzip > ~/backup-antes.sql.gz
docker compose stop app
# Zera o schema em vez de apagar o banco: funciona até quando POSTGRES_DB=postgres.
docker compose exec postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
docker compose start app            # start:prod aplica as migrations no schema vazio
docker compose exec \
  -e EMPRESA_NOME="..." -e EMPRESA_CNPJ="..." \
  -e ADMIN_NOME="..." -e ADMIN_EMAIL="..." -e ADMIN_CPF="..." -e ADMIN_SENHA="..." \
  app npm run db:bootstrap
```

(`set -a; source .env; set +a` antes, para as variáveis `$POSTGRES_*` existirem no shell.) O
bootstrap recusa se já existe empresa. Departamentos, jornadas e colaboradores entram pela interface.

## Backup da produção

`scripts/backup-db.sh` gera `~/backups/ontime-<data>.sql.gz`, mantém 14 dias e, com `BACKUP_S3_URI`
no `.env`, copia para o S3. Cron diário às 3h:

```
0 3 * * * $HOME/ontime/scripts/backup-db.sh >> $HOME/backups/backup.log 2>&1
```

Restaurar: `gunzip -c arquivo.sql.gz | docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"`.
