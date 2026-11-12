// Metro: регистрируем .riv как ассет-расширение.
//
// Нужно для mascot.riv (коммит c634449, RiveMascot.tsx): без этого резолвер
// ищет `require('../../assets/rive/mascot.riv')` как JS-модуль и веб-бандл
// не собирается (Metro error «Unable to resolve module … mascot.riv»).
// В граф для веба модуль попадает всегда (require в Mascot.tsx статически
// достижим, Platform-гейт только runtime), поэтому расширение обязано быть
// известно резолверу на всех платформах.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('riv');

module.exports = config;
