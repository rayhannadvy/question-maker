# Keep speech_to_text and Android speech recognition components
-keep class com.csdcorp.speech_to_text.** { *; }
-keep class android.speech.** { *; }
-keepattributes *Annotation*,Signature
-dontwarn com.google.errorprone.annotations.**
-dontwarn javax.annotation.**
