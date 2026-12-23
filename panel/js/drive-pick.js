/* DZRT - AJA 1.0.2 */
(function (root) {
  function natural(a, b) { return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' }); }
  function cost(d, need) {
    if (!need) return 0.5;
    var x = d - need;
    return x >= -1.2 ? Math.abs(x) : 3 * Math.abs(x);
  }
  function pick(durs, need) {
    var n = durs.length, k = need.length;
    if (!k || n < k) return null;
    if (n === k) return need.map(function (_, i) { return i; });
    var INF = 1e9, best = [], from = [];
    for (var i = 0; i <= k; i++) { best.push([]); from.push([]); for (var j = 0; j <= n; j++) { best[i].push(i ? INF : 0); from[i].push(-1); } }
    for (i = 1; i <= k; i++) for (j = i; j <= n; j++) {
      var take = best[i - 1][j - 1] + cost(durs[j - 1], need[i - 1]), skip = best[i][j - 1];
      if (take < skip - 1e-9 || best[i][j - 1] >= INF) { best[i][j] = take; from[i][j] = 1; } else { best[i][j] = skip; from[i][j] = 0; }
    }
    var out = [], ii = k, jj = n;
    while (ii > 0) { if (from[ii][jj] === 1) { out.unshift(jj - 1); ii--; } jj--; }
    return out;
  }
  function needOf(link) {
    if (!link || link.whole || !link.ranges || !link.ranges.length) return 0;
    return Math.max.apply(null, link.ranges.map(function (r) { return +r.out || 0; }));
  }
  var api = { pick: pick, needOf: needOf, natural: natural };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AJDrivePick = api;
})(typeof window !== 'undefined' ? window : this);
