import { speechRatePreference } from "@boro/core";
import { createDevicePreference } from "../preferences/device-preference";

export const {
  get: speechRate,
  load: loadSpeechRate,
  set: saveSpeechRate,
  subscribe: subscribeSpeechRate,
} = createDevicePreference(speechRatePreference);
