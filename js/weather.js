/* Top-down verdict for the S2000, from Open-Meteo (no key needed). */
(function () {
  var timer = null, request = 0, lastGood = 0;

  App.verdict = function (w) {
    var t = Math.round(w.temp), c = w.code, deg = t + '\u00b0';
    var down = w.isDay ? 'Top-down day' : 'Top-down night';
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) { return no('Leave it in the garage', deg + ' and snowing'); }
    if (c === 56 || c === 57 || c === 66 || c === 67) { return no('Leave it in the garage', deg + ' with freezing rain'); }
    if (c >= 95) { return no('Top up', deg + ' and storming'); }
    if (w.rainNow > 0 || (c >= 51 && c <= 65) || (c >= 80 && c <= 82)) { return no('Top up', deg + ' and raining'); }
    if (w.rainSoon >= 50) { return no('Top up', deg + ', ' + w.rainSoon + '% chance of rain soon'); }
    if (t < 45) { return no('Top up', deg + ', too cold for it'); }
    if (t > 97) { return no('Top up', deg + ', that\u2019s an A/C day'); }
    if (w.wind >= 25) { return no('Top up', deg + ' with ' + Math.round(w.wind) + ' mph wind'); }
    if (c === 45 || c === 48) { return no('Top up', deg + ' and foggy'); }
    if (w.rainSoon >= 25) { return { word: 'Top down, stay close', why: deg + ', ' + w.rainSoon + '% chance of rain soon', tone: 'maybe' }; }
    if (t < 58) { return { word: down, why: deg + ', heater on', tone: 'yes' }; }
    if (t > 88) { return { word: down, why: deg + ', bring a hat', tone: 'yes' }; }
    return { word: down, why: deg + (c <= 1 ? ' and clear' : ' and dry'), tone: 'yes' };
  };
  function no(word, why) { return { word: word, why: why, tone: 'no' }; }

  function show(v) {
    App.weatherNow = v; /* also used by "Which car today?" */
    App.$('weather').hidden = !v;
    if (!v) { return; }
    App.$('weather').className = v.tone;
    App.$('weather-word').textContent = v.word;
    App.$('weather-why').textContent = 'S2000: ' + v.why;
  }

  App.loadWeather = function () {
    var place = App.store.get('place'), mine = ++request;
    clearTimeout(timer);
    if (!place) { show(null); return; }
    App.getJSON('https://api.open-meteo.com/v1/forecast?latitude=' + place.lat + '&longitude=' + place.lon +
      '&current=temperature_2m,precipitation,weather_code,wind_speed_10m,is_day' +
      '&hourly=precipitation_probability&forecast_hours=4&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto',
      function (err, d) {
        if (mine !== request) { return; }
        var ok = !err && d.current && typeof d.current.temperature_2m === 'number';
        if (ok) {
          var soon = (d.hourly && d.hourly.precipitation_probability) || [], max = 0, i;
          for (i = 0; i < soon.length; i++) { max = Math.max(max, soon[i] || 0); }
          lastGood = Date.now();
          show(App.verdict({
            temp: d.current.temperature_2m, code: d.current.weather_code, wind: d.current.wind_speed_10m,
            rainNow: d.current.precipitation, rainSoon: max, isDay: d.current.is_day === 1
          }));
        } else if (Date.now() - lastGood > 2 * 3600000) {
          show(null); /* an old verdict is worse than none */
        }
        timer = setTimeout(App.loadWeather, ok ? App.config.weatherPollMs : 60000);
      });
  };
}());
