/* Settings screen. Everything here is kept in this device's localStorage only. */
(function () {
  var $ = App.$, search = 0;
  function say(id, text) { $(id).textContent = text || ''; }

  $('gear').onclick = function () {
    var place = App.store.get('place');
    $('set-service').value = App.musicSettings().service;
    fillMusic();
    $('set-place').value = '';
    say('music-msg'); say('place-msg', place ? 'Using ' + place.label : '');
    $('place-results').innerHTML = '';
    $('settings').hidden = false;
  };
  function fillMusic() {
    var lastfm = $('set-service').value === 'lastfm';
    $('set-user').value = App.store.get(lastfm ? 'user' : 'lbUser') || '';
    $('set-key').value = App.store.get('key') || '';
    $('user-label').textContent = (lastfm ? 'Last.fm' : 'ListenBrainz') + ' username';
    $('key-row').hidden = !lastfm;
  }
  $('set-service').onchange = function () { fillMusic(); say('music-msg'); };
  function close() {
    if (document.activeElement) { document.activeElement.blur(); }
    $('settings').hidden = true;
  }
  $('settings-close').onclick = close;

  $('music-form').onsubmit = function (e) {
    e.preventDefault();
    var m = { service: $('set-service').value, user: $('set-user').value.trim(), key: $('set-key').value.trim() };
    var lastfm = m.service === 'lastfm', saved = App.store.set('service', m.service) && App.store.set(lastfm ? 'user' : 'lbUser', m.user);
    if (lastfm) { saved = App.store.set('key', m.key) && saved; }
    App.pollSong();
    if (!saved) { return say('music-msg', 'The iPad wouldn\u2019t save that. Is Private Browsing on?'); }
    if (!App.musicReady(m)) { return say('music-msg', lastfm ? 'Saved. Last.fm needs both a username and a key.' : 'Saved. Music needs a username.'); }
    say('music-msg', 'Saved. Testing, this can take up to a minute\u2026');
    App.testMusic(m, function (text) { say('music-msg', text); });
  };

  /* Open-Meteo only matches a bare city name, so "Austin, TX" is searched as "Austin" and TX just sorts the results. */
  var STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };
  $('place-form').onsubmit = function (e) {
    e.preventDefault();
    var parts = $('set-place').value.split(','), name = parts[0].trim(), region = (parts[1] || '').trim(), mine = ++search;
    region = (STATES[region.toUpperCase()] || region).toLowerCase();
    $('place-results').innerHTML = '';
    if (name.length < 2) { return say('place-msg', 'Type a city or ZIP code first.'); }
    say('place-msg', 'Searching\u2026');
    App.getJSON('https://geocoding-api.open-meteo.com/v1/search?count=50&language=en&name=' + encodeURIComponent(name), function (err, d) {
      if (mine !== search) { return; }
      if (err) { return say('place-msg', 'Couldn\u2019t search. Check the Wi-Fi.'); }
      var all = d.results || [], hits = all, i;
      if (region) {
        hits = all.filter(function (r) { return (r.admin1 || '').toLowerCase() === region || (r.country || '').toLowerCase() === region; });
        if (!hits.length) { hits = all; }
      }
      if (!hits.length) { return say('place-msg', 'No match. Try the nearest bigger city.'); }
      say('place-msg', 'Pick the right one:');
      for (i = 0; i < hits.length && i < 6; i++) { addPlace(hits[i]); }
    });
  };
  function addPlace(r) {
    var b = document.createElement('button'), label = r.name + (r.admin1 ? ', ' + r.admin1 : '') + (r.country_code !== 'US' && r.country ? ', ' + r.country : '');
    b.type = 'button';
    b.textContent = label;
    b.onclick = function () {
      var ok = App.store.set('place', { lat: r.latitude, lon: r.longitude, label: label });
      $('place-results').innerHTML = '';
      say('place-msg', ok ? 'Using ' + label : 'The iPad wouldn\u2019t save that.');
      App.loadWeather();
    };
    $('place-results').appendChild(b);
  }

  $('test-song').onclick = function () { close(); App.sampleSong(); };
  $('test-xmas').onclick = function () { close(); App.showXmas(); }; /* a replay never uses up Dad's first launch */
  $('test-start').onclick = function () { close(); App.sweep(); };
  $('test-arm').onclick = function () { App.store.set('xmasSeen', false); location.reload(); };
}());
