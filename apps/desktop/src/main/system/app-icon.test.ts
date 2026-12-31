import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { APP_ICONS } from "@boro/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { appIconFile, createAppIconSetHandler, currentAppIcon, loadAppIcon } from "./app-icon.js";

// The app ships one icon, so these tests accept two stand-ins to exercise saving and rollback.
vi.mock("@boro/contracts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@boro/contracts")>()),
  isAppIcon: (value: unknown) => ["default", "second", "third"].includes(value as string),
}));

let userData: string;

beforeEach(async () => {
  userData = await mkdtemp(path.join(tmpdir(), "boro-app-icon-"));
});

afterEach(async () => {
  await rm(userData, { recursive: true, force: true });
});

describe("app icon", () => {
  it("commits one window's icon before applying the next window's choice", async () => {
    await loadAppIcon(userData);
    const previous: string[] = [];
    const set = createAppIconSetHandler(userData, () => previous.push(currentAppIcon()), vi.fn());

    await Promise.all([set(null, "second"), set(null, "third")]);

    expect(previous).toEqual(["default", "second"]);
    expect(currentAppIcon()).toBe("third");
    expect(await loadAppIcon(userData)).toBe("third");
  });

  it("keeps the picked icon across launches", async () => {
    const apply = vi.fn();
    await expect(createAppIconSetHandler(userData, apply, vi.fn())(null, "second")).resolves.toBe(
      true,
    );
    expect(apply).toHaveBeenCalledWith("second");
    await expect(loadAppIcon(userData)).resolves.toBe("second");
    expect(currentAppIcon()).toBe("second");
  });

  it("refuses an icon the app does not ship", async () => {
    const apply = vi.fn();
    await expect(createAppIconSetHandler(userData, apply, vi.fn())(null, "../icon")).resolves.toBe(
      false,
    );
    expect(apply).not.toHaveBeenCalled();
    await expect(loadAppIcon(userData)).resolves.toBe("default");
  });

  it("keeps the last saved icon when the new one cannot be shown", async () => {
    await createAppIconSetHandler(userData, vi.fn(), vi.fn())(null, "second");
    const report = vi.fn();
    const apply = vi.fn(() => {
      throw new Error("bad icon file");
    });
    await expect(createAppIconSetHandler(userData, apply, report)(null, "third")).resolves.toBe(
      false,
    );
    expect(report).toHaveBeenCalled();
    await expect(loadAppIcon(userData)).resolves.toBe("second");
  });

  it("bundles every icon for each platform", () => {
    const dir = path.join(import.meta.dirname, "../../../assets/app-icons");
    for (const icon of APP_ICONS) {
      for (const platform of ["darwin", "win32"] as const) {
        expect(existsSync(appIconFile(dir, icon, platform)), `${icon} on ${platform}`).toBe(true);
      }
    }
  });
});
