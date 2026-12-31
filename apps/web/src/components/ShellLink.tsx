import { useShellAutoLink } from "../lib/platform/use-shell-link";

/** Inside Boro for Mac, links the notch for a person who has just signed in. Shows nothing. */
export function ShellLink({ userId }: { userId: string | undefined }) {
  useShellAutoLink(userId);
  return null;
}
