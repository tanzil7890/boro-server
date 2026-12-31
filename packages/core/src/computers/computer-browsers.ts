import type { ComputerBrowser } from "@boro/contracts";

export const linuxComputerBrowsers = [
  { id: "camouwolf", name: "Camouwolf", experimental: true },
] as const satisfies readonly { id: ComputerBrowser; name: string; experimental?: boolean }[];
