package com.ktsmarkets

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat

class ReviewReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    val notificationManager =
      context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(
        CHANNEL_ID,
        "App rating reminders",
        NotificationManager.IMPORTANCE_DEFAULT
      ).apply {
        description = "Occasional reminders to rate KTS Markets"
      }
      notificationManager.createNotificationChannel(channel)
    }

    val playStoreIntent = Intent(
      Intent.ACTION_VIEW,
      Uri.parse("market://details?id=com.ktsmarkets")
    ).apply {
      setPackage("com.android.vending")
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }
    val contentIntent = PendingIntent.getActivity(
      context,
      NOTIFICATION_ID,
      playStoreIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val notification = NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(R.mipmap.ic_launcher)
      .setContentTitle("Enjoying KTS Markets?")
      .setContentText("Share your experience with a quick rating on Google Play.")
      .setStyle(
        NotificationCompat.BigTextStyle().bigText(
          "Your honest rating helps us improve KTS Markets for every trader. Tap to rate on Google Play."
        )
      )
      .setContentIntent(contentIntent)
      .setAutoCancel(true)
      .setOnlyAlertOnce(true)
      .setPriority(NotificationCompat.PRIORITY_DEFAULT)
      .build()

    notificationManager.notify(NOTIFICATION_ID, notification)
  }

  companion object {
    const val CHANNEL_ID = "kts_review_reminders"
    const val NOTIFICATION_ID = 4105
  }
}
