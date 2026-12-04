/* LifeOS XP : pont avec l'app iPhone (Capacitor).
   Sur le web, ce fichier ne fait rien. Dans l'app iOS, il :
   - marque la page (<html data-native="ios">) et expose window.LIFEOS_NATIVE = 'ios' ;
   - remplace navigator.vibrate (qui n'existe pas sur iPhone) par le vrai retour haptique d'Apple,
     donc tous les « coups » déjà codés (Boss, check-in, Sport, molettes) vibrent sur iPhone ;
   - expose window.LifeOSNative.haptic('light' | 'medium' | 'heavy' | 'success' | 'warning' | 'select'). */
(function () {
  var C = window.Capacitor;
  var native = !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform());
  window.LIFEOS_NATIVE = native ? (typeof C.getPlatform === 'function' ? C.getPlatform() : 'ios') : '';
  window.LifeOSNative = { is: native, platform: window.LIFEOS_NATIVE, haptic: function () {}, plugin: function () { return null; } };
  if (!native) return;

  document.documentElement.setAttribute('data-native', window.LIFEOS_NATIVE);
  function plugin(name) { try { return (C.Plugins && C.Plugins[name]) || null; } catch (e) { return null; } }

  function haptic(kind) {
    var H = plugin('Haptics');
    if (!H) return;
    try {
      if (kind === 'success' || kind === 'warning' || kind === 'error') H.notification({ type: kind.toUpperCase() });
      else if (kind === 'select') H.selectionChanged ? H.selectionChanged() : H.impact({ style: 'LIGHT' });
      else H.impact({ style: kind === 'heavy' ? 'HEAVY' : kind === 'medium' ? 'MEDIUM' : 'LIGHT' });
    } catch (e) {}
  }

  window.LifeOSNative.haptic = haptic;
  window.LifeOSNative.plugin = plugin;

  /* Les écrans appellent navigator.vibrate(ms) ou navigator.vibrate([..]) : on traduit en retour haptique.
     tableau (victoire, Boss vaincu, série validée) → « succès » ; ≤ 8 ms → sélection ; ≤ 15 ms → léger ; sinon moyen. */
  try {
    navigator.vibrate = function (p) {
      if (Array.isArray(p)) haptic(p.length ? 'success' : 'select');
      else { var ms = Number(p) || 0; if (ms <= 0) return true; haptic(ms <= 8 ? 'select' : ms <= 15 ? 'light' : 'medium'); }
      return true;
    };
  } catch (e) {}
})();
