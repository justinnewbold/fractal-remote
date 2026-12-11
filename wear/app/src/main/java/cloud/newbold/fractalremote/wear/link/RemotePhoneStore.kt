package cloud.newbold.fractalremote.wear.link

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.content.ContextCompat
import androidx.wear.phone.interactions.PhoneTypeHelper
import androidx.wear.remote.interactions.RemoteActivityHelper

/*
 * THE WATCH'S OWN ANSWERS ABOUT ITS PHONE, from androidx's two helpers:
 * PhoneTypeHelper says whether the watch is paired with an iPhone, and
 * RemoteActivityHelper asks the phone to open a page, here Fractal Remote's
 * page in Play, for a phone that does not have the app (or has one too old
 * to talk to this watch). Done through the helper rather than by hand: on
 * newer watches it goes by a system service of its own, and the helper knows
 * which way this watch takes.
 */
class RemotePhoneStore(context: Context) : PhoneStore {
    private val context = context.applicationContext
    private val remote by lazy { RemoteActivityHelper(this.context, ContextCompat.getMainExecutor(this.context)) }

    override fun paired(): PairedPhone = when (PhoneTypeHelper.getPhoneDeviceType(context)) {
        PhoneTypeHelper.DEVICE_TYPE_IOS -> PairedPhone.IPHONE
        PhoneTypeHelper.DEVICE_TYPE_ANDROID -> PairedPhone.ANDROID
        else -> PairedPhone.UNKNOWN
    }

    override fun openListing(done: (Boolean) -> Unit) {
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=${context.packageName}"))
            .addCategory(Intent.CATEGORY_BROWSABLE)
        try {
            val asked = remote.startRemoteActivity(intent)
            asked.addListener({
                val ok = try {
                    asked.get()
                    true
                } catch (_: Exception) {
                    false
                }
                done(ok)
            }, ContextCompat.getMainExecutor(context))
        } catch (_: RuntimeException) {
            done(false)
        }
    }
}
