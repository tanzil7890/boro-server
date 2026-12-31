// @vitest-environment jsdom
import { deferred } from "@boro/core/test-async";
import { act } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { BoroDesktop } from "../../lib/platform/desktop";
import { createQueryRoot } from "../../lib/query/query-root.test-support";

// The app ships one icon, which hides the picker, so these tests give it a second one.
const icons = vi.hoisted(() => ["default", "second"]);
vi.mock("@boro/contracts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@boro/contracts")>()),
  APP_ICONS: icons,
  isAppIcon: (value: unknown) => icons.includes(value as string),
}));
const toastError = vi.hoisted(() => vi.fn());
vi.mock("@boro/ui-web", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@boro/ui-web")>()),
  toast: { error: toastError },
}));
vi.mock("@boro/i18n/app-icon", () => ({ appIconLabel: (icon: string) => icon }));
vi.mock("../../lib/query/rpc", () => ({
  rpc: {},
  rpcForSpace: () => ({}),
  createSpaceRpc: () => ({}),
  selectedSpaceId: () => null,
}));

import { AppIconPicker } from "./AppIconPicker";

let root: ReturnType<typeof createQueryRoot>;
let container: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  document.body.append(container);
  root = createQueryRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  delete window.boroDesktop;
  vi.unstubAllGlobals();
});

function pressed() {
  return container.querySelector("[aria-pressed=true]")?.getAttribute("aria-label");
}

it("goes back to the current icon when the desktop app refuses the change", async () => {
  const set = vi.fn(async () => false);
  window.boroDesktop = {
    appIcon: { get: async () => "default", set },
  } as unknown as BoroDesktop;
  await act(async () => root.render(<AppIconPicker />));
  await vi.waitFor(() => expect(pressed()).toBe("default"));

  await act(async () => container.querySelector<HTMLButtonElement>("[aria-label=second]")?.click());

  expect(set).toHaveBeenCalledWith("second");
  await vi.waitFor(() => expect(toastError).toHaveBeenCalledWith("Couldn't change the app icon"));
  expect(pressed()).toBe("default");
});

it("keeps the saved icon when an older refresh finishes late", async () => {
  const refresh = deferred<"default">();
  const key = ["desktop", "appIcon"];
  root.queryClient.setQueryData(key, "default");
  window.boroDesktop = {
    appIcon: { get: () => refresh.promise, set: async () => true },
  } as unknown as BoroDesktop;
  await act(async () => root.render(<AppIconPicker />));
  await act(async () => container.querySelector<HTMLButtonElement>("[aria-label=second]")?.click());
  await vi.waitFor(() => expect(root.queryClient.getQueryData(key)).toBe("second"));

  await act(async () => refresh.resolve("default"));
  expect(root.queryClient.getQueryData(key)).toBe("second");
  expect(pressed()).toBe("second");
});

it("updates a reopened picker when the previous save succeeds", async () => {
  const result = deferred<boolean>();
  root.queryClient.setDefaultOptions({ queries: { staleTime: 30_000, refetchOnMount: "always" } });
  window.boroDesktop = {
    appIcon: { get: async () => "default", set: () => result.promise },
  } as unknown as BoroDesktop;
  await act(async () => root.render(<AppIconPicker />));
  await vi.waitFor(() => expect(pressed()).toBe("default"));
  await act(async () => container.querySelector<HTMLButtonElement>("[aria-label=second]")?.click());
  expect(pressed()).toBe("second");

  await act(async () => root.render(null));
  await act(async () => root.render(<AppIconPicker />));
  expect(pressed()).toBe("default");
  await act(async () => result.resolve(true));
  await vi.waitFor(() => expect(pressed()).toBe("second"));
});
