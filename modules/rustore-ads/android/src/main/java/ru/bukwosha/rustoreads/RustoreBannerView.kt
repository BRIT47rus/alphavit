package ru.bukwosha.rustoreads

import android.content.Context
import android.view.ViewGroup
import android.view.ViewTreeObserver
import com.yandex.mobile.ads.banner.BannerAdEventListener
import com.yandex.mobile.ads.banner.BannerAdSize
import com.yandex.mobile.ads.banner.BannerAdView
import com.yandex.mobile.ads.common.AdRequest
import com.yandex.mobile.ads.common.AdRequestError
import com.yandex.mobile.ads.common.ImpressionData
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import kotlin.math.roundToInt

/**
 * Sticky-баннер Yandex Mobile Ads (RuStore-сборка, внизу главного меню).
 *
 * Размер считается от ФАКТИЧЕСКОЙ ширины вью после layout
 * (BannerAdSize.sticky - рекомендация SDK: вся доступная ширина);
 * высоту подбирает SDK (50dp..15% экрана), поэтому контейнер в JS
 * резервирует высоту заранее - содержимое не прыгает при загрузке.
 *
 * Не загрузился - событие onBannerFailedToLoad, JS схлопывает контейнер.
 * OnViewDestroys (в модуле) зовёт destroyAd() - требование SDK по памяти.
 */
class RustoreBannerView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  /** В JS: onBannerFailedToLoad - контейнер баннера можно скрыть. */
  private val onBannerFailedToLoad by EventDispatcher()

  private val bannerView = BannerAdView(context)
  private var adUnitId: String? = null

  /** Ширина, под которую уже запросили рекламу (не перезаряжаем зря). */
  private var loadedForWidth = 0

  init {
    val params = ViewGroup.LayoutParams(
      ViewGroup.LayoutParams.MATCH_PARENT,
      ViewGroup.LayoutParams.WRAP_CONTENT,
    )
    layoutParams = params
    addView(bannerView, params)

    bannerView.setBannerAdEventListener(object : BannerAdEventListener {
      override fun onAdLoaded() {
        // Баннер показывается автоматически внутри BannerAdView.
      }

      override fun onAdFailedToLoad(adRequestError: AdRequestError) {
        onBannerFailedToLoad(mapOf("reason" to "load_failed"))
      }

      override fun onAdClicked() {}

      override fun onImpression(impressionData: ImpressionData?) {}
    })

    // Sticky-размер зависит от ширины контейнера: первый запрос - после layout.
    viewTreeObserver.addOnGlobalLayoutListener(object : ViewTreeObserver.OnGlobalLayoutListener {
      override fun onGlobalLayout() {
        if (width > 0) {
          viewTreeObserver.removeOnGlobalLayoutListener(this)
          loadAdIfReady()
        }
      }
    })
  }

  /** Проп adUnitId: (пере)загрузка, когда известны и id, и ширина. */
  fun setAdUnitId(id: String?) {
    if (adUnitId == id) return
    adUnitId = id
    loadedForWidth = 0
    loadAdIfReady()
  }

  private fun loadAdIfReady() {
    val id = adUnitId ?: return
    if (width == 0) return
    if (loadedForWidth == width) return
    loadedForWidth = width
    val adWidthDp = (width / resources.displayMetrics.density).roundToInt()
    bannerView.setAdSize(BannerAdSize.sticky(context, adWidthDp))
    bannerView.loadAd(AdRequest.Builder(id).build())
  }

  fun destroyAd() {
    bannerView.destroy()
  }
}
