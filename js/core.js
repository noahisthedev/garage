/* Shared helpers: storage, network, and which screen is showing. ES5 only. */
(function () {
  var memory = {};
  App.$ = function (id) { return document.getElementById(id); };

  App.store = {
    get: function (key) {
      try {
        var raw = localStorage.getItem('dad.' + key);
        return raw === null ? (key in memory ? memory[key] : null) : JSON.parse(raw);
      } catch (e) { return key in memory ? memory[key] : null; }
    },
    /* Returns false if it could not be saved permanently. */
    set: function (key, value) {
      memory[key] = value;
      try { localStorage.setItem('dad.' + key, JSON.stringify(value)); return true; }
      catch (e) { return false; }
    }
  };

  /* done(error, data). Error is null whenever the server sent readable JSON, even on a 4xx. */
  App.getJSON = function (url, done, timeout) {
    var xhr = new XMLHttpRequest(), finished = false;
    function finish(err, data) { if (!finished) { finished = true; done(err, data); } }
    xhr.open('GET', url, true);
    xhr.timeout = timeout || 10000;
    xhr.onload = function () {
      var data;
      try { data = JSON.parse(xhr.responseText); } catch (e) { return finish('bad-response'); }
      finish(data ? null : 'bad-response', data);
    };
    xhr.onerror = function () { finish('network'); };
    xhr.ontimeout = function () { finish('network'); };
    xhr.send();
  };

  App.setStatus = function (text) {
    App.$('status').textContent = text || '';
    App.$('status').hidden = !text;
  };

  /* Music wins over the garage, unless someone tapped "Garage" to peek. */
  var peekTimer = null, peeking = false;
  App.hasSong = false;
  App.songIsLive = false;
  App.render = function () {
    if (!App.hasSong) { peeking = false; clearTimeout(peekTimer); }
    var playing = App.hasSong && !peeking;
    App.$('playing').className = 'screen' + (playing ? ' on' : '');
    App.$('garage').className = 'screen' + (playing ? '' : ' on');
    App.$('peek').hidden = !App.hasSong;
    App.$('peek').textContent = playing ? 'Garage' : (App.songIsLive ? 'Now playing' : 'Last played');
  };
  App.$('peek').onclick = function () {
    peeking = !peeking;
    clearTimeout(peekTimer);
    if (peeking) { peekTimer = setTimeout(endPeek, App.config.peekMs); }
    App.render();
  };
  function endPeek() {
    if (App.overlayOpen()) { peekTimer = setTimeout(endPeek, 10000); return; }
    peeking = false; App.render();
  }

  App.overlayOpen = function () {
    return !App.$('service').hidden || !App.$('settings').hidden ||
           !App.$('xmas').hidden || !App.$('tach').hidden;
  };
}());
