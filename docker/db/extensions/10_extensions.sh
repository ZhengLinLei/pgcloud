#!/usr/bin/env bash
# PgCloud db variants (postgis, pgvector): creates the extensions listed in PGCLOUD_EXTENSIONS (set by
# the variant's Dockerfile, space separated). Runs once, when a primary is initialised (empty PGDATA),
# from /docker-entrypoint-initdb.d/ while the temporary socket-only server is up.
# template1 first, so every database created later with CREATE DATABASE already has them;
# POSTGRES_DB was created before this script, so it needs them too. Replicas get them by streaming.
set -Eeo pipefail

[ -n "${PGCLOUD_EXTENSIONS:-}" ] || exit 0

run_psql() { PGHOST= PGHOSTADDR= psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --no-password --no-psqlrc "$@"; }

for db in template1 "$POSTGRES_DB"; do
	for ext in $PGCLOUD_EXTENSIONS; do
		echo "Creating extension $ext in $db"
		run_psql --dbname "$db" -c "CREATE EXTENSION IF NOT EXISTS \"$ext\";"
	done
done

run_psql --dbname "$POSTGRES_DB" -Atc 'SELECT extname || '"' '"' || extversion FROM pg_extension ORDER BY 1;'
