/* Expo's module words, as much of them as FractalWearModule uses, so it compiles outside the app. They do nothing. */
package expo.modules.kotlin.modules

import android.content.Context

class AppContext { val reactContext: Context? = null }

class ModuleDefinitionData

class ModuleDefinitionBuilder {
  fun Name(name: String) = Unit
  fun Events(vararg names: String) = Unit
  fun OnCreate(body: () -> Unit) = Unit
  fun OnDestroy(body: () -> Unit) = Unit
  fun OnActivityEntersForeground(body: () -> Unit) = Unit
  fun OnActivityEntersBackground(body: () -> Unit) = Unit
  fun OnStartObserving(event: String, body: () -> Unit) = Unit
  fun OnStopObserving(event: String, body: () -> Unit) = Unit
  /* No reified type on this one, as Expo's own has it: that is what tells `Function("wakes") { true }` from a call that takes an argument. */
  @JvmName("FunctionWithoutArgs") inline fun Function(name: String, crossinline body: () -> Any?) = Unit
  inline fun <reified R, reified A> Function(name: String, crossinline body: (A) -> R) = Unit
  inline fun <reified R, reified A, reified B> Function(name: String, crossinline body: (A, B) -> R) = Unit
}

abstract class Module {
  val appContext = AppContext()
  abstract fun definition(): ModuleDefinitionData
  fun sendEvent(name: String, body: Map<String, Any?>) = Unit
}

fun Module.ModuleDefinition(block: ModuleDefinitionBuilder.() -> Unit): ModuleDefinitionData {
  ModuleDefinitionBuilder().block()
  return ModuleDefinitionData()
}
