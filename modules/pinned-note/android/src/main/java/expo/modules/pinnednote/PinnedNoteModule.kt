package expo.modules.pinnednote

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class PinnedNoteModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PinnedNote")

    Function("show") { title: String, body: String, nextTitle: String, nextBody: String ->
      appContext.reactContext?.let { PinnedNote.save(it, title, body, nextTitle, nextBody) }
      Unit
    }
  }
}
