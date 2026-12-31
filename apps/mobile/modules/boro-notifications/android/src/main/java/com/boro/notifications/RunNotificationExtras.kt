package com.boro.notifications

import android.os.Bundle

/** What the app reads when a status notification is tapped or muted. */
internal fun notificationExtras(run: RunRecord) = Bundle().apply {
  if (run.status == "completed") putString(BoroNotificationService.EXTRA_RUN_ID, run.runId)
  putString("boro.spaceId", run.spaceId)
  putString("boro.botId", run.botId)
  putString("boro.threadId", run.threadId)
  // Muting keeps what asks the owner to act; the app reads this to tell them apart.
  putString(
    "kind",
    when (run.status) {
      "failed" -> "failure"
      "waiting_input" -> "help"
      "waiting_takeover" -> "takeover"
      else -> "completion"
    },
  )
  run.groupId?.takeIf(String::isNotBlank)?.let { putString("boro.groupId", it) }
}
