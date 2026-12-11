package ru.bukwosha.rustoreads

import android.util.Log
import com.yandex.mobile.ads.common.AdError
import com.yandex.mobile.ads.common.AdRequest
import com.yandex.mobile.ads.common.AdRequestError
import com.yandex.mobile.ads.common.ImpressionData
import com.yandex.mobile.ads.common.YandexAds
import com.yandex.mobile.ads.rewarded.Reward
import com.yandex.mobile.ads.rewarded.RewardedAd
import com.yandex.mobile.ads.rewarded.RewardedAdEventListener
import com.yandex.mobile.ads.rewarded.RewardedAdLoadListener
import com.yandex.mobile.ads.rewarded.RewardedAdLoader
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Yandex Mobile Ads SDK для RuStore-сборки «Буквоши» (2026-12-10).
 *
 * Rewarded-видео (блок R-M-20563136-2): JS-обёртка в utils/ads.ts сначала
 * зовёт loadRewardedAd (модуль держит один загрузчик на всё приложение -
 * рекомендация SDK), затем showRewardedAd. Результат показа:
 *   'rewarded'  - досмотрено до конца, награда выдана;
 *   'closed'    - закрыто раньше времени;
 *   'unavailable' - нечего показать/нет Activity/уже показывается.
 *
 * После завершённого показа модуль сам предзагружает следующий блок
 * (не из колбэка ошибки - рекомендация SDK против циклов перезагрузки).
 * Все вызовы SDK - в главном потоке (runOnQueue(Queues.MAIN), требование
 * документации Yandex).
 *
 * Баннер (sticky, блок R-M-20563136-1) - отдельная нативная вью
 * RustoreBannerView в этом же модуле (requireNativeView('RustoreAds')).
 */
class RustoreAdsModule : Module() {
  /** Единый тег диагностики рекламы в logcat (QA-3: релизный SDK молчит). */
  private val logTag = "RustoreAds"

  private var rewardedAd: RewardedAd? = null
  private var rewardedAdLoader: RewardedAdLoader? = null

  /** adUnitId последней загрузки - для автопредзагрузки после показа. */
  private var rewardedAdUnitId: String? = null

  /** Промис текущей загрузки: загрузка single-flight (повторы не спамим). */
  private var loadPromise: Promise? = null

  /** Промис текущего показа + флаг «награда получена». */
  private var showPromise: Promise? = null
  private var wasRewarded = false

  override fun definition() = ModuleDefinition {
    Name("RustoreAds")

    // Явная инициализация SDK при старте приложения: 8.x умеет и сам, но
    // рекомендация документации - явный вызов (ускоряет загрузку блоков).
    // COPPA-флаг «приложение для ребёнка» стоит в манифесте (конфиг-плагин
    // withRustoreAds.js), отдельно тут не дублируется.
    OnCreate {
      appContext.reactContext?.let { ctx -> YandexAds.initialize(ctx) {} }
    }

    AsyncFunction("loadRewardedAd") { adUnitId: String, promise: Promise ->
      if (rewardedAd != null) {
        // Блок уже загружен - мгновенный успех без нового запроса.
        promise.resolve(true)
        return@AsyncFunction
      }
      if (loadPromise != null) {
        // Загрузка уже идёт: второй конкурентный вызов не создаём.
        promise.resolve(false)
        return@AsyncFunction
      }
      val context = appContext.reactContext
      if (context == null) {
        promise.resolve(false)
        return@AsyncFunction
      }
      rewardedAdUnitId = adUnitId
      loadPromise = promise
      if (rewardedAdLoader == null) {
        // Один загрузчик на все загрузки (рекомендация SDK по перфу).
        rewardedAdLoader = RewardedAdLoader(context)
      }
      rewardedAdLoader?.loadAd(
        AdRequest.Builder(adUnitId).build(),
        object : RewardedAdLoadListener {
          override fun onAdLoaded(ad: RewardedAd) {
            Log.i(logTag, "rewarded loaded (id=$adUnitId)")
            rewardedAd = ad
            loadPromise?.resolve(true)
            loadPromise = null
          }

          override fun onAdFailedToLoad(error: AdRequestError) {
            // Релизный SDK ничего не пишет в logcat - без этой строки причина
            // «недоступно» (нулевой fill/модерация/привязка пакета в кабинете
            // РСЯ) была невидима (QA-2, вердикт 2026-12-11).
            Log.w(logTag, "rewarded load FAILED (id=$adUnitId): $error")
            // Перезагрузку из колбэка ошибки не делаем (рекомендация SDK);
            // JS узнает о неудаче по false и повторит по действию ребёнка.
            loadPromise?.resolve(false)
            loadPromise = null
          }
        },
      )
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("showRewardedAd") { promise: Promise ->
      val activity = appContext.currentActivity
      val ad = rewardedAd
      if (ad == null || activity == null) {
        promise.resolve("unavailable")
        return@AsyncFunction
      }
      if (showPromise != null) {
        // Уже показывается - второй показ не стартуем.
        promise.resolve("unavailable")
        return@AsyncFunction
      }
      showPromise = promise
      wasRewarded = false
      ad.setAdEventListener(object : RewardedAdEventListener {
        override fun onAdShown() {}

        override fun onAdFailedToShow(adError: AdError) {
          Log.w(logTag, "rewarded show FAILED: $adError")
          finishShow("unavailable")
        }

        override fun onAdDismissed() {
          finishShow(if (wasRewarded) "rewarded" else "closed")
        }

        override fun onAdClicked() {}

        override fun onAdImpression(impressionData: ImpressionData?) {}

        override fun onRewarded(reward: Reward) {
          wasRewarded = true
        }
      })
      ad.show(activity)
    }.runOnQueue(Queues.MAIN)

    // ─── Sticky-баннер внизу меню ────────────────────────
    View(RustoreBannerView::class) {
      Prop("adUnitId") { view: RustoreBannerView, adUnitId: String? ->
        view.setAdUnitId(adUnitId)
      }

      Events("onBannerFailedToLoad", "onBannerLoaded")

      OnViewDestroys { view: RustoreBannerView ->
        view.destroyAd()
      }
    }
  }

  /**
   * Финал показа: снять слушатель (освободить ресурсы рекламы - требование
   * SDK), ответить JS, предзагрузить следующий блок после УСПЕШНОГО показа.
   */
  private fun finishShow(outcome: String) {
    rewardedAd?.setAdEventListener(null)
    rewardedAd = null
    showPromise?.resolve(outcome)
    showPromise = null
    if (outcome != "unavailable") {
      rewardedAdUnitId?.let { preloadNext(it) }
    }
  }

  /** Тихая предзагрузка следующего блока после показа. */
  private fun preloadNext(adUnitId: String) {
    val loader = rewardedAdLoader ?: return
    loader.loadAd(
      AdRequest.Builder(adUnitId).build(),
      object : RewardedAdLoadListener {
        override fun onAdLoaded(ad: RewardedAd) {
          rewardedAd = ad
        }

        override fun onAdFailedToLoad(error: AdRequestError) {
          // Молча для JS: узнает при следующем показе ('unavailable'),
          // но в logcat причина остаётся.
          Log.w(logTag, "rewarded preload FAILED (id=$adUnitId): $error")
        }
      },
    )
  }
}
