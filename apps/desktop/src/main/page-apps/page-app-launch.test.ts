import { describe, expect, it } from "vitest";
import { launchedPageAppId, launcherExecutable, pageAppArgument } from "./page-app-launch.js";

describe("launchedPageAppId", () => {
  it("reads the app a launcher started on Windows and Linux", () => {
    const argv = ["C:\\Boro\\Boro.exe", pageAppArgument("app_1-B")];
    expect(launchedPageAppId(argv, "win32")).toBe("app_1-B");
    expect(launchedPageAppId(argv, "linux")).toBe("app_1-B");
  });

  it("starts Boro itself on macOS and for an id that is not plain", () => {
    expect(launchedPageAppId(["Boro", "--page-app=app1"], "darwin")).toBeNull();
    expect(launchedPageAppId(["boro", "--page-app=../app1"], "linux")).toBeNull();
    expect(launchedPageAppId(["boro", "--page-app="], "linux")).toBeNull();
    expect(launchedPageAppId(["boro"], "win32")).toBeNull();
  });
});

describe("launcherExecutable", () => {
  it("runs the AppImage when there is one, otherwise Boro's own executable", () => {
    expect(launcherExecutable({ APPIMAGE: "/home/a/Boro.AppImage" }, "/tmp/.mount/boro")).toBe(
      "/home/a/Boro.AppImage",
    );
    expect(launcherExecutable({}, "/opt/boro/boro")).toBe("/opt/boro/boro");
  });
});
