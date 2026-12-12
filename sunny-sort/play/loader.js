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
      if (el && el.parentNode) el.remove();
      if (window.onPortalReady) window.onPortalReady();
    });
  });
})();
