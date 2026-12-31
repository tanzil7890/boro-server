// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ComponentProps, ReactNode } from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";

const rpcMock = vi.hoisted(() => ({
  apiKeys: { list: vi.fn(), create: vi.fn(), revoke: vi.fn() },
}));
vi.mock("../../lib/query/rpc", () => ({
  rpc: rpcMock,
  rpcForSpace: () => rpcMock,
  createSpaceRpc: () => rpcMock,
  selectedSpaceId: () => null,
}));
vi.mock("@boro/ui-web", () => ({
  Button: ({
    variant: _variant,
    size: _size,
    ...props
  }: ComponentProps<"button"> & { variant?: string; size?: string }) => <button {...props} />,
  Input: (props: ComponentProps<"input">) => <input {...props} />,
  Field: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  FieldGroup: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  FormActions: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  FieldLabel: ({ htmlFor, children }: { htmlFor: string; children: ReactNode }) => (
    <label htmlFor={htmlFor}>{children}</label>
  ),
  SectionHeading: ({ children }: { children: ReactNode }) => <h3>{children}</h3>,
  CopyTextFallback: () => null,
  toast: { error: vi.fn() },
  useCopyText: () => [false, () => Promise.resolve(true), false, () => undefined, ""],
}));
vi.mock("../account/ConfirmIdentityDialog", () => ({
  useIdentityConfirmation: () => ({
    withIdentityConfirmation: <T,>(action: () => Promise<T>) => action(),
    identityDialog: null,
  }),
}));
vi.mock("../ConfirmDialog", () => ({
  ConfirmDialog: ({ onConfirm }: { onConfirm: () => void }) => (
    <button type="button" data-testid="confirm-delete" onClick={onConfirm} />
  ),
}));

import { QueryUserProvider } from "../../lib/query/query";
import { ApiKeysSettings } from "./ApiKeysSettings";

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const saved = {
  id: "key-1",
  name: "laptop",
  start: "boro_ab",
  createdAt: "2026-11-25T00:00:00.000Z",
  lastUsedAt: null,
};

function typeInto(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  setter.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

it("shows a new key once, then lists and deletes it", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  rpcMock.apiKeys.list.mockResolvedValueOnce([]).mockResolvedValue([saved]);
  rpcMock.apiKeys.create.mockResolvedValue({ ...saved, key: "boro_abcdef" });
  rpcMock.apiKeys.revoke.mockResolvedValue({ ok: true });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <QueryUserProvider value="user-1">
          <ApiKeysSettings />
        </QueryUserProvider>
      </QueryClientProvider>,
    );
  });
  const button = (label: string) =>
    [...container.querySelectorAll("button")].find((node) => node.textContent === label)!;

  await act(async () => button("Create key").click());
  await act(async () => typeInto(container.querySelector("input")!, " laptop "));
  await act(async () => container.querySelector("form")!.requestSubmit());
  await vi.waitFor(() =>
    expect(container.querySelector("[data-testid='api-key-created']")?.textContent).toContain(
      "boro_abcdef",
    ),
  );
  expect(rpcMock.apiKeys.create).toHaveBeenCalledWith({ name: "laptop" });
  await vi.waitFor(() => expect(container.textContent).toContain("boro_ab…"));

  await act(async () =>
    (container.querySelector("[aria-label='Delete laptop']") as HTMLButtonElement).click(),
  );
  await act(async () =>
    (container.querySelector("[data-testid='confirm-delete']") as HTMLButtonElement).click(),
  );
  await vi.waitFor(() => expect(rpcMock.apiKeys.revoke).toHaveBeenCalledWith({ id: "key-1" }));
  await act(async () => root.unmount());
  container.remove();
});

it("hands Boro for Mac a key of its own, without showing it", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const handed: unknown[] = [];
  vi.stubGlobal("boroShell", { device: "Test Mac", linked: false });
  vi.stubGlobal("webkit", {
    messageHandlers: { boroShell: { postMessage: (message: unknown) => handed.push(message) } },
  });
  const earlier = { ...saved, id: "key-old", name: "Boro notch on Test Mac" };
  rpcMock.apiKeys.list.mockResolvedValue([earlier, saved]);
  rpcMock.apiKeys.create.mockResolvedValue({ ...earlier, id: "key-new", key: "boro_notchsecret" });
  rpcMock.apiKeys.revoke.mockResolvedValue({ ok: true });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <QueryUserProvider value="user-1">
          <ApiKeysSettings />
        </QueryUserProvider>
      </QueryClientProvider>,
    );
  });
  await vi.waitFor(() => expect(container.textContent).toContain("laptop"));
  const connect = container.querySelector("[data-testid='notch-link']") as HTMLButtonElement;
  expect(connect.textContent).toBe("Connect");

  await act(async () => connect.click());
  await vi.waitFor(() => expect(handed).toEqual([{ type: "api-key", key: "boro_notchsecret" }]));
  expect(rpcMock.apiKeys.create).toHaveBeenCalledWith({ name: "Boro notch on Test Mac" });
  // This Mac's earlier key goes; a key somebody made by hand stays.
  await vi.waitFor(() => expect(rpcMock.apiKeys.revoke).toHaveBeenCalledWith({ id: "key-old" }));
  expect(rpcMock.apiKeys.revoke).toHaveBeenCalledTimes(1);
  await vi.waitFor(() => expect(connect.textContent).toBe("Connect again"));
  expect(container.textContent).not.toContain("boro_notchsecret");
  await act(async () => root.unmount());
  container.remove();
});

it("connects without a press when Boro for Mac opened the page asking for it", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const handed: unknown[] = [];
  vi.stubGlobal("boroShell", { device: "Test Mac", linked: false });
  vi.stubGlobal("webkit", {
    messageHandlers: { boroShell: { postMessage: (message: unknown) => handed.push(message) } },
  });
  window.history.replaceState({}, "", "/account/api-keys?connect=notch");
  rpcMock.apiKeys.list.mockResolvedValue([saved]);
  rpcMock.apiKeys.create.mockResolvedValue({ ...saved, id: "key-new", key: "boro_asked" });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <QueryUserProvider value="user-1">
          <ApiKeysSettings />
        </QueryUserProvider>
      </QueryClientProvider>,
    );
  });
  await vi.waitFor(() => expect(handed).toEqual([{ type: "api-key", key: "boro_asked" }]));
  expect(rpcMock.apiKeys.create).toHaveBeenCalledTimes(1);
  expect(rpcMock.apiKeys.create).toHaveBeenCalledWith({ name: "Boro notch on Test Mac" });
  await vi.waitFor(() =>
    expect(container.querySelector("[data-testid='notch-link']")?.textContent).toBe(
      "Connect again",
    ),
  );
  window.history.replaceState({}, "", "/");
  await act(async () => root.unmount());
  container.remove();
});

it("offers no hand-over in a browser", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  rpcMock.apiKeys.list.mockResolvedValue([]);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <QueryUserProvider value="user-1">
          <ApiKeysSettings />
        </QueryUserProvider>
      </QueryClientProvider>,
    );
  });
  expect(container.querySelector("[data-testid='notch-link']")).toBeNull();
  await act(async () => root.unmount());
  container.remove();
});
