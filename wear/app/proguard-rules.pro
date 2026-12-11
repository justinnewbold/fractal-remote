# The picture the phone sends is read by kotlinx.serialization, whose
# generated readers R8 must not take away or rename: the field names ARE the
# phone's words (shared/watch-link.mjs), and a picture read with one missing
# is a picture not drawn. The library ships rules of its own; these keep the
# model's readers whatever those rules do in a later version.
-keepattributes *Annotation*, InnerClasses, Signature
-keep,includedescriptorclasses class cloud.newbold.fractalremote.wear.model.**$$serializer { *; }
-keepclassmembers class cloud.newbold.fractalremote.wear.model.** {
    *** Companion;
    kotlinx.serialization.KSerializer serializer(...);
}
