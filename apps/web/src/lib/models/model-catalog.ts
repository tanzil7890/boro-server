import type { ModelCatalogEntry, ModelCredential } from "@boro/contracts";
import type { ConnectedModelChoice } from "@boro/core";
import { connectedModelChoices } from "@boro/core";
import { localizeModelEntry } from "@boro/i18n/model-provider";

export { modelOptionKey, parseModelOptionKey } from "@boro/core";

/** The models the connected credentials can run, as one list for a picker. */
export function connectedModelOptions(
  credentials: ModelCredential[],
  catalog: ModelCatalogEntry[],
): ConnectedModelChoice[] {
  return connectedModelChoices(credentials, catalog.map(localizeModelEntry), {
    connectedOnly: true,
  });
}
