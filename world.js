// Speed round on the app's Classic World, simplified from the real rules (docs/STRADIO_GDD.md):
// - Every player claims one start territory with 4 troops; every other territory starts neutral with 2.
// - Each tick every owned territory gains a troop. Every fifth tick a complete continent pays its bonus
//   (the app's amounts) to its weakest territory.
// - An attack sends all troops but one and is fought as 50/50 duels until one side is gone.
// - Website shortcuts: you tap only the target (your strongest neighbouring territory attacks), and troops in
//   the hinterland march one step towards the front on every tick, for everybody.
// - Blitz: the round ends after a fixed number of ticks; whoever holds the most territories wins. Knocking out
//   every bot ends it early.
// Pure logic without the DOM, so tools/website/simulate.cjs can play thousands of rounds with it.
(function (root) {
  var YOU = 0, NEUTRAL = -1;

  function Engine(world, opts) {
    opts = opts || {};
    var rng = opts.rng || Math.random;
    var bots = opts.bots || 3;
    var botEvery = opts.botEvery || 2;       // bots act on every n-th tick
    var botRatio = opts.botRatio || 1.6;     // attack only with this edge
    var maxTicks = opts.ticks || 90;
    var T = world.t, C = world.c, N = T.length;
    var owner = new Array(N), troops = new Array(N);
    var tick = 0, started = false, over = false;

    function reset() {
      for (var i = 0; i < N; i++) { owner[i] = NEUTRAL; troops[i] = 2; }
      tick = 0; started = false; over = false;
    }

    // Breadth-first hop counts from a set of territories over the whole graph.
    function hops(from) {
      var d = new Array(N).fill(Infinity), q = from.slice();
      from.forEach(function (i) { d[i] = 0; });
      while (q.length) {
        var i = q.shift();
        T[i].adj.forEach(function (j) { if (d[j] === Infinity) { d[j] = d[i] + 1; q.push(j); } });
      }
      return d;
    }

    // You choose; each bot takes a free territory as far as possible from everybody else, in a new continent.
    function claim(i) {
      if (started) return null;
      owner[i] = YOU; troops[i] = 4;
      var taken = [i], used = [T[i].c];
      for (var b = 1; b <= bots; b++) {
        var d = hops(taken), best = [], top = -1;
        for (var j = 0; j < N; j++) {
          if (owner[j] !== NEUTRAL) continue;
          var score = Math.min(d[j], 4) * 10 + (used.indexOf(T[j].c) < 0 ? 5 : 0);
          if (score > top) { top = score; best = [j]; } else if (score === top) best.push(j);
        }
        var pick = best[Math.floor(rng() * best.length)];
        owner[pick] = b; troops[pick] = 4; taken.push(pick); used.push(T[pick].c);
      }
      started = true;
      return taken;
    }

    function fight(from, to) {
      var side = owner[from], a = troops[from] - 1, d = troops[to], was = owner[to];
      troops[from] = 1;
      while (a > 0 && d > 0) { if (rng() < 0.5) d--; else a--; }
      var won = d === 0;
      if (won) { owner[to] = side; troops[to] = a; } else troops[to] = d;
      return { type: "attack", side: side, from: from, to: to, won: won, was: was };
    }

    // Your move: tap a territory next to yours; the strongest neighbour of yours attacks it.
    function attack(i) {
      if (!started || over) return { type: "idle" };
      if (owner[i] === YOU) return { type: "own" };
      var from = -1;
      T[i].adj.forEach(function (j) { if (owner[j] === YOU && (from < 0 || troops[j] > troops[from])) from = j; });
      if (from < 0) return { type: "far" };
      if (troops[from] < 2) return { type: "wait", from: from };
      var ev = fight(from, i);
      finish();
      return ev;
    }

    function frontier(side, i) {
      return T[i].adj.some(function (j) { return owner[j] !== side; });
    }

    // Hinterland troops march one hop towards the nearest own border territory.
    function march() {
      var moves = [];
      for (var side = 0; side <= bots; side++) {
        var front = [];
        for (var i = 0; i < N; i++) if (owner[i] === side && frontier(side, i)) front.push(i);
        if (!front.length) continue;
        var d = new Array(N).fill(Infinity), q = front.slice();
        front.forEach(function (k) { d[k] = 0; });
        while (q.length) {
          var k = q.shift();
          T[k].adj.forEach(function (j) { if (owner[j] === side && d[j] === Infinity) { d[j] = d[k] + 1; q.push(j); } });
        }
        for (i = 0; i < N; i++) {
          if (owner[i] !== side || d[i] === 0 || d[i] === Infinity || troops[i] < 2) continue;
          var next = -1;
          T[i].adj.forEach(function (j) { if (owner[j] === side && d[j] === d[i] - 1 && (next < 0 || troops[j] < troops[next])) next = j; });
          if (next >= 0) moves.push([i, next, troops[i] - 1]);
        }
      }
      moves.forEach(function (m) { troops[m[0]] -= m[2]; troops[m[1]] = Math.min(99, troops[m[1]] + m[2]); });
      return moves;
    }

    function completes(side, i) {
      var c = C[T[i].c];
      return c.t.every(function (j) { return j === i || owner[j] === side; });
    }

    function botTurn(side) {
      var best = null;
      for (var i = 0; i < N; i++) {
        if (owner[i] !== side || troops[i] < 3) continue;
        T[i].adj.forEach(function (j) {
          if (owner[j] === side || troops[i] - 1 < botRatio * troops[j]) return;
          var score = 10 - troops[j] * 0.5 + (owner[j] === NEUTRAL ? 2 : 0) + (owner[j] === YOU ? 1.5 : 0) +
            (completes(side, j) ? 6 : 0) + rng();
          if (!best || score > best.score) best = { from: i, to: j, score: score };
        });
      }
      return best ? fight(best.from, best.to) : null;
    }

    // One tick of the clock: growth, continent bonus, marching, then the bots. Returns what happened.
    function step() {
      if (!started || over) return [];
      tick++;
      var events = [];
      for (var i = 0; i < N; i++) if (owner[i] !== NEUTRAL && troops[i] < 99) troops[i]++;
      if (tick % 5 === 0) {
        C.forEach(function (c, ci) {
          var side = owner[c.t[0]];
          if (side === NEUTRAL || !c.t.every(function (j) { return owner[j] === side; })) return;
          var weak = c.t.reduce(function (w, j) { return troops[j] < troops[w] ? j : w; }, c.t[0]);
          troops[weak] = Math.min(99, troops[weak] + c.bonus);
          events.push({ type: "bonus", side: side, c: ci, to: weak, n: c.bonus });
        });
      }
      march();
      if (tick % botEvery === 0) {
        for (var b = 1; b <= bots; b++) {
          var ev = botTurn(b);
          if (ev) events.push(ev);
        }
      }
      finish();
      return events;
    }

    function count(side) {
      var n = 0;
      for (var i = 0; i < N; i++) if (owner[i] === side) n++;
      return n;
    }

    function result() {
      var you = count(YOU), rivals = 0, lead = 0;
      for (var b = 1; b <= bots; b++) { var n = count(b); if (n) rivals++; lead = Math.max(lead, n); }
      if (!you) return "lose";
      if (!rivals) return "win";
      if (tick >= maxTicks) return you > lead ? "win" : "lose";
      return null;
    }

    function finish() { if (started && result()) over = true; }

    reset();
    return {
      reset: reset, claim: claim, attack: attack, step: step, count: count, result: result,
      owner: owner, troops: troops,
      get tick() { return tick; }, get started() { return started; }, get over() { return over; },
      maxTicks: maxTicks, bots: bots
    };
  }

  root.StradEngine = Engine;
})(typeof window !== "undefined" ? window : globalThis);
