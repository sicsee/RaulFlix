-- Run once in the production Neon SQL editor before deploying the passkey
-- account-separation code. Existing credentials remain assigned to Nicolas.
ALTER TABLE "passkey_credentials"
  ADD COLUMN IF NOT EXISTS "profileSlug" TEXT NOT NULL DEFAULT 'nicolas';

CREATE INDEX IF NOT EXISTS "passkey_credentials_profileSlug_createdAt_idx"
  ON "passkey_credentials" ("profileSlug", "createdAt");
