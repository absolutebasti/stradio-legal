// Strad.io start page: language, header, reveal, download bar and the mini round.
// Without JavaScript the page stays complete in German (the mini board shows its starting position).
(function () {
  var d = document.documentElement;
  var hasIO = "IntersectionObserver" in window;
  var calm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (hasIO) d.classList.add("js");
  var APP_STORE = "https://apps.apple.com/app/id6773037986";
  var PLAY = "https://play.google.com/store/apps/details?id=de.torchtechnology.stradio";

  // ---------- Language: German is in the markup, English in data-en* attributes. ----------
  var lang = d.dataset.lang === "en" ? "en" : "de";
  function swap(el, attr, prop, save) {
    if (!el.hasAttribute(save)) el.setAttribute(save, prop === "html" ? el.innerHTML : el.getAttribute(prop));
    var v = el.getAttribute(lang === "en" ? attr : save);
    if (prop === "html") el.innerHTML = v; else el.setAttribute(prop, v);
  }
  function setLang(l, initial) {
    lang = l;
    d.dataset.lang = l;
    d.lang = l;
    if (!(initial && l === "de")) swapAll();
    document.querySelectorAll("[data-legal]").forEach(function (a) { a.href = "/" + a.dataset.legal + ".html#" + l; });
    document.querySelectorAll("[data-set-lang]").forEach(function (a) {
      if (a.dataset.setLang === l) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
    document.title = l === "en"
      ? "Strad.io: Territory War – real-time strategy for iPhone and Android"
      : "Strad.io: Weltherrschaft – Echtzeit-Strategie für iPhone und Android";
    if (game) game.relabel();
  }
  function swapAll() {
    document.querySelectorAll("[data-en]").forEach(function (el) { swap(el, "data-en", "html", "data-de"); });
    document.querySelectorAll("[data-en-alt]").forEach(function (el) { swap(el, "data-en-alt", "alt", "data-de-alt"); });
    document.querySelectorAll("[data-en-src]").forEach(function (el) { swap(el, "data-en-src", "src", "data-de-src"); });
    document.querySelectorAll("[data-en-aria]").forEach(function (el) { swap(el, "data-en-aria", "aria-label", "data-de-aria"); });
  }
  var game = null;
  try { setLang(lang, true); } finally { d.classList.remove("en-pending"); }
  document.querySelectorAll("[data-set-lang]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      try { localStorage.setItem("stradio-lang", a.dataset.setLang); } catch (err) {}
      setLang(a.dataset.setLang);
      history.replaceState(null, "", "#" + a.dataset.setLang);
    });
  });
  addEventListener("hashchange", function () {
    var h = location.hash.slice(1);
    if ((h === "de" || h === "en") && h !== lang) setLang(h);
  });

  // ---------- Header: store link for this device, border once scrolled. ----------
  var get = document.getElementById("head-get");
  if (get && d.dataset.dev === "ios") get.href = APP_STORE;
  if (get && d.dataset.dev === "android") get.href = PLAY;
  var header = document.querySelector(".header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-stuck", window.scrollY > 8); };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
  }

  if (hasIO) {
    // Fade blocks in once; reduced motion shows them at once (CSS keeps them visible).
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -12% 0px" });
    document.querySelectorAll(".reveal").forEach(function (el) { seen.observe(el); });

    // Phones: the download bar shows while no badge row is on screen.
    var onScreen = new Set();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) onScreen.add(e.target); else onScreen.delete(e.target); });
      d.classList.toggle("bar-on", onScreen.size === 0);
    });
    document.querySelectorAll(".badges").forEach(function (b) { io.observe(b); });
  }

  // ---------- Blitz round on the Classic World ----------
  // Rules live in world.js (StradEngine), the board in world-data.js and index.html (tools/website/world_board.py).
  // Tuned with tools/website/simulate.cjs (15.12.2026, 1000 rounds each): a player tapping about once per tick
  // wins ~99 % and often knocks out every bot before the clock runs out; one tap every 1.4 s wins ~90 %;
  // one every 2.5 s ~37 %.
  var TICK = 1000, TICKS = 90;
  var T = {
    de: {
      pick: "Tippe auf ein Gebiet: Dort startest du.",
      go: "Los! Tippe auf ein Gebiet neben deinem blauen, um es anzugreifen.",
      far: "Zu weit weg. Greif ein Gebiet direkt neben deinem an.",
      wait: "Zu wenig Truppen. Warte einen Takt.",
      own: "Das gehört schon dir. Tippe auf ein Nachbargebiet.",
      took: "{t} erobert!",
      held: "{t} hält stand. Sammle mehr Truppen.",
      lost: "{p} erobert {t}!",
      fended: "{t} wehrt {p} ab.",
      bonus: "Kontinent-Bonus: {c} +{n}",
      win: "Gewonnen!", lose: "Verloren!",
      world: "Alle Bots geschlagen. Die Welt gehört dir.",
      most: "Zeit um. Du hältst {n} von 38 Gebieten, mehr als jeder Bot.",
      behind: "Zeit um. {p} hält mehr Gebiete als du.",
      wiped: "Du wurdest überrannt.",
      after: "Runde vorbei. Nochmal?",
      names: ["Du", "Pink", "Lila", "Grün"],
      owner: ["dein Gebiet", "Gebiet von Pink", "Gebiet von Lila", "Gebiet von Grün"],
      free: "frei", troops: "Truppen"
    },
    en: {
      pick: "Tap a territory to start there.",
      go: "Go! Tap a territory next to your blue one to attack it.",
      far: "Too far. Attack a territory right next to yours.",
      wait: "Not enough troops. Wait a tick.",
      own: "That one’s yours already. Tap a neighbour.",
      took: "{t} taken!",
      held: "{t} holds. Gather more troops.",
      lost: "{p} takes {t}!",
      fended: "{t} fights off {p}.",
      bonus: "Continent bonus: {c} +{n}",
      win: "You win!", lose: "You lost!",
      world: "Every bot is beaten. The world is yours.",
      most: "Time’s up. You hold {n} of 38 territories, more than any bot.",
      behind: "Time’s up. {p} holds more territories than you.",
      wiped: "You were overrun.",
      after: "Round over. Again?",
      names: ["You", "Pink", "Purple", "Green"],
      owner: ["your territory", "Pink’s territory", "Purple’s territory", "Green’s territory"],
      free: "free", troops: "troops"
    }
  };

  function MiniRound(root, W) {
    var svg = root.querySelector(".world");
    var map = root.querySelector("#map");
    var scroller = root.querySelector("#scroller");
    var swipe = root.querySelector("#swipe");
    var hint = root.querySelector("#hint");
    var clock = root.querySelector("#clock");
    var end = root.querySelector("#end");
    var endTitle = root.querySelector("#end-title"), endText = root.querySelector("#end-text");
    var fx = svg.querySelector(".fx");
    var lands = Array.prototype.slice.call(svg.querySelectorAll(".t"));
    var marks = Array.prototype.slice.call(svg.querySelectorAll(".m"));
    var nums = marks.map(function (m) { return m.querySelector(".n"); });
    var chips = Array.prototype.slice.call(root.querySelectorAll(".score [data-p]"));
    var N = W.t.length, NS = "http://www.w3.org/2000/svg";
    var game = StradEngine(W, { bots: 3, botEvery: 3, botRatio: 1.6, ticks: TICKS });
    var timer = null, visible = true, cur = 0, msg = ["pick", {}], outcome = null;
    map.style.setProperty("--tick", TICK + "ms");

    function fill(key, args) {
      return T[lang][key].replace(/\{(\w)\}/g, function (_, k) {
        var v = args[k];
        if (k === "t") return W.t[v][lang];
        if (k === "c") return W.c[v][lang];
        if (k === "p") return T[lang].names[v];
        return v;
      });
    }
    function say(key, args) { msg = [key, args || {}]; hint.textContent = fill(key, msg[1]); }

    function draw() {
      var own = game.owner, n = game.troops;
      for (var i = 0; i < N; i++) {
        var o = own[i], cls = o < 0 ? "o-n" : "o-" + o;
        var target = game.started && !game.over && o !== 0 && W.t[i].adj.some(function (j) { return own[j] === 0; });
        lands[i].setAttribute("class", "t k-" + W.c[W.t[i].c].id + " " + cls);
        marks[i].setAttribute("class", "m " + cls + (target ? " tg" : "") + (marks[i].classList.contains("hit") ? " hit" : ""));
        if (nums[i].textContent !== String(n[i])) nums[i].textContent = n[i];
        marks[i].setAttribute("aria-label", W.t[i][lang] + ": " + (o < 0 ? T[lang].free : T[lang].owner[o]) + ", " + n[i] + " " + T[lang].troops);
      }
      chips.forEach(function (c, p) {
        c.querySelector("b").textContent = game.count(p);
        c.classList.toggle("out", game.started && game.count(p) === 0);
      });
      var left = Math.max(0, TICKS - game.tick);
      clock.textContent = Math.floor(left / 60) + ":" + ("0" + (left % 60)).slice(-2);
      clock.classList.toggle("low", game.started && left <= 15);
    }

    function bump(i) {
      if (calm) return;
      var m = marks[i];
      m.classList.remove("hit");
      void m.getBoundingClientRect();
      m.classList.add("hit");
      setTimeout(function () { m.classList.remove("hit"); }, 460);
    }
    function shot(from, to, side) {
      var a = W.t[from], b = W.t[to];
      var dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy) || 1, k = 27 / len;
      var line = document.createElementNS(NS, "line");
      line.setAttribute("x1", a.x + dx * k); line.setAttribute("y1", a.y + dy * k);
      line.setAttribute("x2", b.x - dx * k); line.setAttribute("y2", b.y - dy * k);
      line.setAttribute("class", "shot s-" + side);
      var l = Math.max(1, len - 54);
      line.style.strokeDasharray = l + " " + l;
      line.style.setProperty("--len", l);
      fx.appendChild(line);
      setTimeout(function () { line.remove(); }, 600);
    }
    function plus(i, n) {
      var t = document.createElementNS(NS, "text");
      t.setAttribute("class", "plus");
      t.setAttribute("x", W.t[i].x); t.setAttribute("y", W.t[i].y - 34);
      t.textContent = "+" + n;
      fx.appendChild(t);
      setTimeout(function () { t.remove(); }, 1350);
    }

    function show(ev) {
      if (ev.type === "attack") {
        shot(ev.from, ev.to, ev.side);
        bump(ev.to);
        if (ev.side === 0) say(ev.won ? "took" : "held", { t: ev.to });
        else if (ev.was === 0) say(ev.won ? "lost" : "fended", { t: ev.to, p: ev.side });
      } else if (ev.type === "bonus") {
        plus(ev.to, ev.n);
        bump(ev.to);
        if (ev.side === 0) say("bonus", { c: ev.c, n: ev.n });
      }
    }

    function act(i) {
      if (game.over) return;
      if (!game.started) {
        game.claim(i);
        game.owner.forEach(function (o, j) { if (o >= 0) bump(j); });
        say("go");
        centre(i, true);
        draw();
        run();
        return;
      }
      var ev = game.attack(i);
      if (ev.type === "attack") show(ev); else if (ev.type !== "idle") say(ev.type);
      draw();
      check();
    }

    function tick() {
      game.step().forEach(show);
      draw();
      check();
    }

    function check() {
      if (!game.over || outcome) return;
      stop();
      outcome = game.result();
      endTitle.textContent = T[lang][outcome];
      relabelEnd();
      say("after");
      end.hidden = false;
      draw();
      var again = root.querySelector("#again");
      if (again) again.focus({ preventScroll: true });
    }
    function relabelEnd() {
      if (!outcome) return;
      var you = game.count(0), lead = 1;
      for (var b = 2; b <= 3; b++) if (game.count(b) > game.count(lead)) lead = b;
      var key = !you ? "wiped" : outcome === "win" ? (game.tick < TICKS ? "world" : "most") : "behind";
      endText.textContent = fill(key, { n: you, p: lead });
    }

    function run() {
      if (timer || !game.started || game.over || !visible || document.hidden) return;
      timer = setInterval(tick, TICK);
      map.classList.add("running");
    }
    function stop() {
      if (timer) clearInterval(timer);
      timer = null;
      map.classList.remove("running");
    }

    // Phones see part of the world and swipe; centre on a territory.
    function centre(i, smooth) {
      var w = scroller.scrollWidth, v = W.view;
      if (w <= scroller.clientWidth + 1) return;
      var x = (W.t[i].x - v[0]) / v[2] * w - scroller.clientWidth / 2;
      if (smooth && !calm && scroller.scrollTo) scroller.scrollTo({ left: x, behavior: "smooth" });
      else scroller.scrollLeft = x;
    }
    function swipeHint() { map.classList.toggle("no-swipe", scroller.scrollWidth <= scroller.clientWidth + 1); }
    scroller.addEventListener("scroll", function () { swipe.classList.add("gone"); }, { passive: true });
    addEventListener("resize", swipeHint);

    // Taps: a territory or its badge; a tap on open sea goes to the nearest badge within reach.
    function pick(e) {
      var el = e.target.closest ? e.target.closest("[data-i]") : null;
      if (el) return +el.getAttribute("data-i");
      var m = svg.getScreenCTM();
      if (!m || !svg.createSVGPoint) return -1;
      var pt = svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      pt = pt.matrixTransform(m.inverse());
      var best = -1, bd = 46 * 46;
      W.t.forEach(function (t, i) {
        var d = (t.x - pt.x) * (t.x - pt.x) + (t.y - pt.y) * (t.y - pt.y);
        if (d < bd) { bd = d; best = i; }
      });
      return best;
    }
    svg.addEventListener("click", function (e) {
      var i = pick(e);
      if (i < 0) return;
      focusOn(i, false);
      act(i);
    });

    // Keyboard: one tab stop for the board, arrow keys move between territories, Enter or Space acts.
    function focusOn(i, move) {
      marks[cur].setAttribute("tabindex", "-1");
      cur = i;
      marks[cur].setAttribute("tabindex", "0");
      if (move) { marks[cur].focus({ preventScroll: true }); centre(cur, false); }
    }
    var DIRS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
    svg.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(cur); return; }
      var dir = DIRS[e.key];
      if (!dir) return;
      e.preventDefault();
      var a = W.t[cur], best = -1, bs = Infinity;
      W.t.forEach(function (t, i) {
        var dx = t.x - a.x, dy = t.y - a.y, along = dx * dir[0] + dy * dir[1];
        if (i === cur || along <= 0) return;
        var across = Math.abs(dx * dir[1] - dy * dir[0]), score = along + across * 2.5;
        if (score < bs) { bs = score; best = i; }
      });
      if (best >= 0) focusOn(best, true);
    });

    function reset() {
      stop();
      game.reset();
      outcome = null;
      end.hidden = true;
      say("pick");
      draw();
    }
    root.querySelector("#again").addEventListener("click", reset);
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else run(); });
    if (hasIO) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) run(); else stop();
      }, { threshold: 0.2 }).observe(map);
    }
    focusOn(W.t.findIndex ? Math.max(0, W.t.findIndex(function (t) { return t.id === "eu_west_europe"; })) : 0, false);
    reset();
    swipeHint();
    centre(cur, false);
    return {
      relabel: function () {
        say(msg[0], msg[1]);
        if (outcome) { endTitle.textContent = T[lang][outcome]; relabelEnd(); }
        draw();
      }
    };
  }
  var gameRoot = document.getElementById("game");
  if (gameRoot && window.STRAD_WORLD && window.StradEngine) game = MiniRound(gameRoot, window.STRAD_WORLD);
})();
