import type { RunActivityRow } from "@boro/contracts";
import type { ActivityListFilters } from "@boro/core/activity-filters";
import {
  filterActivityRuns as filterRuns,
  runMatchesActivityFilters as matchesFilters,
} from "@boro/core/activity-filters";
import { activityPreview } from "@boro/i18n/activity";

export type { ActivityListFilters, ActivityStatusFilter } from "@boro/core/activity-filters";
export {
  activityFiltersActive,
  clearActivityFilterField,
  emptyActivityFilters,
} from "@boro/core/activity-filters";

export function runMatchesActivityFilters(run: RunActivityRow, filters: ActivityListFilters) {
  return matchesFilters(run, filters, activityPreview);
}

export function filterActivityRuns(runs: RunActivityRow[], filters: ActivityListFilters) {
  return filterRuns(runs, filters, activityPreview);
}
