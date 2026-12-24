/* Things you might want to change. No API keys or usernames here: those go in the settings screen. */
window.App = {};
App.config = {
  message: {
    head: 'Merry Christmas Dad!',
    from: 'Noah Williams',
    /* lines under the name, fading in one after another; four is the most that fits */
    aka: ['The OG Dependent', 'Dependent #1 since day one', 'Your longest-running tax deduction', 'Still on the family plan']
  },
  /* photos: list as many as you like per car. A missing file is skipped;
     with none found, a covered car is drawn instead. */
  cars: [
    { id: 's2000', name: 'S2000', sub: 'Honda', photos: ['photos/s2k-hd.jpg'],
      cover: 'M90 285C86 240 100 216 150 206C250 190 350 186 420 175C460 138 500 112 560 108C622 105 670 132 712 166C790 168 860 176 895 196C916 215 915 255 910 285Z' },
    { id: 'type-r', name: 'Civic Type\u00a0R', sub: 'Honda FL5', photos: ['photos/fl5-hd.jpg'],
      cover: 'M90 285C84 230 100 202 160 186C230 168 290 162 335 150C390 104 450 78 540 74C660 70 740 92 800 126L858 110C884 106 898 116 892 136C912 162 916 230 908 285Z' },
    { id: 'nsx', name: 'NSX', sub: 'Acura / Honda NA1', photos: ['photos/Nsx-hd.jpg'],
      cover: 'M80 285C77 250 100 226 160 209C230 189 280 178 322 165C370 124 420 104 490 102C580 102 660 132 740 160C800 166 870 164 905 171C921 190 920 250 912 285Z' }
  ],
  songPollMs: 15000,
  lastPlayedMs: 20 * 60000, /* show a finished song as "Last played" for this long; 0 turns it off */
  weatherPollMs: 15 * 60000,
  carMs: 20000,
  pickMs: 60000, /* how long "Which car today?" stays on its answer */
  peekMs: 60000,
  hideControlsMs: 10000 /* buttons fade away after this long without a touch */
};
