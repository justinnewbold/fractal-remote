/*
 * THE WEAR OS WATCH APP, A GRADLE PROJECT OF ITS OWN.
 *
 * It lives at the top of the repository and not under mobile/, on purpose:
 * Expo's fingerprint hashes mobile/ (its config, its packages, its native
 * modules), and a change it sees is an Expo build for the phone. Out here,
 * nothing about the watch can move the phone's fingerprint, and the watch is
 * built and released on GitHub for free (.github/workflows/wear.yml), never
 * by Expo. It is also why this project is free to pick its own Kotlin and
 * Android tools: one Gradle build would have to share the phone's.
 */
pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "fractal-wear"
include(":app")
