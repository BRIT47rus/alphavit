module.exports = {
  dependencies: {
    // Android — без Skia: на нативе сцены выключены (vocab/skiaLoad.ts,
    // NATIVE_SKIA_ENABLED=false), а нативная библиотека весила ~20 МБ APK
    // и не использовалась. Web-сборка Skia не затрагивает (CanvasKit).
    '@shopify/react-native-skia': {
      platforms: {
        android: null,
      },
    },
  },
};
