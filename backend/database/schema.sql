CREATE TABLE IF NOT EXISTS users (
 id serial PRIMARY KEY, name text NOT NULL, email text UNIQUE NOT NULL, hash text NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
 digest text PRIMARY KEY, owner_id integer NOT NULL REFERENCES users ON DELETE CASCADE,
 expires timestamptz NOT NULL DEFAULT now() + interval '7 days'
);
CREATE INDEX IF NOT EXISTS sessions_expires_idx ON sessions (expires);
CREATE TABLE IF NOT EXISTS readings (
 id serial PRIMARY KEY, owner_id integer NOT NULL REFERENCES users ON DELETE CASCADE,
 day date NOT NULL, slot smallint NOT NULL CHECK(slot BETWEEN 0 AND 3),
 value integer NOT NULL CHECK(value BETWEEN 40 AND 600),
 UNIQUE(owner_id,day,slot)
);
