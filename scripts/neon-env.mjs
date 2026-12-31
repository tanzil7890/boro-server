// The same mapping as packages/core/src/node/neon-env.ts, for `pnpm dev`, which runs before any
// TypeScript does. packages/core/src/node/neon-env.test.ts holds the two together: change both.

export const NEON_RUNTIME_LOGIN = "boro_app";

export const NEON_MAPPED_KEYS = [
  "DATABASE_URL",
  "DATABASE_MIGRATION_URL",
  "OBJECT_STORAGE_ENDPOINT",
  "OBJECT_STORAGE_REGION",
  "OBJECT_STORAGE_ACCESS_KEY_ID",
  "OBJECT_STORAGE_SECRET_ACCESS_KEY",
  "OBJECT_STORAGE_PATH_STYLE",
];

function isNeonEndpoint(endpoint) {
  try {
    const { protocol, hostname } = new URL(endpoint);
    return protocol === "https:" && hostname.endsWith(".neon.tech");
  } catch {
    return false;
  }
}

function fill(env, name, value) {
  if (!env[name]?.trim() && value?.trim()) env[name] = value.trim();
}

export function applyNeonEnv(env) {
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
      env.DATABASE_URL = direct;
    }
  }

  const endpoint = env.AWS_ENDPOINT_URL_S3?.trim();
  if (env.OBJECT_STORAGE_BUCKET?.trim() && endpoint && isNeonEndpoint(endpoint)) {
    fill(env, "OBJECT_STORAGE_ENDPOINT", endpoint);
    fill(env, "OBJECT_STORAGE_REGION", env.AWS_REGION);
    fill(env, "OBJECT_STORAGE_ACCESS_KEY_ID", env.AWS_ACCESS_KEY_ID);
    fill(env, "OBJECT_STORAGE_SECRET_ACCESS_KEY", env.AWS_SECRET_ACCESS_KEY);
    fill(env, "OBJECT_STORAGE_PATH_STYLE", "true");
  }
}
