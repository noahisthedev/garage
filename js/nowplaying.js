/* Now Playing: polls ListenBrainz (free) or Last.fm (its API needs Last.fm Pro since December 2026),
   and matches the background to the album art. */
(function () {
  var NO_ART = '2a96cbd8b46e442fc41c2b86b821562f'; /* Last.fm's grey star, sent when it has no art */
  var KEEP_MS = 3 * 60000; /* how long a song stays up after Wi-Fi drops */
  var timer = null, request = 0, artRequest = 0;
  var song = null, misses = 0, lastGood = 0, failures = 0, artFailed = false, artTries = 0, sampleTimer = null;
  var canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;

  function lastfmUrl(user, key) {
    return 'https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&format=json&limit=1&user=' +
      encodeURIComponent(user) + '&api_key=' + encodeURIComponent(key) + '&_=' + Date.now();
  }
  /* ListenBrainz can be slow, and now and then sends a "verify your browser" page instead of data.
     A page can't tell that apart from no Wi-Fi, so be patient and try twice before calling it a failure. */
  function brainz(url, done) {
    App.getJSON(url, function (err, d) {
      if (!err) { return done(null, d); }
      setTimeout(function () { App.getJSON(url, done, 20000); }, 2000);
    }, 20000);
  }
  function brainzUrl(user, what) {
    return 'https://api.listenbrainz.org/1/user/' + encodeURIComponent(user) + '/' + what;
  }

  /* What is in settings: which service, and whose account */
  App.musicSettings = function () {
    var service = App.store.get('service') || (App.store.get('key') ? 'lastfm' : 'listenbrainz');
    return { service: service, key: App.store.get('key') || '',
             user: App.store.get(service === 'lastfm' ? 'user' : 'lbUser') || '' };
  };
  App.musicReady = function (m) { return !!m.user && (m.service === 'listenbrainz' || !!m.key); };

  /* Plain-English version of Last.fm's error codes. '' means a temporary problem worth retrying. */
  App.lastfmProblem = function (d) {
    if (d.error === 10 || d.error === 26) { return 'Last.fm doesn\u2019t accept that API key.'; }
    if (d.error === 6) { return 'Last.fm can\u2019t find that username.'; }
    if (d.error === 4) { return 'Last.fm turned that key down. It may need Last.fm Pro.'; }
    if (d.error === 17) { return 'That Last.fm account hides its recent tracks. Turn that off in Last.fm\u2019s privacy settings.'; }
    return '';
  };

  /* The newest track: live is true if it is playing now, otherwise playedAt says when it was played. */
  App.parseSong = function (d) {
    var list = d && d.recenttracks && d.recenttracks.track, t, imgs, i, art = '', live;
    if (!list) { return null; }
    t = Object.prototype.toString.call(list) === '[object Array]' ? list[0] : list;
    if (!t) { return null; }
    live = !!t['@attr'] && t['@attr'].nowplaying === 'true';
    imgs = t.image || [];
    for (i = 0; i < imgs.length; i++) { if (imgs[i]['#text']) { art = imgs[i]['#text']; } } /* last one is largest */
    if (art.indexOf(NO_ART) > -1) { art = ''; }
    return { live: live, playedAt: t.date && t.date.uts ? t.date.uts * 1000 : 0, title: t.name || 'Unknown song', artist: (t.artist && (t.artist['#text'] || t.artist.name)) || '',
             album: (t.album && t.album['#text']) || '', art: art.replace(/^http:/, 'https:') };
  };

  App.parseListen = function (d, live) {
    var l = d && d.payload && d.payload.listens && d.payload.listens[0], t = l && l.track_metadata, m;
    if (!t) { return null; }
    m = t.mbid_mapping || {};
    return { live: live, playedAt: l.listened_at ? l.listened_at * 1000 : 0, title: t.track_name || 'Unknown song',
             artist: t.artist_name || '', album: t.release_name || '', art: '',
             cover: m.caa_id && m.caa_release_mbid ? 'https://coverartarchive.org/release/' + m.caa_release_mbid + '/' + m.caa_id + '-500.jpg' : '' };
  };

  /* done(problem, song). problem is null, or { fix: true if settings are wrong, text: for the test, short: for the corner }. */
  function newestSong(m, done) {
    var name = m.service === 'lastfm' ? 'Last.fm' : 'ListenBrainz';
    function trouble(err) {
      done(err === 'network' ? { text: 'Couldn\u2019t reach ' + name + '. Check the username and the Wi-Fi, then try again.', short: navigator.onLine === false ? 'Offline, retrying' : name + ' isn\u2019t answering, retrying' } :
        { text: name + ' is having trouble. Try again in a minute.', short: name + ' is busy, retrying' });
    }
    function wrong(text) { done({ fix: true, text: text, short: name + ' needs a look in settings' }); }
    if (m.service === 'lastfm') {
      App.getJSON(lastfmUrl(m.user, m.key), function (err, d) {
        if (err) { return trouble(err); }
        if (d.error) { return App.lastfmProblem(d) ? wrong(App.lastfmProblem(d)) : trouble('busy'); }
        done(null, App.parseSong(d));
      });
      return;
    }
    function read(what, live, next) {
      brainz(brainzUrl(m.user, what), function (err, d) {
        if (err) { return trouble(err); }
        if (d.code === 404) { return wrong('ListenBrainz can\u2019t find that username.'); }
        if (!d.payload) { return trouble('busy'); }
        next(App.parseListen(d, live));
      });
    }
    read('playing-now', true, function (now) {
      if (now) { return done(null, now); }
      read('listens?count=1', false, function (last) { done(null, last); });
    });
  }

  App.testMusic = function (m, done) {
    newestSong(m, function (problem, s) {
      done(problem ? problem.text : !s ? 'Connected. No songs on this account yet.' :
        s.live ? 'Connected. Playing now: ' + s.title : 'Connected. Nothing is playing now. Last played: ' + s.title);
    });
  };

  App.pollSong = function () {
    var m = App.musicSettings(), mine = ++request;
    clearTimeout(timer);
    if (!App.musicReady(m)) { clearSong(); App.setStatus('Add music in settings'); return; }
    newestSong(m, function (problem, s) {
      if (mine !== request) { return; }
      timer = setTimeout(App.pollSong, App.config.songPollMs);
      if (problem) {
        if (problem.fix || ++failures >= 2 || navigator.onLine === false) { App.setStatus(problem.short); } /* don't flash a warning for one hiccup */
        if (problem.fix || Date.now() - lastGood > KEEP_MS) { clearSong(); }
        return;
      }
      App.setStatus('');
      failures = 0;
      lastGood = Date.now();
      if (s && s.live) { misses = 0; showSong(s); return; }
      if (App.hasSong && App.songIsLive && ++misses < 2) { return; } /* often just the gap between songs */
      if (s && isRecent(s)) { showSong(s); } else { clearSong(); }
    });
  };

  /* Scrobbler apps can report a song late, or only once it has finished. */
  function isRecent(s) {
    var age = Date.now() - s.playedAt;
    return s.playedAt > 0 && age < App.config.lastPlayedMs && age > -10 * 60000;
  }
  function labelFor(s) {
    if (s.live) { return 'Now playing'; }
    var min = Math.floor((Date.now() - s.playedAt) / 60000);
    return 'Last played, ' + (min < 1 ? 'just now' : min + ' min ago');
  }

  function clearSong() {
    if (sampleTimer) { return; }
    song = null; misses = 0; App.hasSong = false; App.render();
  }

  function showSong(s) {
    if (sampleTimer) { return; }
    var same = song && song.title === s.title && song.artist === s.artist && song.album === s.album && song.art === s.art;
    if (!same) {
      song = s; artTries = 0;
      App.$('song-title').textContent = s.title;
      App.$('song-title').className = s.title.length > 45 ? 'xlong' : (s.title.length > 20 ? 'long' : '');
      App.$('song-artist').textContent = s.artist;
      App.$('song-album').textContent = s.album === s.title ? '' : s.album;
      loadArt(s);
    } else if (artFailed && artTries < 4) { loadArt(s); }
    App.$('song-label').textContent = labelFor(s);
    App.songIsLive = s.live;
    App.hasSong = true;
    App.render();
  }

  function plain(text) {
    return text.toLowerCase().replace(/\(.*?\)|\[.*?\]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9\u00c0-\uffff]/g, '');
  }
  /* "Hall & Oates" should match "Daryl Hall & John Oates": every word of the shorter name is in the longer one */
  function sameArtist(a, b) {
    function words(t) {
      return t.toLowerCase().replace(/&/g, ' ').split(/[^a-z0-9\u00c0-\uffff]+/).filter(function (w) { return w && w !== 'and' && w !== 'the'; });
    }
    var x = words(a), y = words(b), few = x.length < y.length ? x : y, many = few === x ? y : x;
    return few.length > 0 && few.every(function (w) { return many.indexOf(w) > -1; });
  }
  /* Apple's public music search: free, no key. done(error, url); url is '' when nothing matches. */
  function findArt(s, done) {
    App.getJSON('https://itunes.apple.com/search?entity=song&limit=15&term=' + encodeURIComponent(s.artist + ' ' + s.title.replace(/\(.*?\)|\[.*?\]/g, '')), function (err, d) {
      var list = (d && d.results) || [], best = '', top = 0, i, t, points;
      if (err) { return done(err); }
      for (i = 0; i < list.length; i++) {
        t = list[i];
        if (!t.artworkUrl100 || !sameArtist(t.artistName || '', s.artist)) { continue; } /* wrong artist: no art beats wrong art */
        points = 1 + (plain(t.trackName || '') === plain(s.title) ? 2 : 0) + (s.album && plain(t.collectionName || '') === plain(s.album) ? 4 : 0);
        if (points > top && points > 1) { top = points; best = t.artworkUrl100.replace('100x100bb', '1000x1000bb'); }
      }
      done(null, best);
    });
  }

  /* Art from the music service, then Apple, then the Cover Art Archive. If all fail, show the record. */
  function loadArt(s) {
    var mine = ++artRequest, urls = [], searched = false, failed = false, settled = false;
    artFailed = false; artTries++;
    if (s.art) {
      if (s.art.indexOf('/300x300/') > -1) { urls.push(s.art.replace('/300x300/', '/770x0/')); }
      urls.push(s.art);
    }
    setTimeout(function () { if (mine === artRequest && !settled) { blank(); } }, 1500); /* don't leave the last song's art up */
    function attempt() {
      var src = urls.shift(), img;
      if (!src && !searched) {
        searched = true;
        findArt(s, function (err, url) {
          if (mine !== artRequest) { return; }
          if (err) { failed = true; }
          if (url) { urls.push(url); }
          if (s.cover) { urls.push(s.cover); }
          attempt();
        });
        return;
      }
      if (!src) { settled = true; artFailed = failed; return blank(); }
      img = new Image();
      img.crossOrigin = 'anonymous'; /* lets us read its colors */
      img.onload = function () {
        if (mine !== artRequest) { return; }
        settled = true;
        App.$('art').crossOrigin = 'anonymous';
        App.$('art').src = src;
        App.$('art').className = 'on';
        paint(colorOf(img) || colorFromText(s.artist + s.album));
      };
      img.onerror = function () { if (mine === artRequest) { failed = true; attempt(); } };
      img.src = src;
    }
    function blank() {
      App.$('art').className = '';
      paint(colorFromText(s.artist + s.album));
    }
    attempt();
  }

  function paint(hsl) {
    App.$('playing').style.backgroundColor = 'hsl(' + Math.round(hsl[0]) + ',' + Math.round(hsl[1]) + '%,' + Math.round(hsl[2]) + '%)';
  }
  function colorFromText(text) {
    var h = 0, i;
    for (i = 0; i < text.length; i++) { h = (h * 31 + text.charCodeAt(i)) % 360; }
    return [h, 35, 22];
  }

  /* The dominant hue, weighted towards vivid pixels, kept dark enough for white text. */
  function colorOf(img) {
    var ctx = canvas.getContext('2d'), px, bins = [], i, best, hsl, w, total = 0;
    try { ctx.drawImage(img, 0, 0, 32, 32); px = ctx.getImageData(0, 0, 32, 32).data; } catch (e) { return null; }
    for (i = 0; i < 12; i++) { bins.push({ w: 0, x: 0, y: 0, s: 0, l: 0 }); }
    for (i = 0; i < px.length; i += 4) {
      hsl = toHsl(px[i], px[i + 1], px[i + 2]);
      w = (hsl[1] / 100) * (1 - Math.abs(hsl[2] - 50) / 50);
      total += w;
      best = bins[Math.floor(hsl[0] / 30) % 12];
      best.w += w; best.s += hsl[1] * w; best.l += hsl[2] * w;
      best.x += Math.cos(hsl[0] * Math.PI / 180) * w; best.y += Math.sin(hsl[0] * Math.PI / 180) * w;
    }
    if (total < 20) { return [220, 4, 17]; } /* black-and-white cover */
    best = bins[0];
    for (i = 1; i < 12; i++) { if (bins[i].w > best.w) { best = bins[i]; } }
    return [(Math.atan2(best.y, best.x) * 180 / Math.PI + 360) % 360,
      Math.min(62, best.s / best.w), Math.max(15, Math.min(27, best.l / best.w * 0.6))];
  }
  function toHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2, h = 0;
    if (!d) { return [0, 0, l * 100]; }
    if (max === r) { h = ((g - b) / d + 6) % 6; } else if (max === g) { h = (b - r) / d + 2; } else { h = (r - g) / d + 4; }
    return [h * 60, 100 * d / (1 - Math.abs(2 * l - 1)), l * 100];
  }

  App.sampleSong = function () {
    clearTimeout(sampleTimer); sampleTimer = null;
    showSong({ live: true, title: 'Sample Song With a Fairly Long Name', artist: 'The Test Pressings', album: 'No Album Art', art: '' });
    sampleTimer = setTimeout(function () { sampleTimer = null; clearSong(); App.pollSong(); }, 30000);
  };
}());
