package com.ktsmarkets

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.install.model.UpdateAvailability

class AppUpdatesModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  override fun getName() = "AppUpdates"

  @ReactMethod
  fun checkForUpdate(promise: Promise) {
    if (BuildConfig.DEBUG) {
      promise.resolve(Arguments.createMap().apply { putBoolean("available", false) })
      return
    }
    try {
      AppUpdateManagerFactory.create(reactApplicationContext).appUpdateInfo
        .addOnSuccessListener { info ->
          promise.resolve(Arguments.createMap().apply {
            putBoolean("available", info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE &&
              info.availableVersionCode() > BuildConfig.VERSION_CODE)
            putInt("versionCode", info.availableVersionCode())
            putInt("installedVersionCode", BuildConfig.VERSION_CODE)
          })
        }
        .addOnFailureListener {
          promise.reject("UPDATE_CHECK_UNAVAILABLE", "Unable to check for an app update right now.")
        }
    } catch (error: Exception) {
      promise.reject("UPDATE_CHECK_UNAVAILABLE", "Unable to check for an app update right now.", error)
    }
  }
}
