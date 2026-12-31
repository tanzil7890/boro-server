import { MAX_MODEL_CONNECTION_LABEL } from "@boro/contracts";
import { sliceWellFormed } from "@boro/core";

export function renameLabel(value: string | undefined) {
  return value ? sliceWellFormed(value.trim(), MAX_MODEL_CONNECTION_LABEL) : undefined;
}
