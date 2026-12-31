// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";

const rpcMock = vi.hoisted(() => ({
  apiKeys: { list: vi.fn(), create: vi.fn(), revoke: vi.fn() },
}));
vi.mock("../lib/query/rpc", () => ({ createSpaceRpc: () => rpcMock }));

import { shellLinkAttempt } from "../lib/platform/use-shell-link";
import { ShellLink } from "./ShellLink";

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

function insideBoro(told: Record<string, unknown> = {}) {
  const handed: unknown[] = [];
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("boroShell", { device: "Test Mac", linked: false, ...told });
  vi.stubGlobal("webkit", {
    messageHandlers: { boroShell: { postMessage: (message: unknown) => handed.push(message) } },
  });
  return handed;
}

async function opened(userId: string | undefined) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(async () => root.render(<ShellLink userId={userId} />));
  await act(async () => shellLinkAttempt());
  await act(async () => root.unmount());
}

const key = { id: "key-new", name: "Boro notch on Test Mac", start: "boro_ab", key: "boro_fresh" };

it("links the notch for a person whose sign-in is fresh, and replaces that Mac's earlier key", async () => {
  const handed = insideBoro();
  rpcMock.apiKeys.list.mockResolvedValue([
    { ...key, id: "key-old" },
    { ...key, id: "key-other", name: "laptop" },
  ]);
  rpcMock.apiKeys.create.mockResolvedValue(key);
  rpcMock.apiKeys.revoke.mockResolvedValue({ ok: true });
  await opened("user-1");
  expect(rpcMock.apiKeys.create).toHaveBeenCalledWith({ name: "Boro notch on Test Mac" });
  expect(handed).toEqual([{ type: "api-key", key: "boro_fresh" }]);
  expect(rpcMock.apiKeys.revoke.mock.calls).toEqual([[{ id: "key-old" }]]);
});

it("does nothing more when the server wants the password again", async () => {
  const handed = insideBoro();
  rpcMock.apiKeys.list.mockResolvedValue([]);
  rpcMock.apiKeys.create.mockRejectedValue(new Error("Confirm it\u0027s you"));
  await opened("user-1");
  expect(handed).toEqual([]);
  expect(rpcMock.apiKeys.revoke).not.toHaveBeenCalled();
});

it.each([
  ["nobody is signed in", {}, undefined],
  ["the notch is linked already", { linked: true }, "user-1"],
  ["the person disconnected the notch themselves", { autoLink: false }, "user-1"],
])("asks for no key when %s", async (_why, told, userId) => {
  const handed = insideBoro(told);
  await opened(userId);
  expect(rpcMock.apiKeys.list).not.toHaveBeenCalled();
  expect(rpcMock.apiKeys.create).not.toHaveBeenCalled();
  expect(handed).toEqual([]);
});

it("asks for no key in a browser", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  await opened("user-1");
  expect(rpcMock.apiKeys.create).not.toHaveBeenCalled();
});
