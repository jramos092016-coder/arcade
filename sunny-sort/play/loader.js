(function () {
  var el = document.getElementById("ssLoad"), bar = el && el.querySelector("i"), p = 12;
  var iv = setInterval(function () {
    p = Math.min(90, p + 14);
    if (bar) bar.style.width = p + "%";
  }, 90);
  window.addEventListener("load", function () {
    var fonts = (document.fonts && document.fonts.ready) || Promise.resolve();
    var strings = window.SS_STRINGS_READY || Promise.resolve();
    Promise.all([window.Portal ? Portal.ready : Promise.resolve(), fonts, strings]).then(function () {
      clearInterval(iv);
      if (bar) bar.style.width = "100%";
      var reduce = document.documentElement.classList.contains("reduce");
      setTimeout(function () {
        if (!el) return;
        /* Remove it in one step. A fade on a busy slow load left the splash text showing through the Play button. */
        el.style.transition = "none";
        el.style.display = "none";
        if (el.parentNode) el.remove();
        if (window.onPortalReady) window.onPortalReady();
      }, reduce ? 0 : 160);
    });
  });
})();
