package com.ktsmarkets

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class ReviewReminderModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName() = "ReviewReminder"

  @ReactMethod
  fun schedule(delayMs: Double, promise: Promise) {
    try {
      val alarmManager = reactContext.getSystemService(Context.ALARM_SERVICE) as AlarmManager
      val pendingIntent = reminderPendingIntent()
      val safeDelay = delayMs.toLong().coerceAtLeast(60_000L)
      val triggerAt = System.currentTimeMillis() + safeDelay

      alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pendingIntent)
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("REVIEW_REMINDER_SCHEDULE_FAILED", "Unable to schedule rating reminder.", error)
    }
  }

  @ReactMethod
  fun cancel(promise: Promise) {
    try {
      val alarmManager = reactContext.getSystemService(Context.ALARM_SERVICE) as AlarmManager
      alarmManager.cancel(reminderPendingIntent())
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("REVIEW_REMINDER_CANCEL_FAILED", "Unable to cancel rating reminder.", error)
    }
  }

  private fun reminderPendingIntent(): PendingIntent {
    val intent = Intent(reactContext, ReviewReminderReceiver::class.java)
    return PendingIntent.getBroadcast(
      reactContext,
      ReviewReminderReceiver.NOTIFICATION_ID,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }
}
