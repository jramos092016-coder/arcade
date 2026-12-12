(function () {
  var el = document.getElementById("ssLoad");
  var bar = el && el.querySelector("i");
  var p = 10;
  var iv = setInterval(function () {
    p = Math.min(90, p + 15);
    if (bar) bar.style.width = p + "%";
  }, 120);
  window.addEventListener("load", function () {
    Portal.ready.then(function () {
      clearInterval(iv);
      if (bar) bar.style.width = "100%";
      setTimeout(function () {
        el.style.opacity = "0";
        setTimeout(function () {
          el.remove();
          if (window.onPortalReady) window.onPortalReady();
        }, 350);
      }, 200);
    });
  });
})();
