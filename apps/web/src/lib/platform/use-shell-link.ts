import { useEffect, useSyncExternalStore } from "react";
import { createSpaceRpc } from "../query/rpc";
import { macShell, notchKeyName, onShellLinked } from "./shell";

/** The attempt under way, so a press of Connect at the same moment waits instead of making a second key. */
let attempt: Promise<void> = Promise.resolve();

export function shellLinkAttempt(): Promise<void> {
  return attempt;
}

/** Whether Boro for Mac holds the notch's key, kept current when this page links it. */
export function useShellLinked(): boolean {
  return useSyncExternalStore(
    onShellLinked,
    () => macShell()?.linked ?? false,
    () => false,
  );
}

/**
 * In Boro for Mac: connects the notch by itself while the person's sign-in is fresh, so nobody is
 * asked to press Connect and type their password again right after signing in. The server only
 * makes the key for a session that has just proven its password; any other time this does
 * nothing, and the API keys page has the button.
 */
export function useShellAutoLink(userId: string | null | undefined) {
  useEffect(() => {
    const shell = macShell();
    if (!userId || !shell || shell.linked || !shell.autoLink) return;
    let left = false;
    // One at a time: the server makes one key per person at a time, and a screen that mounts
    // twice (as React does while developing) must not have its two tries trip over each other.
    attempt = attempt.then(async () => {
      if (left || macShell()?.linked) return;
      try {
        const rpc = createSpaceRpc(null);
        const name = notchKeyName(shell.device);
        const earlier = (await rpc.apiKeys.list()).filter((key) => key.name === name);
        if (left) return;
        const created = await rpc.apiKeys.create({ name });
        // The page moved on while the key was being made: a key nobody holds is deleted again.
        if (left || macShell()?.linked) return void (await rpc.apiKeys.revoke({ id: created.id }));
        shell.link(created.key);
        await Promise.allSettled(earlier.map((key) => rpc.apiKeys.revoke({ id: key.id })));
      } catch {
        // Not fresh, or keys are not on this plan. Connecting stays one button away.
      }
    });
    return () => {
      left = true;
    };
  }, [userId]);
}
