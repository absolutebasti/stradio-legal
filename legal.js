// Legal and help pages: one language at a time, the same switch as the start page, store button per device.
// The head script has already picked the language (#de/#en from the app, then ?lang=, then the last choice,
// then the browser). Without JavaScript both languages stay on the page, German first.
(function () {
  var d = document.documentElement;
  var KEY = "stradio-lang";
  var STORE = { ios: "https://apps.apple.com/app/id6773037986", android: "https://play.google.com/store/apps/details?id=de.torchtechnology.stradio" };
  var titles = { de: document.title, en: d.getAttribute("data-title-en") || document.title };

  function swap(el, attr, prop, save, lang) {
    if (!el.hasAttribute(save)) el.setAttribute(save, prop === "html" ? el.innerHTML : el.getAttribute(prop));
    var v = el.getAttribute(lang === "en" ? attr : save);
    if (prop === "html") el.innerHTML = v; else el.setAttribute(prop, v);
  }
  function setLang(l) {
    d.dataset.lang = l;
    d.lang = l;
    document.title = titles[l];
    document.querySelectorAll("[data-en]").forEach(function (el) { swap(el, "data-en", "html", "data-de", l); });
    document.querySelectorAll("[data-en-aria]").forEach(function (el) { swap(el, "data-en-aria", "aria-label", "data-de-aria", l); });
    document.querySelectorAll("[data-legal]").forEach(function (a) { a.href = "/" + a.dataset.legal + ".html#" + l; });
    document.querySelectorAll("[data-set-lang]").forEach(function (a) {
      if (a.dataset.setLang === l) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  }
  setLang(d.dataset.lang === "en" ? "en" : "de");

  document.querySelectorAll("[data-set-lang]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var l = a.dataset.setLang;
      try { localStorage.setItem(KEY, l); } catch (err) {}
      setLang(l);
      history.replaceState(null, "", location.pathname + "#" + l);
      scrollTo(0, 0);
    });
  });
  addEventListener("hashchange", function () {
    var h = location.hash.slice(1);
    if (h === "de" || h === "en") setLang(h);
  });

  var get = document.getElementById("head-get");
  if (get && STORE[d.dataset.dev]) get.href = STORE[d.dataset.dev];

  var header = document.querySelector(".header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-stuck", window.scrollY > 8); };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
  }
})();
