(function () {
  "use strict";

  /* Click-to-load dla osadzonych filmów (np. layouts/shortcodes/facebook-reel.html).
     Do momentu kliknięcia strona nie łączy się z facebook.com. */
  document.addEventListener("click", function (event) {
    var btn = event.target.closest("button[data-embed-src]");
    if (!btn) return;

    var frame = btn.closest(".fb-reel__frame");
    if (!frame || frame.dataset.loaded === "true") return;

    var src = btn.getAttribute("data-embed-src");
    if (!src) return;

    var iframe = document.createElement("iframe");
    iframe.src = src;
    iframe.title = btn.getAttribute("data-embed-title") || "Osadzony film";
    iframe.setAttribute("frameborder", "0");
    iframe.setAttribute("scrolling", "no");
    iframe.setAttribute("allowfullscreen", "true");
    iframe.setAttribute("allow", "autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share");
    iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    iframe.setAttribute("loading", "lazy");

    var consent = frame.querySelector(".fb-reel__consent");
    if (consent) consent.parentNode.removeChild(consent);

    frame.appendChild(iframe);
    frame.dataset.loaded = "true";
  });
})();
