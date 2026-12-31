package expo.modules.pinnednote

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

object PinnedNote {
  private const val CHANNEL = "pinned"
  private const val ID = 4201

  // Remember the text, so it can be posted again while the app is closed
  fun save(context: Context, title: String, body: String, nextTitle: String, nextBody: String) {
    context.getSharedPreferences(CHANNEL, Context.MODE_PRIVATE)
      .edit().putString("title", title).putString("body", body)
      .putString("nextTitle", nextTitle).putString("nextBody", nextBody)
      .putString("day", day(0)).putString("nextDay", day(1)).apply()
    post(context)
  }

  private fun day(offset: Int): String {
    val date = Calendar.getInstance().apply { add(Calendar.DATE, offset) }
    return SimpleDateFormat("yyyy-MM-dd", Locale.US).format(date.time)
  }

  // An inexact alarm, so it needs no extra permission
  private fun wakeAtMidnight(context: Context) {
    val time = Calendar.getInstance().apply {
      add(Calendar.DATE, 1)
      set(Calendar.HOUR_OF_DAY, 0)
      set(Calendar.MINUTE, 1)
    }
    val alarm = PendingIntent.getBroadcast(
      context, 2, Intent(context, PinnedNoteReceiver::class.java),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
    )
    context.getSystemService(AlarmManager::class.java)
      .setAndAllowWhileIdle(AlarmManager.RTC, time.timeInMillis, alarm)
  }

  fun post(context: Context) {
    if (Build.VERSION.SDK_INT < 26) return
    val prefs = context.getSharedPreferences(CHANNEL, Context.MODE_PRIVATE)
    if (!prefs.contains("title")) return

    // Pick the note that matches today's date
    val (title, body) = when (day(0)) {
      prefs.getString("day", null) -> prefs.getString("title", "") to prefs.getString("body", "")
      prefs.getString("nextDay", null) -> prefs.getString("nextTitle", "") to prefs.getString("nextBody", "")
      else -> "Washi Week" to "Open the app to see today’s study blocks."
    }
    wakeAtMidnight(context)

    val manager = context.getSystemService(NotificationManager::class.java)
    manager.createNotificationChannel(
      NotificationChannel(CHANNEL, "Pinned list", NotificationManager.IMPORTANCE_LOW)
    )

    // Runs when you swipe the notification away
    val restore = PendingIntent.getBroadcast(
      context, 1, Intent(context, PinnedNoteReceiver::class.java),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
    )

    val builder = Notification.Builder(context, CHANNEL)
      .setSmallIcon(R.drawable.ic_pinned_heart)
      .setContentTitle(title)
      .setContentText(body)
      .setStyle(Notification.BigTextStyle().bigText(body))
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setDeleteIntent(restore)

    // Tapping opens the app
    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
      builder.setContentIntent(PendingIntent.getActivity(context, 0, it, PendingIntent.FLAG_IMMUTABLE))
    }

    manager.notify(ID, builder.build())
  }
}

// Called after a swipe, a phone restart, or an app update
class PinnedNoteReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    PinnedNote.post(context)
  }
}
