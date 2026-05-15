-- Extensions PostgreSQL requises
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "btree_gin";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- Fonction UUID v7 (time-ordered)
CREATE OR REPLACE FUNCTION uuid_generate_v7()
RETURNS uuid
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN encode(
    set_byte(
      set_byte(
        overlay(
          gen_random_bytes(16) placing substring(
            int8send(floor(extract(epoch from clock_timestamp()) * 1000)::bigint) from 1 for 6
          ) from 1 for 6
        ),
        6, (b'0111'::bit(4)::int << 4) | (get_byte(gen_random_bytes(16), 6) & 15)
      ),
      8, (b'10'::bit(2)::int << 6) | (get_byte(gen_random_bytes(16), 8) & 63)
    ),
    'hex'
  )::uuid;
END;
$$;
