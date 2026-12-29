-- Contact Test: conversations started from the hidden /contact-test-2 form. The person
-- gets a private link (dtmones.com/conversation/<token>) to read DTMones's replies and
-- write back. Kept apart from contact_requests so the live /contact flow is untouched.
--
-- The landing role gets no table privilege here, only EXECUTE on the contact_thread_*
-- functions below. Each finds one thread by the SHA-256 of its link token, so the
-- landing can never list threads or read anyone's email or phone.
--
-- Additive and idempotent: creates types, tables and functions; changes nothing that
-- exists. Run with: pnpm db:migrate migrations/0020_contact_threads.sql

BEGIN;

DO $$ BEGIN
  CREATE TYPE contact_thread_language AS ENUM ('en', 'es');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE contact_thread_status AS ENUM ('new', 'read', 'replied');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE contact_message_author AS ENUM ('person', 'staff');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS contact_threads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reason contact_request_reason NOT NULL,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  language contact_thread_language NOT NULL,
  token_hash text NOT NULL UNIQUE,
  token_encrypted text NOT NULL,
  status contact_thread_status NOT NULL DEFAULT 'new',
  auto_reply_sent boolean,
  closed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT contact_threads_token_hash_format CHECK (token_hash ~ '^[0-9a-f]{64}$')
);

CREATE TABLE IF NOT EXISTS contact_thread_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid NOT NULL REFERENCES contact_threads (id) ON DELETE CASCADE,
  author contact_message_author NOT NULL,
  body text NOT NULL,
  staff_user_id text,
  email_sent boolean,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT contact_thread_messages_body_length CHECK (char_length(body) BETWEEN 1 AND 5000)
);

CREATE INDEX IF NOT EXISTS contact_thread_messages_thread
  ON contact_thread_messages (thread_id, created_at);

-- The form: one thread plus the person's first message.
CREATE OR REPLACE FUNCTION contact_thread_create(
  p_reason contact_request_reason,
  p_first_name text,
  p_last_name text,
  p_email text,
  p_phone text,
  p_language contact_thread_language,
  p_message text,
  p_token_hash text,
  p_token_encrypted text
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_id uuid;
BEGIN
  IF char_length(p_first_name) NOT BETWEEN 1 AND 80
    OR char_length(p_last_name) NOT BETWEEN 1 AND 80
    OR char_length(p_email) NOT BETWEEN 3 AND 320
    OR char_length(p_phone) NOT BETWEEN 7 AND 40
    OR char_length(p_message) NOT BETWEEN 1 AND 5000
    OR char_length(p_token_encrypted) NOT BETWEEN 1 AND 500 THEN
    RAISE EXCEPTION 'contact_thread_create: a field is empty or too long';
  END IF;

  INSERT INTO contact_threads
    (reason, first_name, last_name, email, phone, language, token_hash, token_encrypted)
  VALUES
    (p_reason, p_first_name, p_last_name, p_email, p_phone, p_language, p_token_hash, p_token_encrypted)
  RETURNING id INTO v_id;

  INSERT INTO contact_thread_messages (thread_id, author, body)
  VALUES (v_id, 'person', p_message);
END $$;

-- Whether the auto-reply email went out, reported once by the landing after sending.
CREATE OR REPLACE FUNCTION contact_thread_set_auto_reply(p_token_hash text, p_sent boolean)
RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  UPDATE contact_threads
  SET auto_reply_sent = p_sent
  WHERE token_hash = p_token_hash AND auto_reply_sent IS NULL;
$$;

-- The private page: the person's first name, language, whether it is closed, and the
-- messages. No email or phone. Null when no thread has this link.
CREATE OR REPLACE FUNCTION contact_thread_get(p_token_hash text)
RETURNS json
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT json_build_object(
    'firstName', t.first_name,
    'language', t.language,
    'closed', t.closed_at IS NOT NULL,
    'messages', COALESCE((
      SELECT json_agg(json_build_object('author', m.author, 'body', m.body, 'createdAt', m.created_at)
                      ORDER BY m.created_at, m.id)
      FROM contact_thread_messages m
      WHERE m.thread_id = t.id
    ), '[]'::json)
  )
  FROM contact_threads t
  WHERE t.token_hash = p_token_hash;
$$;

-- The person's reply from the private page. At most 2,000 characters, and at most 20
-- in a row: each DTMones message gives them 20 more. Returns
-- {status: ok | not_found | closed | invalid | limit}, plus who wrote, for the Staff notice.
CREATE OR REPLACE FUNCTION contact_thread_reply(p_token_hash text, p_body text)
RETURNS json
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_thread contact_threads%ROWTYPE;
  v_last_staff timestamptz;
  v_in_a_row integer;
BEGIN
  -- Lock the thread so two replies at once cannot both pass the limit.
  SELECT * INTO v_thread FROM contact_threads WHERE token_hash = p_token_hash FOR UPDATE;
  IF NOT FOUND THEN
    RETURN json_build_object('status', 'not_found');
  END IF;
  IF v_thread.closed_at IS NOT NULL THEN
    RETURN json_build_object('status', 'closed');
  END IF;
  IF char_length(btrim(coalesce(p_body, ''))) = 0 OR char_length(p_body) > 2000 THEN
    RETURN json_build_object('status', 'invalid');
  END IF;

  SELECT max(created_at) INTO v_last_staff
  FROM contact_thread_messages
  WHERE thread_id = v_thread.id AND author = 'staff';

  SELECT count(*) INTO v_in_a_row
  FROM contact_thread_messages
  WHERE thread_id = v_thread.id AND author = 'person'
    AND created_at > coalesce(v_last_staff, '-infinity'::timestamptz);

  IF v_in_a_row >= 20 THEN
    RETURN json_build_object('status', 'limit');
  END IF;

  INSERT INTO contact_thread_messages (thread_id, author, body)
  VALUES (v_thread.id, 'person', p_body);

  UPDATE contact_threads SET status = 'new', updated_at = now() WHERE id = v_thread.id;

  RETURN json_build_object(
    'status', 'ok',
    'threadId', v_thread.id,
    'firstName', v_thread.first_name,
    'lastName', v_thread.last_name
  );
END $$;

-- Functions are executable by PUBLIC by default: only the landing role may call them.
REVOKE ALL ON FUNCTION contact_thread_create(contact_request_reason, text, text, text, text, contact_thread_language, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION contact_thread_set_auto_reply(text, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION contact_thread_get(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION contact_thread_reply(text, text) FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dtm_landing') THEN
    GRANT EXECUTE ON FUNCTION contact_thread_create(contact_request_reason, text, text, text, text, contact_thread_language, text, text, text) TO dtm_landing;
    GRANT EXECUTE ON FUNCTION contact_thread_set_auto_reply(text, boolean) TO dtm_landing;
    GRANT EXECUTE ON FUNCTION contact_thread_get(text) TO dtm_landing;
    GRANT EXECUTE ON FUNCTION contact_thread_reply(text, text) TO dtm_landing;
  END IF;
END
$$;

COMMIT;
