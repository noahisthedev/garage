/* Writes text as one moving point of white light, like the light painting in the car pictures.
   Letters are the Hershey "Script Simplex" strokes (Dr. A. V. Hershey, U.S. National Bureau of Standards; free to use).
   Each string is one character from space to ~: left and right edge, then x,y pairs as letters around "R"; " R" lifts the pen. */
(function () {
  var GLYPHS = ["JZ", "MXUFTGRS RUGRS RUFVGRS RPYOZP[QZPY", "I[PFNM RQFNM RYFWM RZFWM", "H]SBLb RYBRb RLOZO RKUYU", "H]TBL_ RYBQ_ RZJYKZL[K[JZHYGVFRFOGMIMKNMONVRXT RMKOMVQWRXTXWWYVZS[O[LZKYJWJVKULVKW", "F^[FI[ RNFPHPJOLMMKMIKIIJGLFNFPGSHVHYG[F RWTUUTWTYV[X[ZZ[X[VYTWT", "E_\\N[O\\P]O]N\\M[MYNWPRXPZN[K[HZGXGVHTISKRPPROTMUKUITGRFPGOIOLPRQUSXUZW[Y[ZYZX RK[IZHXHVITJSPP ROLPQQTSWUYWZYZZY", "MXUHTGUFVGVHUJSL", "KZZBVESHQKOONTNXO]P`Qb RVESIQMPPOUOZP_Qb", "JYSBTDUGVLVPUUSYQ\\N_Jb RSBTEUJUOTTSWQ[N_", "J[TFTR ROIYO RYIOO", "E_RIR[ RIR[R", "MXP[OZPYQZQ[P]N_", "E_IR[R", "MWRYQZR[SZRY", "G]_BEb", "H]TFQGOIMLLOKSKVLYMZO[Q[TZVXXUYRZNZKYHXGVFTF RTFRGPINLMOLSLVMYO[ RQ[SZUXWUXRYNYKXHVF", "H]TJO[ RVFP[ RVFSIPKNL RUIQKNL", "H]OJPKOLNKNJOHPGSFVFYGZIZKYMWOTQPSMUKWI[ RVFXGYIYKXMVOPS RJYKXMXRZUZWYXW RMXR[U[WZXW", "H]OJPKOLNKNJOHPGSFVFYGZIZKYMVOSP RVFXGYIYKXMVO RQPSPVQWRXTXWWYVZS[O[LZKYJWJVKULVKW RSPUQVRWTWWVYUZS[", "H]XGR[ RYFS[ RYFJUZU", "H]QFLP RQF[F RQGVG[F RLPMOPNSNVOWPXRXUWXUZR[O[LZKYJWJVKULVKW RSNUOVPWRWUVXTZR[", "H]YIXJYKZJZIYGWFTFQGOIMLLOKSKWLYMZO[R[UZWXXVXSWQVPTOQOOPMRLT RTFRGPINLMOLSLXMZ RR[TZVXWVWRVP", "H]NFLL R[FZIXLSRQUPWO[ RXLRRPUOWN[ RMIPFRFWI RNHPGRGWIYIZH[F", "H]SFPGOHNJNMOOQPTPXOYNZLZIYGVFSF RSFQGPHOJOMPOQP RTPWOXNYLYIXGVF RQPMQKSJUJXKZN[R[VZWYXWXTWRVQTP RQPNQLSKUKXLZN[ RR[UZVYWWWSVQ", "H]YMXOVQTRQROQNPMNMKNIPGSFVFXGYHZJZNYRXUVXTZQ[N[LZKXKWLVMWLX ROQNONKOIQGSF RXGYIYNXRWUUXSZQ[", "MXSMRNSOTNSM RPYOZP[QZ", "MXSMRNSOTNSM RP[OZPYQZQ[P]N_", "F^ZIJRZ[", "E_IO[O RIU[U", "F^JIZRJ[", "H]OJPKOLNKNJOHPGSFWFZG[I[KZMYNSPQQQSRTTT RWFYGZIZKYMXNVO RPYOZP[QZPY", "E`WNVLTKQKOLNMMPMSNUPVSVUUVS RQKOMNPNSOUPV RWKVSVUXVZV\\T]Q]O\\L[JYHWGTFQFNGLHJJILHOHRIUJWLYNZQ[T[WZYYZX RXKWSWUXV", "G[G[IZLWOSSLVFV[UXSUQSNQLQKRKTLVNXQZT[Y[", "F]SHTITLSPRSQUOXMZK[J[IZIWJRKOLMNJPHRGUFXFZG[I[KZMYNWOTP RSPTPWQXRYTYWXYWZU[R[PZOX", "H\\TLTMUNWNYMZKZIYGWFTFQGOIMLLNKRKVLYMZO[Q[TZVXWV", "G^TFRGQIPMOSNVMXKZI[G[FZFXGWIWKXMZP[S[VZXXZT[O[KZHYGWFTFRHRJSMUPWRZT\\U", "H\\VJVKWLYLZKZIYGVFRFOGNINLONPOSPPPMQLRKTKWLYMZP[S[VZXXYV", "H\\RLPLNKMINGQFTFXG[G]F RXGVNTTRXPZN[L[JZIXIVJULUNV RQPZP", "G^G[IZMVPQQNRJRGQFPFOGNINLONQOUOXNYMZKZQYVXXVZS[O[LZJXIVIT", "F^MMKLJJJIKGMFNFPGQIQKPONULYJ[H[GZGX RMRVOXN[L]J^H^G]F\\FZHXLVRUWUZV[W[YZZY\\V", "IZWVUTSQROQLQIRGSFUFVGWIWLVQTVSXQZO[M[KZJXJVKUMUOV", "JYT^R[PVOPOJPGRFTFUGVJVMURR[PaOdNfLgKfKdLaN^P\\SZWX", "F^MMKLJJJIKGMFNFPGQIQKPONULYJ[H[GZGX R^I^G]F\\FZGXIVLTNROPO RROSQSXTZU[V[XZYY[V", "I\\MRORSQVOXMYKYHXFVFUGTISNRSQVPXNZL[J[IZIXJWLWNXQZT[V[YZ[X", "@aEMCLBJBICGEFFFHGIIIKHPGTE[ RGTJLLHMGOFPFRGSISKRPQTO[ RQTTLVHWGYFZF\\G]I]K\\PZWZZ[[\\[^Z_YaV", "E]JMHLGJGIHGJFKFMGNINKMPLTJ[ RLTOLQHRGTFVFXGYIYKXPVWVZW[X[ZZ[Y]V", "H]TFQGOIMLLNKRKVLYMZO[Q[TZVXXUYSZOZKYHXGVFTFRHRKSNUQWSZU\\V", "F_SHTITLSPRSQUOXMZK[J[IZIWJRKOLMNJPHRGUFZF\\G]H^J^M]O\\PZQWQUPTO", "H^ULTNSOQPOPNNNLOIQGTFWFYGZIZMYPWSSWPYNZK[I[HZHXIWKWMXPZS[V[YZ[X", "F_SHTITLSPRSQUOXMZK[J[IZIWJRKOLMNJPHRGUFYF[G\\H]J]M\\O[PYQVQSPTQUSUXVZX[ZZ[Y]V", "H\\H[JZLXOTQQSMTJTGSFRFQGPIPKQMSOVQXSYUYWXYWZT[P[MZKXJVJT", "H[RLPLNKMINGQFTFXG[G]F RXGVNTTRXPZN[L[JZIXIVJULUNV", "E]JMHLGJGIHGJFKFMGNINKMOLRKVKXLZN[P[RZSYUUXMZF RXMWQVWVZW[X[ZZ[Y]V", "F]KMILHJHIIGKFLFNGOIOKNOMRLVLYM[O[QZTWVTXPYMZIZGYFXFWGVIVKWNYP[Q", "C_HMFLEJEIFGHFIFKGLILLK[ RUFK[ RUFS[ RaF_G\\JYNVTS[", "F^NLLLKKKILGNFPFRGSISLQUQXRZT[V[XZYXYVXUVU R]I]G\\FZFXGVITLPUNXLZJ[H[GZGX", "F]KMILHJHIIGKFLFNGOIOKNOMRLVLXMZN[P[RZTXVUWSYM R[FYMVWT]RbPfNgMfMdNaP^S[VY[V", "H]ULTNSOQPOPNNNLOIQGTFWFYGZIZMYPWTTWPZN[K[JZJXKWNWPXQYR[R^QaPcNfLgKfKdLaN^Q[TYZV", "KYOBOb RPBPb ROBVB RObVb", "KYKFY^", "KYTBTb RUBUb RNBUB RNbUb", "JZPLRITL RMORJWO RRJR[", "JZJ]Z]", "MXVFTHSJSKTLUKTJ", "L\\UUTSRRPRNSMTLVLXMZO[Q[SZTXVRUWUZV[W[YZZY\\V", "M[MVOSRNSLTITGSFQGPIOMNTNZO[P[RZTXUUURVVWWYW[V", "MXTTTSSRQROSNTMVMXNZP[S[VYXV", "L\\UUTSRRPRNSMTLVLXMZO[Q[SZTXZF RVRUWUZV[W[YZZY\\V", "NXOYQXRWSUSSRRQROSNUNXOZQ[S[UZVYXV", "OWOVSQUNVLWIWGVFTGSIQQNZKaJdJfKgMfNcOZP[R[TZUYWV", "L[UUTSRRPRNSMTLVLXMZO[Q[SZTY RVRTYPdOfMgLfLdMaP^S\\U[XY[V", "M\\MVOSRNSLTITGSFQGPIOMNSM[ RM[NXOVQSSRURVSVUUXUZV[W[YZZY\\V", "PWSMSNTNTMSM RPVRRPXPZQ[R[TZUYWV", "PWSMSNTNTMSM RPVRRLdKfIgHfHdIaL^O\\Q[TYWV", "M[MVOSRNSLTITGSFQGPIOMNSM[ RM[NXOVQSSRURVSVUTVQV RQVSWTZU[V[XZYY[V", "OWOVQSTNULVIVGUFSGRIQMPTPZQ[R[TZUYWV", "E^EVGSIRJSJTIXH[ RIXJVLSNRPRQSQTPXO[ RPXQVSSURWRXSXUWXWZX[Y[[Z\\Y^V", "J\\JVLSNROSOTNXM[ RNXOVQSSRURVSVUUXUZV[W[YZZY\\V", "LZRRPRNSMTLVLXMZO[Q[SZTYUWUUTSRRQSQURWTXWXYWZV", "KZKVMSNQMUGg RMUNSPRRRTSUUUWTYSZQ[ RMZO[R[UZWYZV", "L[UUTSRRPRNSMTLVLXMZO[Q[SZ RVRUUSZPaOdOfPgRfScS\\U[XY[V", "MZMVOSPQPSSSTTTVSYSZT[U[WZXYZV", "NYNVPSQQQSSVTXTZR[ RNZP[T[VZWYYV", "OXOVQSSO RVFPXPZQ[S[UZVYXV RPNWN", "L[LVNRLXLZM[O[QZSXUU RVRTXTZU[V[XZYY[V", "L[LVNRMWMZN[O[RZTXUUUR RURVVWWYW[V", "I^LRJTIWIYJ[L[NZPX RRRPXPZQ[S[UZWXXUXR RXRYVZW\\W^V", "JZJVLSNRPRQSQZR[U[XYZV RWSVRTRSSOZN[L[KZ", "L[LVNRLXLZM[O[QZSXUU RVRPdOfMgLfLdMaP^S\\U[XY[V", "LZLVNSPRRRTTTVSXQZN[P\\Q^QaPdOfMgLfLdMaP^S\\WYZV", "KYTBRCQDPFPHQJRKSMSOQQ RRCQEQGRISJTLTNSPORSTTVTXSZR[Q]Q_Ra RQSSUSWRYQZP\\P^Q`RaTb", "NVRBRb", "KYPBRCSDTFTHSJRKQMQOSQ RRCSESGRIQJPLPNQPURQTPVPXQZR[S]S_Ra RSSQUQWRYSZT\\T^S`RaPb", "F^IUISJPLONOPPTSVTXTZS[Q RISJQLPNPPQTTVUXUZT[Q[O"];
  var canvas = App.$('xmas-paint'), spark = App.$('xmas-spark'), ctx = canvas.getContext('2d');
  var points = [], drawn = 0, sprite = null, frameId = 0;

  function glyph(ch) {
    var s = GLYPHS[ch.charCodeAt(0) - 32] || GLYPHS[0], strokes = [[]], i;
    for (i = 2; i < s.length; i += 2) {
      if (s.substr(i, 2) === ' R') { strokes.push([]); }
      else { strokes[strokes.length - 1].push([s.charCodeAt(i) - 82, s.charCodeAt(i + 1) - 82]); }
    }
    return { left: s.charCodeAt(0) - 82, width: s.charCodeAt(1) - s.charCodeAt(0), strokes: strokes };
  }

  /* A smooth curve through the stroke's corners, as evenly spaced dots */
  function addStroke(stroke, step) {
    var i, t, n, a, b, c, d, x, y, last = null, start = true;
    if (!stroke.length) { return; }
    if (stroke.length === 1) { stroke = [stroke[0], [stroke[0][0] + 1, stroke[0][1]]]; }
    for (i = 0; i < stroke.length - 1; i++) {
      b = stroke[i]; c = stroke[i + 1]; a = stroke[i - 1] || b; d = stroke[i + 2] || c;
      n = Math.max(2, Math.ceil(Math.sqrt((c[0] - b[0]) * (c[0] - b[0]) + (c[1] - b[1]) * (c[1] - b[1])) / 0.7));
      for (t = 0; t <= n; t++) {
        x = curve(a[0], b[0], c[0], d[0], t / n); y = curve(a[1], b[1], c[1], d[1], t / n);
        if (!last || Math.sqrt((x - last[0]) * (x - last[0]) + (y - last[1]) * (y - last[1])) >= step) {
          points.push([x, y, start]); start = false; last = [x, y];
        }
      }
    }
  }
  function curve(a, b, c, d, t) {
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  }

  function layout(text) {
    var w = window.innerWidth, h = window.innerHeight, ratio = Math.min(window.devicePixelRatio || 1, 2);
    var words = text.split(' '), rows = words.length > 2 ? [words.slice(0, -1).join(' '), words[words.length - 1]] : [text];
    var set, widest = 0, scale, middle, i, r;
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    points = []; drawn = 0;
    set = rows.map(function (row) {
      var x = 0, out = [];
      row.split('').forEach(function (ch) { var g = glyph(ch); out.push({ g: g, x: x - g.left }); x += g.width; });
      widest = Math.max(widest, x);
      return { glyphs: out, width: x };
    });
    scale = Math.min(w * 0.86 / widest, h * 0.4 / (rows.length * 34));
    middle = h * 0.27;
    function place(px, py) { /* a slight upward tilt, like handwriting */
      var tilt = -0.045, dx = px * scale, dy = py * scale;
      return [w / 2 + dx * Math.cos(tilt) - dy * Math.sin(tilt), middle + dx * Math.sin(tilt) + dy * Math.cos(tilt)];
    }
    for (r = 0; r < set.length; r++) {
      set[r].glyphs.forEach(function (item) {
        item.g.strokes.forEach(function (stroke) {
          addStroke(stroke.map(function (p) {
            return place(item.x + p[0] - set[r].width / 2, p[1] + (r - (set.length - 1) / 2) * 36);
          }), 1.4);
        });
      });
    }
    var sweep = [];                                           /* one last ribbon underneath */
    for (i = 0; i <= 40; i++) {
      r = i / 40;
      sweep.push(place((r - 0.5) * widest * 0.92, (set.length / 2) * 36 + 5 + Math.sin(r * Math.PI * 2.2 + 0.4) * 4.5 * (1 - r * 0.5)));
    }
    addStroke(sweep, 1.4);
  }

  function makeSprite() {
    var g, c;
    sprite = document.createElement('canvas'); sprite.width = sprite.height = 128;
    c = sprite.getContext('2d'); g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(190,212,255,.03)'); g.addColorStop(0.25, 'rgba(170,198,255,.012)'); g.addColorStop(0.6, 'rgba(150,184,255,.004)'); g.addColorStop(1, 'rgba(160,190,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  }

  function drawTo(count) {
    var i, p, q;
    if (!sprite) { makeSprite(); }
    count = Math.min(points.length, Math.floor(count));
    ctx.lineCap = 'round'; ctx.strokeStyle = '#fff';
    for (i = drawn; i < count; i++) {
      p = points[i];
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(sprite, p[0] - 34, p[1] - 34, 68, 68);
      if (!p[2]) {
        q = points[i - 1];
        ctx.globalCompositeOperation = 'source-over';
        ctx.lineWidth = 4.8 + Math.sin(i / 46) * 0.8;         /* a hand never moves at quite the same speed */
        ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
      }
    }
    drawn = Math.max(drawn, count);
    p = points[Math.max(0, drawn - 1)];
    if (p) { spark.style.webkitTransform = spark.style.transform = 'translate3d(' + p[0] + 'px,' + p[1] + 'px,0)'; }
  }

  App.lightPaint = {
    /* part: 0 to 1. Used for testing, and to redraw at once if the iPad is turned. */
    show: function (text, part) { cancelAnimationFrame(frameId); layout(text); drawTo(points.length * part); spark.className = ''; },
    write: function (text, ms) {
      var start = null;
      cancelAnimationFrame(frameId);
      layout(text);
      spark.className = 'on';
      function frame(now) {
        if (start === null) { start = now; }
        var p = Math.min(1, (now - start) / ms);
        drawTo(points.length * (p < 0.5 ? p * (0.8 + 0.4 * p) : 1 - (1 - p) * (1.2 - 0.4 * (1 - p)))); /* eases in and out a little */
        if (p < 1) { frameId = requestAnimationFrame(frame); } else { spark.className = ''; }
      }
      frameId = requestAnimationFrame(frame);
    },
    clear: function () { cancelAnimationFrame(frameId); canvas.width = canvas.height = 1; points = []; drawn = 0; spark.className = ''; }
  };
}());
