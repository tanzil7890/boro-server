import type { Sources } from "../../app.contract.d.ts";
import manifest from "../../app.json";

// app.json lists no alternate icons, so the original is the only choice.
export const appIconChoices: Sources["appIconChoices"] = () => [
  { name: "", label: "Original", source: manifest.icons[0].src },
];
