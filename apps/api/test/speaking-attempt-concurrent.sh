#!/usr/bin/env bash
# Run against the local development database only.
set -euo pipefail
export PGHOST=127.0.0.1 PGPORT=5433 PGDATABASE=ie307 PGUSER=postgres
q() { psql -X -v ON_ERROR_STOP=1 -Atq "$@"; }
owner=$(q -c "INSERT INTO users(email) VALUES ('speaking-race-' || gen_random_uuid() || '@example.invalid') RETURNING id")
cleanup() { q -c "DELETE FROM users WHERE id=$owner" >/dev/null; }
trap cleanup EXIT
req=$(q -c 'SELECT gen_random_uuid()')
sess=$(q -c 'SELECT gen_random_uuid()')
insert="INSERT INTO speaking_attempts(user_id,phrase_id,session_id,request_id,stage,reference_text,provider,reliable,assessment_details) SELECT $owner,id,'$sess','$req','baseline',english,'mock',false,'{}' FROM speaking_phrases WHERE is_active ORDER BY id LIMIT 1 ON CONFLICT (user_id,request_id) DO NOTHING RETURNING id"
q -c "BEGIN; $insert; SELECT pg_sleep(2); COMMIT;" &
first=$!
sleep 0.3
q -c "$insert" &
second=$!
wait "$first"
wait "$second"
count=$(q -c "SELECT count(*) FROM speaking_attempts WHERE user_id=$owner AND request_id='$req'")
test "$count" = 1
echo "PASS concurrent duplicate request: exactly one row"
