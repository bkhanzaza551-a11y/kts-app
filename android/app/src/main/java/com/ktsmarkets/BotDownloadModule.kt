package com.ktsmarkets

import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Environment
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File

class BotDownloadModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName() = "BotDownload"

  @ReactMethod
  fun enqueue(url: String, fileName: String, promise: Promise) {
    try {
      val uri = Uri.parse(url)
      if (uri.scheme != "https" || uri.host.isNullOrBlank()) {
        promise.reject("INVALID_URL", "A secure download link is required.")
        return
      }

      val safeName = fileName.substringAfterLast('/').substringAfterLast('\\')
        .replace(Regex("[\\p{Cntrl}<>:\"|?*]"), "_")
        .take(120)
        .ifBlank { "KTS_Bot.ex5" }
      val request = DownloadManager.Request(uri)
        .setTitle(safeName)
        .setDescription("KTS Markets bot file")
        .setMimeType("application/octet-stream")
        .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)

      // The app requests storage permission on Android 9 and below before calling this.
      val downloads = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
      val stem = safeName.substringBeforeLast('.', safeName)
      val suffix = if (safeName.contains('.')) "." + safeName.substringAfterLast('.') else ""
      var uniqueName = safeName
      var index = 1
      while (File(downloads, uniqueName).exists()) {
        uniqueName = "$stem ($index)$suffix"
        index++
      }
      request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, uniqueName)

      val manager = reactContext.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
      val downloadId = manager.enqueue(request)
      promise.resolve(Arguments.createMap().apply {
        putDouble("downloadId", downloadId.toDouble())
        putString("fileName", uniqueName)
      })
    } catch (error: Exception) {
      promise.reject("DOWNLOAD_START_FAILED", "Unable to start the bot file download.", error)
    }
  }

  @ReactMethod
  fun share(downloadId: Double, promise: Promise) {
    try {
      val manager = reactContext.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
      val id = downloadId.toLong()
      manager.query(DownloadManager.Query().setFilterById(id)).use { cursor ->
        if (!cursor.moveToFirst()) {
          promise.reject("DOWNLOAD_NOT_FOUND", "Download record was not found. Download the bot file again.")
          return
        }

        val status = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))
        if (status != DownloadManager.STATUS_SUCCESSFUL) {
          promise.reject("DOWNLOAD_NOT_READY", "The bot file is still downloading. Try sharing again after it completes.")
          return
        }
      }

      val fileUri = manager.getUriForDownloadedFile(id)
      if (fileUri == null) {
        promise.reject("DOWNLOAD_FILE_MISSING", "The downloaded bot file could not be opened.")
        return
      }

      val shareIntent = Intent(Intent.ACTION_SEND).apply {
        type = "application/octet-stream"
        putExtra(Intent.EXTRA_STREAM, fileUri)
        putExtra(Intent.EXTRA_SUBJECT, "KTS Trading Bot File")
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      val chooser = Intent.createChooser(shareIntent, "Share KTS Bot File").apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      reactContext.startActivity(chooser)
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("FILE_SHARE_FAILED", "Unable to share the downloaded bot file.", error)
    }
  }
}
