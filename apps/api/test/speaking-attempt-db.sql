\set ON_ERROR_STOP on
BEGIN;
DO $$
DECLARE
  owner_a bigint;
  owner_b bigint;
  phrase text;
  ref text;
  req uuid := gen_random_uuid();
  sess uuid := gen_random_uuid();
  affected integer;
BEGIN
  INSERT INTO users(email) VALUES ('speaking-test-' || gen_random_uuid() || '@example.invalid') RETURNING id INTO owner_a;
  INSERT INTO users(email) VALUES ('speaking-test-' || gen_random_uuid() || '@example.invalid') RETURNING id INTO owner_b;
  SELECT id, english INTO STRICT phrase, ref FROM speaking_phrases WHERE is_active LIMIT 1;
  INSERT INTO speaking_attempts(user_id, phrase_id, session_id, request_id, stage, reference_text, provider, reliable, overall_score, accuracy_score, fluency_score, prosody_score, assessment_details)
  VALUES (owner_a, phrase, sess, req, 'baseline', ref, 'mock', true, 80, 80, 80, 80, '{}');
  INSERT INTO speaking_attempts(user_id, phrase_id, session_id, request_id, stage, reference_text, provider, reliable, assessment_details)
  VALUES (owner_a, phrase, sess, req, 'baseline', ref, 'mock', false, '{}')
  ON CONFLICT (user_id, request_id) DO NOTHING;
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 0 THEN RAISE EXCEPTION 'Duplicate insert accepted'; END IF;
  RAISE NOTICE 'PASS duplicate request';
  INSERT INTO speaking_attempts(user_id, phrase_id, session_id, request_id, stage, reference_text, provider, reliable, assessment_details)
  VALUES (owner_b, phrase, sess, req, 'baseline', ref, 'mock', false, '{}');
  IF (SELECT count(*) FROM speaking_attempts WHERE user_id = owner_a AND request_id = req) <> 1 THEN
    RAISE EXCEPTION 'Owner A count incorrect';
  END IF;
  IF (SELECT count(*) FROM speaking_attempts WHERE user_id = owner_b AND request_id = req AND overall_score IS NULL AND accuracy_score IS NULL AND fluency_score IS NULL AND prosody_score IS NULL) <> 1 THEN
    RAISE EXCEPTION 'Owner B null score check failed';
  END IF;
  RAISE NOTICE 'PASS per-user uniqueness and unreliable null scores';
  BEGIN
    INSERT INTO speaking_attempts(user_id, phrase_id, session_id, stage, reference_text, provider, reliable, overall_score, assessment_details)
    VALUES (owner_a, phrase, sess, 'baseline', ref, 'mock', false, 0, '{}');
    RAISE EXCEPTION 'Invalid unreliable score accepted';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'PASS unreliable score constraint';
  END;
END $$;
ROLLBACK;
