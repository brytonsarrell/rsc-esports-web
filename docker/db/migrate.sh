#!/bin/sh
# =============================================================================
# One-shot job: applies supabase/migrations/*.sql in order (each once, tracked
# in supabase_migrations.schema_migrations like the Supabase CLI), then loads
# supabase/seed.sql and supabase/seeds/*.sql once each when SEED=true. Safe to re-run on every `up`.
# =============================================================================
set -eu

export PGHOST="${PGHOST:-db}" PGPORT="${PGPORT:-5432}" PGUSER="${PGUSER:-postgres}" PGDATABASE="${PGDATABASE:-postgres}"
PSQL="psql -X -q -v ON_ERROR_STOP=1"

$PSQL <<'SQL'
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);
create table if not exists supabase_migrations.seed_files (path text primary key, hash text not null);
SQL

for file in /supabase/migrations/*.sql; do
  base=${file##*/}
  base=${base%.sql}
  version=${base%%_*}
  name=${base#*_}
  if [ "$($PSQL -tAc "select 1 from supabase_migrations.schema_migrations where version = '$version'")" = "1" ]; then
    echo "migrate: already applied $base"
    continue
  fi
  echo "migrate: applying $base"
  $PSQL --single-transaction -f "$file"
  $PSQL -c "insert into supabase_migrations.schema_migrations (version, name) values ('$version', '$name')"
done

if [ "${SEED:-true}" = "true" ]; then
  # Each seed file is loaded once, so a newly added file reaches existing databases too.
  for file in /supabase/seed.sql /supabase/seeds/*.sql; do
    [ -f "$file" ] || continue
    path="supabase${file#/supabase}"
    if [ "$($PSQL -tAc "select 1 from supabase_migrations.seed_files where path = '$path'")" = "1" ]; then
      echo "seed: already loaded $path"
    else
      echo "seed: loading $path (local test data)"
      $PSQL --single-transaction -f "$file"
      $PSQL -c "insert into supabase_migrations.seed_files (path, hash) values ('$path', 'docker')"
    fi
  done
fi

# Make sure PostgREST sees the new schema right away.
$PSQL -c "notify pgrst, 'reload schema'"
echo "migrate: done"
