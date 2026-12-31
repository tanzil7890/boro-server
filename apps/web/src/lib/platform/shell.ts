import { API_KEY_NAME_LIMIT } from "@boro/contracts";

/**
 * Boro for Mac shows these pages in a window of its own and tells the page so. A page there can
 * hand the app something the person asked it to pass on; in a browser none of this exists.
 */
type ShellWindow = Window & {
  boroShell?: { device?: unknown; linked?: unknown; autoLink?: unknown };
  webkit?: { messageHandlers?: { boroShell?: { postMessage(message: unknown): void } } };
};

export type MacShell = {
  /** The Mac's name, for naming what belongs to it. */
  device: string;
  /** Whether the app already holds a key for this server. */
  linked: boolean;
  /** False once the person disconnected the notch themselves: it is not linked again unasked. */
  autoLink: boolean;
  /** Gives the app the key its notch uses. The app keeps it in the Mac's Keychain. */
  link(key: string): void;
};

export function macShell(): MacShell | undefined {
  if (typeof window === "undefined") return undefined;
  const host = window as ShellWindow;
  const port = host.webkit?.messageHandlers?.boroShell;
  const told = host.boroShell;
  if (!told || !port) return undefined;
  return {
    device: typeof told.device === "string" ? told.device.trim() : "",
    linked: told.linked === true || linkedSince.has(told),
    autoLink: told.autoLink !== false,
    link: (key) => {
      linkedSince.add(told);
      port.postMessage({ type: "api-key", key });
      for (const heard of linkListeners) heard();
    },
  };
}

/**
 * The app's own word about the link is from when the page loaded. A page that links the notch
 * later notes it here, against what the app told this page.
 */
const linkedSince = new WeakSet<object>();
const linkListeners = new Set<() => void>();

/** Tells a screen when the notch gets linked from this page. */
export function onShellLinked(heard: () => void): () => void {
  linkListeners.add(heard);
  return () => void linkListeners.delete(heard);
}

/** The name of the key one Mac's notch uses, so linking that Mac again replaces its own key. */
export function notchKeyName(device: string): string {
  return (device ? `Boro notch on ${device}` : "Boro notch").slice(0, API_KEY_NAME_LIMIT);
}
