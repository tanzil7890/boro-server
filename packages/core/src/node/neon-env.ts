/**
 * Settings the Neon CLI writes into the root `.env` (`neon env pull`, `neon deploy`), mapped onto
 * the names this app reads. scripts/neon-env.mjs is the same mapping for `pnpm dev`, which runs
 * before any TypeScript does; neon-env.test.ts holds the two together.
 *
 * Neon's DATABASE_URL is the pooled address with the owner login. The api and worker are
 * long-running, keep their own pools, listen for notifications and hold advisory locks, so they
 * use the direct address (DATABASE_URL_UNPOOLED) instead: the owner login for migrations and,
 * when POSTGRES_APP_PASSWORD is set, the runtime login for everything else.
 *
 * Object storage is filled in only for a bucket named in OBJECT_STORAGE_BUCKET and only from
 * Neon's own endpoint, so credentials configured for another AWS service are never borrowed.
 */
export const NEON_RUNTIME_LOGIN = "boro_app";

/** Every name {@link applyNeonEnv} may set. */
export const NEON_MAPPED_KEYS = [
  "DATABASE_URL",
  "DATABASE_MIGRATION_URL",
  "OBJECT_STORAGE_ENDPOINT",
  "OBJECT_STORAGE_REGION",
  "OBJECT_STORAGE_ACCESS_KEY_ID",
  "OBJECT_STORAGE_SECRET_ACCESS_KEY",
  "OBJECT_STORAGE_PATH_STYLE",
] as const;

type Env = Record<string, string | undefined>;

function isNeonEndpoint(endpoint: string): boolean {
  try {
    const { protocol, hostname } = new URL(endpoint);
    return protocol === "https:" && hostname.endsWith(".neon.tech");
  } catch {
    return false;
  }
}

function fill(env: Env, name: string, value: string | undefined): void {
  if (!env[name]?.trim() && value?.trim()) env[name] = value.trim();
}

export function applyNeonEnv(env: Env): void {
  const direct = env.DATABASE_URL_UNPOOLED?.trim();
  if (direct) {
    fill(env, "DATABASE_MIGRATION_URL", direct);
    const password = env.POSTGRES_APP_PASSWORD?.trim();
    if (password) {
      const url = new URL(direct);
      url.username = NEON_RUNTIME_LOGIN;
      url.password = password;
      env.DATABASE_URL = url.toString();
    } else {
      // One login for migrations and the app: it works, and the app warns that row-level
      // security is not enforced.
      env.DATABASE_URL = direct;
    }
  }

  const endpoint = env.AWS_ENDPOINT_URL_S3?.trim();
  if (env.OBJECT_STORAGE_BUCKET?.trim() && endpoint && isNeonEndpoint(endpoint)) {
    fill(env, "OBJECT_STORAGE_ENDPOINT", endpoint);
    fill(env, "OBJECT_STORAGE_REGION", env.AWS_REGION);
    fill(env, "OBJECT_STORAGE_ACCESS_KEY_ID", env.AWS_ACCESS_KEY_ID);
    fill(env, "OBJECT_STORAGE_SECRET_ACCESS_KEY", env.AWS_SECRET_ACCESS_KEY);
    // Neon addresses buckets in the path, never in the host name.
    fill(env, "OBJECT_STORAGE_PATH_STYLE", "true");
  }
}
