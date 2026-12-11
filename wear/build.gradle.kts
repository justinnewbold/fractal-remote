/*
 * Every plugin's version is in gradle/libs.versions.toml, which says why each
 * is the one it is. Nothing is applied here: the one module, app/, applies
 * what it uses.
 */
plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.kotlin.android) apply false
    alias(libs.plugins.kotlin.compose) apply false
    alias(libs.plugins.kotlin.serialization) apply false
    alias(libs.plugins.roborazzi) apply false
}
