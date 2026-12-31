import { describe, expect, it, vi } from "vitest";
import {
  databaseUrls,
  provisionRuntimeRole,
  rejectsPasswordVerifier,
  rowSecurityWarning,
  scramSha256Verifier,
  timeZoneWarning,
} from "./database-access.js";

const sent = vi.hoisted(() => [] as string[]);
vi.mock("pg", async (importActual) => ({
  ...(await importActual<typeof import("pg")>()),
  Client: class {
    async connect() {}
    async end() {}
    async query(sql: string) {
      sent.push(sql);
      if (sql.includes("current_user"))
        return { rowCount: 1, rows: [{ can: true, superuser: true }] };
      return sql.startsWith("SELECT 1") ? { rowCount: 1, rows: [{}] } : { rowCount: 0, rows: [] };
    }
  },
}));

const owner = "postgres://boro:owner-password@postgres:5432/boro";
const runtime = "postgres://boro_app:app-password@postgres:5432/boro";

describe("databaseUrls", () => {
  it("migrates as the owner and runs the app as the runtime login", () => {
    expect(databaseUrls({ DATABASE_URL: runtime, DATABASE_MIGRATION_URL: owner })).toEqual({
      url: runtime,
      migrationUrl: owner,
      separate: true,
    });
  });

  it("falls back to one shared login when only DATABASE_URL is set", () => {
    expect(databaseUrls({ DATABASE_URL: owner })).toEqual({
      url: owner,
      migrationUrl: owner,
      separate: false,
    });
    expect(databaseUrls({ DATABASE_URL: owner, DATABASE_MIGRATION_URL: " " }).separate).toBe(false);
  });

  it("treats two URLs for the same login as shared", () => {
    const sameLogin = "postgres://boro:owner-password@127.0.0.1:5433/boro";
    expect(databaseUrls({ DATABASE_URL: sameLogin, DATABASE_MIGRATION_URL: owner }).separate).toBe(
      false,
    );
  });

  it("requires DATABASE_URL", () => {
    expect(() => databaseUrls({ DATABASE_MIGRATION_URL: owner })).toThrow("DATABASE_URL");
  });
});

describe("rowSecurityWarning", () => {
  it("is silent when the policies apply", () => {
    expect(rowSecurityWarning({ enforced: true, role: "boro_app" })).toBeUndefined();
  });

  it("says to rerun db:migrate when the bypass key is stale", () => {
    expect(rowSecurityWarning({ enforced: true, role: "boro_app", systemBlocked: true })).toMatch(
      /db:migrate/,
    );
  });

  it("names the login and why it bypasses the policies", () => {
    expect(
      rowSecurityWarning({ enforced: false, role: "boro", reason: "is a superuser" }),
    ).toContain("connects as boro, which is a superuser");
  });
});

describe("scramSha256Verifier", () => {
  it("matches what PostgreSQL stores for the same password, salt and iterations", () => {
    expect(
      scramSha256Verifier("app-password", Buffer.from("sTvbJ/EJNVLOgpmYdsR30Q==", "base64")),
    ).toBe(
      "SCRAM-SHA-256$4096:sTvbJ/EJNVLOgpmYdsR30Q==$KyaqWOivMwaMBR/m/ef/wkRtX2w6mPEhZg8xjgAKi/Y=:rGhNKb4nxeU9ipcVOm0JEOaPoHFJO2QHItj2UNOcVV4=",
    );
  });

  it("prepares the password the way PostgreSQL does before hashing", () => {
    expect(
      scramSha256Verifier("\uFB01\u00A0x", Buffer.from("n3PEXisxfO3xisw8EGkLvw==", "base64")),
    ).toBe(
      "SCRAM-SHA-256$4096:n3PEXisxfO3xisw8EGkLvw==$dHX8hzcpW/+6sZ5VFjapRaC+7GEk08wlDfKwwF0m+BU=:y2HSQo6LJdUG4Z+vmfVE1ItSGQ4qo4LeqKSY0Zn+mgM=",
    );
  });
});

describe("provisionRuntimeRole", () => {
  it("sets the runtime password without sending it to the server", async () => {
    sent.length = 0;
    await provisionRuntimeRole(owner, runtime);
    const setPassword = sent.find((sql) => sql.includes("PASSWORD"));
    expect(setPassword).toMatch(/^CREATE ROLE "boro_app" LOGIN PASSWORD 'SCRAM-SHA-256\$4096:/);
    expect(sent.join("\n")).not.toContain("app-password");
  });
});

describe("timeZoneWarning", () => {
  const session = (zone: string) =>
    ({ $queryRawUnsafe: async () => [{ zone, login: "boro_app", database: "boro" }] }) as never;

  it.each(["UTC", "Etc/UTC", "GMT", "Etc/GMT", "GMT0", "Etc/GMT+0", "Greenwich", "Zulu"])(
    "stays quiet for %s",
    async (zone) => {
      await expect(timeZoneWarning(session(zone))).resolves.toBeUndefined();
    },
  );

  it("warns for a zone with an offset, naming the database and the login", async () => {
    const warning = await timeZoneWarning(session("Europe/London"));
    expect(warning).toContain("ALTER DATABASE boro SET timezone TO 'UTC'");
    expect(warning).toContain("ALTER ROLE boro_app");
    expect(warning).not.toContain("db:migrate");
  });
});

describe("rejectsPasswordVerifier", () => {
  it("recognises the refusal of a ready-made verifier and nothing else", () => {
    const refusal = Object.assign(
      new Error(
        'Received HTTP code 400 from control plane: {"error":"Neon only supports being given plaintext passwords"}',
      ),
      { code: "XX000" },
    );
    expect(rejectsPasswordVerifier(refusal)).toBe(true);
    expect(rejectsPasswordVerifier(new Error("permission denied to alter role"))).toBe(false);
    expect(rejectsPasswordVerifier(undefined)).toBe(false);
    expect(rejectsPasswordVerifier({ message: 42 })).toBe(false);
  });
});
