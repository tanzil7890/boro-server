import { mkdir, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { configPath, loadConfig, saveConfig } from "./config.js";

it("saves the key readable by this user only, even over an open file", async () => {
  const base = await mkdtemp(path.join(tmpdir(), "boro-cli-"));
  const env = { XDG_CONFIG_HOME: base };
  try {
    const file = configPath(env);
    await mkdir(path.dirname(file), { mode: 0o755 });
    await writeFile(file, "{}", { mode: 0o644 });
    await saveConfig({ url: "https://boro.example.test", key: "boro_key" }, env);
    expect((await stat(file)).mode & 0o777).toBe(0o600);
    expect((await stat(path.dirname(file))).mode & 0o777).toBe(0o700);
    expect(await loadConfig(env)).toEqual({ url: "https://boro.example.test", key: "boro_key" });
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});

it("uses the environment alone, whatever the saved file holds", async () => {
  const base = await mkdtemp(path.join(tmpdir(), "boro-cli-"));
  const env = {
    XDG_CONFIG_HOME: base,
    BORO_URL: "https://boro.example.test/",
    BORO_API_KEY: "boro_env",
  };
  try {
    await mkdir(path.dirname(configPath(env)));
    await writeFile(configPath(env), "not json");
    expect(await loadConfig(env)).toEqual({ url: "https://boro.example.test", key: "boro_env" });
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});

it("never sends a saved key to a server only the environment names", async () => {
  const base = await mkdtemp(path.join(tmpdir(), "boro-cli-"));
  try {
    await saveConfig(
      { url: "https://boro.example.test", key: "boro_saved" },
      { XDG_CONFIG_HOME: base },
    );
    expect(
      await loadConfig({ XDG_CONFIG_HOME: base, BORO_URL: "https://other.example.test" }),
    ).toBeNull();
    expect(
      await loadConfig({ XDG_CONFIG_HOME: base, BORO_URL: "https://boro.example.test/" }),
    ).toEqual({ url: "https://boro.example.test", key: "boro_saved" });
    await saveConfig(
      { url: "https://boro.example.test/", key: "boro_saved" },
      { XDG_CONFIG_HOME: base },
    );
    expect(
      await loadConfig({ XDG_CONFIG_HOME: base, BORO_URL: "https://boro.example.test" }),
    ).toEqual({ url: "https://boro.example.test", key: "boro_saved" });
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});
