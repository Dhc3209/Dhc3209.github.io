/**
 * CPR GA4 click tracking — phone taps (tel:), text taps (sms:), and email links (mailto:).
 * tel: taps also fire Meta Pixel 'Contact' when fbq is loaded.
 * Lead form submits fire generate_lead (with form_name) from their own scripts on success.
 * 2026-09-28: added sms_click; email_click also recognizes Cloudflare email-protection links.
 * 2026-12-07: one delegated capture listener; tel/sms/mailto clicks briefly hold
 * navigation (event_callback + 200ms timeout, transport beacon) so phone_call_click
 * can flush when gtag.js is still loading or the dialer unloads the page.
 */
(function () {
  "use strict";
  if (window.__cprTrackBound) return;
  window.__cprTrackBound = true;

  document.addEventListener(
    "click",
    function (e) {
      try {
        if (e.defaultPrevented) return;
        if (e.button != null && e.button !== 0) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

        var t = e.target;
        var a = t && t.closest ? t.closest("a[href]") : null;
        if (!a) return;
        if (a.target && a.target !== "" && a.target !== "_self") return;

        var href = a.getAttribute("href") || "";
        var low = href.toLowerCase();
        var isTel = low.indexOf("tel:") === 0;
        var isSms = low.indexOf("sms:") === 0;
        var isMail =
          low.indexOf("mailto:") === 0 ||
          low.indexOf("/cdn-cgi/l/email-protection") === 0;
        if (!isTel && !isSms && !isMail) return;

        if (isTel && typeof fbq === "function") {
          fbq("track", "Contact");
        }

        var common = {
          send_to: "G-5QCZSNXX0B",
          link_url: href.split("?")[0],
          page_path: location.pathname,
          link_text: (a.textContent || "").trim().slice(0, 60),
          transport_type: "beacon"
        };
        if (isMail && low.indexOf("mailto:") !== 0) {
          common.link_url = "mailto:(cloudflare-protected)";
        }

        var eventName = isTel ? "phone_call_click" : isSms ? "sms_click" : "email_click";

        var go = (function () {
          var done = false;
          return function () {
            if (done) return;
            done = true;
            window.location.href = href;
          };
        })();

        if (typeof gtag === "function") {
          e.preventDefault();
          common.event_callback = go;
          common.event_timeout = 200;
          gtag("event", eventName, common);
          setTimeout(go, 200);
        } else if (window.dataLayer && typeof window.dataLayer.push === "function") {
          e.preventDefault();
          window.dataLayer.push(["event", eventName, common]);
          setTimeout(go, 200);
        }
      } catch (err) {}
    },
    true
  );
})();
