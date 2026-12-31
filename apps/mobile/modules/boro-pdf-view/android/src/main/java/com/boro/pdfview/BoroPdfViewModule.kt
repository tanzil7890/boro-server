package com.boro.pdfview

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** A PDF drawn with the system PdfRenderer; Android's WebView cannot show one. */
class BoroPdfViewModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("BoroPdfView")

    View(BoroPdfView::class) {
      Events("onLoadError")
      Prop("uri") { view: BoroPdfView, uri: String -> view.load(uri) }
      OnViewDestroys { view: BoroPdfView -> view.release() }
    }
  }
}
