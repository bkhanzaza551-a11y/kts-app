package com.ktsmarkets

import com.android.installreferrer.api.InstallReferrerClient
import com.android.installreferrer.api.InstallReferrerStateListener
import com.android.installreferrer.api.ReferrerDetails
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.util.concurrent.atomic.AtomicBoolean

class InstallReferrerModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  override fun getName(): String = "InstallReferrer"

  @ReactMethod
  fun getInstallReferrer(promise: Promise) {
    val client = InstallReferrerClient.newBuilder(context).build()
    val completed = AtomicBoolean(false)
    val listener = object : InstallReferrerStateListener {
      override fun onInstallReferrerSetupFinished(responseCode: Int) {
        try {
          if (responseCode == InstallReferrerClient.InstallReferrerResponse.OK) {
            val details: ReferrerDetails = client.installReferrer
            if (completed.compareAndSet(false, true)) promise.resolve(details.installReferrer)
          } else {
            if (completed.compareAndSet(false, true)) promise.resolve(null)
          }
        } catch (error: Throwable) {
          if (completed.compareAndSet(false, true)) promise.reject("INSTALL_REFERRER_ERROR", error)
        } finally {
          client.endConnection()
        }
      }

      override fun onInstallReferrerServiceDisconnected() {
        // Never leave the JavaScript request pending indefinitely. A future
        // app launch will retry because no referral code was persisted.
        if (completed.compareAndSet(false, true)) promise.resolve(null)
        client.endConnection()
      }
    }

    try {
      client.startConnection(listener)
    } catch (error: Throwable) {
      if (completed.compareAndSet(false, true)) promise.reject("INSTALL_REFERRER_ERROR", error)
      client.endConnection()
    }
  }
}
