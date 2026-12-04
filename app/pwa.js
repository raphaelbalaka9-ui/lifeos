/* LifeOS XP sur téléphone (pas dans l'app iPhone : elle a déjà tous ses fichiers) : active le mode application (hors connexion, mises à jour) quand le site est en ligne en https */
(function () {
  if (window.LIFEOS_NATIVE || !('serviceWorker' in navigator) || (location.protocol !== 'https:' && location.hostname !== 'localhost')) return;
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  });
})();
