import { speechRatePreference } from "@boro/core";
import { createStoredPreference } from "../preferences/stored-preference";

export const speechRate = createStoredPreference(speechRatePreference);
