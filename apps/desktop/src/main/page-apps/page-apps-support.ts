import { app } from "electron";

/** The preload offers `pageApps` only to app windows started with this argument. */
export const PAGE_APPS_ARGUMENT = "--boro-page-apps";

/** Installed page apps start from Boro's own installed files, so only a packaged Boro makes them. */
export function pageAppsSupported() {
  return app.isPackaged;
}
