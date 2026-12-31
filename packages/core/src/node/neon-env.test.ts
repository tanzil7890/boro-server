import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { applyNeonEnv, NEON_MAPPED_KEYS, NEON_RUNTIME_LOGIN } from "./neon-env.js";

// The `pnpm dev` copy of the same mapping; it must behave exactly like the TypeScript one. It is a
// script outside this package, so it is loaded by its path at run time instead of imported.
const devCopyPath = path.resolve(import.meta.dirname, "../../../../scripts/neon-env.mjs");
const devCopy = (await import(pathToFileURL(devCopyPath).href)) as {
  applyNeonEnv: typeof applyNeonEnv;
  NEON_MAPPED_KEYS: string[];
  NEON_RUNTIME_LOGIN: string;
};

const pooled =
  "postgresql://neondb_owner:owner-pw@ep-example-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require";
const direct =
  "postgresql://neondb_owner:owner-pw@ep-example.us-east-2.aws.neon.tech/neondb?sslmode=require";
const storage = {
  AWS_ENDPOINT_URL_S3: "https://br-example.storage.us-east-2.aws.neon.tech",
  AWS_REGION: "us-east-2",
  AWS_ACCESS_KEY_ID: "key-id",
  AWS_SECRET_ACCESS_KEY: "key-secret",
};

const cases = {
  "nothing from Neon": { DATABASE_URL: "postgres://app:pw@127.0.0.1:5432/boro" },
  "database only": { DATABASE_URL: pooled, DATABASE_URL_UNPOOLED: direct },
  "database with a runtime password": {
    DATABASE_URL: pooled,
    DATABASE_URL_UNPOOLED: direct,
    POSTGRES_APP_PASSWORD: "app/pw with space",
  },
  "an explicit migration login": {
    DATABASE_URL: pooled,
    DATABASE_URL_UNPOOLED: direct,
    DATABASE_MIGRATION_URL: "postgres://owner:pw@db.internal/boro",
  },
  "storage without a bucket": { ...storage },
  "storage with a bucket": { ...storage, OBJECT_STORAGE_BUCKET: "uploads" },
  "storage with its own settings": {
    ...storage,
    OBJECT_STORAGE_BUCKET: "uploads",
    OBJECT_STORAGE_ENDPOINT: "https://s3.example.com",
    OBJECT_STORAGE_ACCESS_KEY_ID: "own-id",
    OBJECT_STORAGE_PATH_STYLE: "false",
  },
  "another service's AWS settings": {
    AWS_ENDPOINT_URL_S3: "https://s3.us-east-1.amazonaws.com",
    AWS_ACCESS_KEY_ID: "aws-id",
    AWS_SECRET_ACCESS_KEY: "aws-secret",
    OBJECT_STORAGE_BUCKET: "uploads",
  },
};

function mapped(apply: (env: Record<string, string | undefined>) => void, input: object) {
  const env: Record<string, string | undefined> = { ...input };
  apply(env);
  return env;
}

describe("applyNeonEnv", () => {
  it("leaves settings alone when Neon wrote none", () => {
    const input = cases["nothing from Neon"];
    expect(mapped(applyNeonEnv, input)).toEqual(input);
  });

  it("uses the direct address for the app and for migrations", () => {
    const env = mapped(applyNeonEnv, cases["database only"]);
    expect(env.DATABASE_URL).toBe(direct);
    expect(env.DATABASE_MIGRATION_URL).toBe(direct);
  });

  it("gives the app its own login when a runtime password is set", () => {
    const env = mapped(applyNeonEnv, cases["database with a runtime password"]);
    const url = new URL(env.DATABASE_URL ?? "");
    expect(url.username).toBe(NEON_RUNTIME_LOGIN);
    expect(decodeURIComponent(url.password)).toBe("app/pw with space");
    expect(url.hostname).toBe("ep-example.us-east-2.aws.neon.tech");
    expect(env.DATABASE_MIGRATION_URL).toBe(direct);
  });

  it("keeps a migration login that was set by hand", () => {
    const env = mapped(applyNeonEnv, cases["an explicit migration login"]);
    expect(env.DATABASE_MIGRATION_URL).toBe("postgres://owner:pw@db.internal/boro");
    expect(env.DATABASE_URL).toBe(direct);
  });

  it("fills in object storage only for a named bucket on Neon's endpoint", () => {
    expect(mapped(applyNeonEnv, cases["storage without a bucket"])).toEqual(storage);
    expect(mapped(applyNeonEnv, cases["storage with a bucket"])).toMatchObject({
      OBJECT_STORAGE_ENDPOINT: storage.AWS_ENDPOINT_URL_S3,
      OBJECT_STORAGE_REGION: "us-east-2",
      OBJECT_STORAGE_ACCESS_KEY_ID: "key-id",
      OBJECT_STORAGE_SECRET_ACCESS_KEY: "key-secret",
      OBJECT_STORAGE_PATH_STYLE: "true",
    });
    const other = mapped(applyNeonEnv, cases["another service's AWS settings"]);
    expect(other.OBJECT_STORAGE_ACCESS_KEY_ID).toBeUndefined();
    expect(other.OBJECT_STORAGE_ENDPOINT).toBeUndefined();
  });

  it("never replaces object storage settings that are already set", () => {
    expect(mapped(applyNeonEnv, cases["storage with its own settings"])).toMatchObject({
      OBJECT_STORAGE_ENDPOINT: "https://s3.example.com",
      OBJECT_STORAGE_ACCESS_KEY_ID: "own-id",
      OBJECT_STORAGE_PATH_STYLE: "false",
      OBJECT_STORAGE_SECRET_ACCESS_KEY: "key-secret",
    });
  });

  it("gives the same result when applied twice", () => {
    for (const input of Object.values(cases)) {
      const once = mapped(applyNeonEnv, input);
      expect(mapped(applyNeonEnv, once)).toEqual(once);
    }
  });

  it.each(Object.entries(cases))("matches the pnpm dev copy: %s", (_name, input) => {
    expect(mapped(devCopy.applyNeonEnv, input)).toEqual(mapped(applyNeonEnv, input));
    expect(devCopy.NEON_MAPPED_KEYS).toEqual([...NEON_MAPPED_KEYS]);
    expect(devCopy.NEON_RUNTIME_LOGIN).toBe(NEON_RUNTIME_LOGIN);
  });
});
