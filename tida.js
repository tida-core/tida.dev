/* tida shared script: scroll reveal, sticky-nav state, active section link, hero pause.
   Used by the hub (sites/index.html) and every product page (sites/<slug>/). No dependencies. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasIO = "IntersectionObserver" in window;

  // Product pages carry no .reveal markup: tag section content here so the HTML stays untouched.
  document.querySelectorAll("body > .wrap > section").forEach(function (sec) {
    Array.prototype.forEach.call(sec.children, function (el) {
      if (/^(DIV|TABLE|PRE|OL)$/.test(el.tagName) && el.children.length > 1 && /grid|plans|price/.test(el.className)) {
        Array.prototype.forEach.call(el.children, function (k, i) { k.classList.add("reveal"); k.style.setProperty("--i", i); });
      } else {
        el.classList.add("reveal");
      }
    });
  });

  var reveals = document.querySelectorAll(".reveal");
  if (reduce || !hasIO) {
    reveals.forEach(function (el) { el.classList.add("in"); });
  } else {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); ro.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { ro.observe(el); });
  }

  // Sticky nav gets a hairline once the page scrolls
  var nav = document.getElementById("nav") || document.querySelector("body > .wrap > nav");
  if (nav) {
    var onScroll = function () { nav.classList.toggle("is-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // Active section link (hub nav)
  var links = {};
  document.querySelectorAll(".nav__links a").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
  var clear = function () { Object.keys(links).forEach(function (k) { links[k].removeAttribute("aria-current"); }); };
  if (hasIO && Object.keys(links).length) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        if (e.target.id === "top") { clear(); return; }
        var a = links[e.target.id];
        if (!a) return;
        clear();
        a.setAttribute("aria-current", "location");
        if (!reduce && window.innerWidth <= 720) a.scrollIntoView({ block: "nearest", inline: "nearest" });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    var top = document.getElementById("top");
    if (top) so.observe(top);
    Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) so.observe(s); });
  }

  // Pause the hub hero animation when it is off screen
  var hero = document.querySelector(".hero__visual");
  if (hero && hasIO && !reduce) {
    new IntersectionObserver(function (entries) {
      hero.classList.toggle("is-paused", !entries[0].isIntersecting);
    }).observe(hero);
  }
})();
