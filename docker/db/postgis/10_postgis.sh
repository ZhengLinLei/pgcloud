#!/usr/bin/env bash
# PgCloud db, postgis variant: runs once, when a primary is initialised (empty PGDATA), from
# /docker-entrypoint-initdb.d/ while the temporary socket-only server is up.
# template1 first, so every database created later with CREATE DATABASE already has PostGIS;
# POSTGRES_DB was created before this script, so it needs it too.
set -Eeo pipefail

for db in template1 "$POSTGRES_DB"; do
	echo "Creating extension postgis in $db"
	PGHOST= PGHOSTADDR= psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --no-password --no-psqlrc \
		--dbname "$db" -c 'CREATE EXTENSION IF NOT EXISTS postgis;'
done

PGHOST= PGHOSTADDR= psql --username "$POSTGRES_USER" --no-password --no-psqlrc --dbname "$POSTGRES_DB" \
	-Atc 'SELECT postgis_full_version();'
