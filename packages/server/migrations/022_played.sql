-- How long each character has been played, in ms. Counted from the moment this migration is applied (schema_migrations says when):
-- nothing is known of the time before, and nobody guesses. Written along with every ordinary save, never on its own.
-- Only adds: a server that does not know of it goes on playing and saving. No check, so that the rows need not be read for it.
alter table characters add column played_ms bigint not null default 0;
