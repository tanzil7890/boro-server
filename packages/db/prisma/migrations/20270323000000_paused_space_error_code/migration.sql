-- The refusal of runs in a paused Space keeps its message and its trigger; its error code is
-- renamed. A database migrated before the rename still holds the function with the earlier code,
-- so the function is defined again here.
CREATE OR REPLACE FUNCTION refuse_runs_in_paused_space() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM "spaces" WHERE "id" = NEW."spaceId" AND "pausedAt" IS NOT NULL) THEN
    RAISE EXCEPTION 'This space is paused' USING ERRCODE = 'BOR01';
  END IF;
  RETURN NEW;
END;
$$;
