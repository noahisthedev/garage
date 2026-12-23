/* Startup order, and keeping the page healthy when it runs for months. */
(function () {
  var loaded = Date.now(), lock = null;

  App.startGarage();
  App.render();
  App.pollSong();
  App.loadWeather();

  if (App.store.get('xmasSeen')) { App.sweep(); }
  else { App.showXmas(function () { App.store.set('xmasSeen', true); }); }

  /* Keep the screen awake where Safari allows it (iPadOS 18.4+ for Home Screen apps). Auto-Lock is the real setting. */
  function stayAwake() {
    if (!navigator.wakeLock || lock || document.hidden) { return; }
    navigator.wakeLock.request('screen').then(function (l) {
      lock = l;
      l.addEventListener('release', function () { lock = null; });
    }, function () {});
  }
  stayAwake();
  document.addEventListener('touchend', stayAwake);

  function refresh() {
    if (document.hidden) { return; }
    stayAwake(); App.pollSong(); App.loadWeather();
  }
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('online', refresh);

  /* Reload around 4 am: picks up new versions and photos, and frees memory. */
  setInterval(function () {
    if (new Date().getHours() === 4 && Date.now() - loaded > 2 * 3600000 && !App.hasSong && !App.overlayOpen() &&
        navigator.serviceWorker && navigator.serviceWorker.controller) { location.reload(); }
  }, 10 * 60000);

  if (navigator.serviceWorker) { navigator.serviceWorker.register('sw.js').then(null, function () {}); }
}());
