/* Progressive enhancement only: without this file the page reads the same,
   the gallery links open the image, and the forms post as plain HTML forms. */
(function () {
  "use strict";
  var doc = document;
  var $ = function (sel, root) { return (root || doc).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); };
  doc.documentElement.classList.add("js");

  /* ---- Header: hairline once the page moves, active section underlined ---- */
  var header = $(".site-header");
  var onScroll = function () { header.classList.toggle("scrolled", window.scrollY > 8); };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  var links = {};
  $$(".nav a").forEach(function (a) { links[a.hash.slice(1)] = a; });
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        links[entry.target.id].classList.toggle("is-active", entry.isIntersecting);
      });
    }, { rootMargin: "-45% 0px -54% 0px" });
    Object.keys(links).forEach(function (id) { var s = id && doc.getElementById(id); if (s) spy.observe(s); });
  }

  /* ---- Menu: a native modal dialog brings focus trap and Escape along ---- */
  var menu = $(".menu");
  var toggle = $(".nav-toggle");
  if (menu && toggle && menu.showModal) {
    toggle.addEventListener("click", function () { menu.showModal(); });
    $(".menu-close", menu).addEventListener("click", function () { menu.close(); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) menu.close(); });
    window.matchMedia("(min-width: 1021px)").addEventListener("change", function (e) { if (e.matches && menu.open) menu.close(); });
  }

  /* ---- Personal greeting: ?für=, ?fuer= or ?name= ---- */
  var greeting = $(".hero-greeting");
  if (greeting) {
    var params = new URLSearchParams(window.location.search);
    var guest = (params.get("für") || params.get("fuer") || params.get("name") || "").trim();
    if (guest && guest.length <= 30 && /^\p{L}[\p{L}\s'-]*$/u.test(guest)) {
      greeting.textContent = greeting.getAttribute("data-greeting-template")
        .replace("{name}", guest.charAt(0).toUpperCase() + guest.slice(1));
      greeting.hidden = false;
    }
  }

  /* ---- Gallery: fade in over the placeholder, then view large ---- */
  var items = $$(".gallery-item");
  items.forEach(function (item) {
    var img = $("img", item);
    var done = function () { img.classList.add("is-loaded"); };
    if (img.complete) done();
    else { img.addEventListener("load", done); img.addEventListener("error", done); }
  });

  if (items.length && window.HTMLDialogElement) {
    var viewer = doc.createElement("dialog");
    viewer.className = "viewer";
    viewer.setAttribute("aria-label", "Bildansicht");
    viewer.innerHTML =
      '<img alt="" />' +
      '<div class="viewer-bar">' +
      '<button type="button" data-step="-1" aria-label="Vorheriges Bild">←</button>' +
      '<p class="viewer-count" role="status"></p>' +
      '<button type="button" data-step="1" aria-label="Nächstes Bild">→</button>' +
      '<button type="button" data-close autofocus>Schließen</button>' +
      "</div>";
    doc.body.appendChild(viewer);
    var big = $("img", viewer);
    var current = 0;
    var show = function (index) {
      current = (index + items.length) % items.length;
      var source = $("img", items[current]);
      big.srcset = source.srcset;
      big.sizes = "100vw";
      big.src = items[current].href;
      big.alt = source.alt;
      $(".viewer-count", viewer).textContent = (current + 1) + " von " + items.length;
    };
    items.forEach(function (item, i) {
      item.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        show(i);
        viewer.showModal();
      });
    });
    viewer.addEventListener("click", function (e) {
      var step = e.target.closest("[data-step]");
      if (step) show(current + Number(step.getAttribute("data-step")));
      else viewer.close();
    });
    viewer.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") show(current - 1);
      if (e.key === "ArrowRight") show(current + 1);
    });
    var startX = null;
    viewer.addEventListener("touchstart", function (e) { startX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    viewer.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 45) { e.preventDefault(); show(current + (dx < 0 ? 1 : -1)); }
    });
    viewer.addEventListener("close", function () { items[current].focus(); });
  }

  /* ---- Copy buttons ---- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return Promise.reject();
  }
  function wireCopy(button, text) {
    var label = button.textContent;
    button.hidden = false;
    button.addEventListener("click", function () {
      copyText(text).then(
        function () { button.textContent = "Kopiert"; },
        function () { button.textContent = "Kopieren nicht möglich"; }
      ).then(function () { window.setTimeout(function () { button.textContent = label; }, 2500); });
    });
  }
  $$("[data-copy]").forEach(function (b) { wireCopy(b, b.getAttribute("data-copy")); });

  /* ---- Forms: shared validation and sending ---- */

  function clearError(control) {
    control.removeAttribute("aria-invalid");
    control.removeAttribute("aria-describedby");
    var old = doc.getElementById("fehler-" + control.name);
    if (old) old.remove();
  }
  function setError(control, message) {
    clearError(control);
    var p = doc.createElement("p");
    p.className = "error";
    p.id = "fehler-" + control.name;
    p.textContent = message;
    control.setAttribute("aria-invalid", "true");
    control.setAttribute("aria-describedby", p.id);
    if (control.type === "radio") control.closest(".choices").insertAdjacentElement("afterend", p);
    else control.closest(".field").appendChild(p);
  }
  // A corrected field loses its message while typing, not on leaving it:
  // otherwise the button jumps away under the pointer and the click is lost.
  doc.addEventListener("input", function (e) {
    var c = e.target;
    if (!c.name || !c.checkValidity || !c.checkValidity()) return;
    clearError(c.type === "radio" ? $('[name="' + c.name + '"]', c.form) : c);
  });
  var MESSAGES = {
    anlass: "Bitte auswählen, was am ehesten passt.",
    raum: "Bitte auswählen, was am ehesten passt.",
    zeitraum: "Bitte auswählen, was am ehesten passt.",
    ort: "Bitte Ort oder Postleitzahl angeben.",
    name: "Bitte den Namen angeben.",
    email: "Bitte eine gültige E-Mail-Adresse angeben, damit die Antwort ankommt."
  };
  function validate(root) {
    var first = null;
    var seen = {};
    $$("input, textarea", root).forEach(function (c) {
      if (!c.name || seen[c.name]) return;
      seen[c.name] = true;
      clearError(c);
      if (c.checkValidity()) return;
      setError(c, MESSAGES[c.name] || "Bitte diese Angabe prüfen.");
      first = first || c;
    });
    if (first) first.focus();
    return !first;
  }
  function values(form) {
    var out = {};
    new FormData(form).forEach(function (v, k) { if (String(v).trim()) out[k] = String(v).trim(); });
    return out;
  }
  // On a demo site the inquiry never leaves the browser: the trial admin
  // (/admin/?demo) reads it from here.
  function keepForDemo(data) {
    try {
      var list = JSON.parse(window.localStorage.getItem("demo-anfragen") || "[]");
      list.unshift(Object.assign({ art: "anfrage" }, data, { id: "demo" + Date.now(), ts: Date.now(), status: "neu" }));
      window.localStorage.setItem("demo-anfragen", JSON.stringify(list.slice(0, 20)));
    } catch (e) { /* private mode: the thank-you page still works */ }
    return Promise.resolve({ ok: true, status: 200 });
  }
  function send(data, demo) {
    if (demo) return keepForDemo(data);
    return fetch("/api/anfrage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.assign({ dauer: Math.round(performance.now()) }, data))
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) {
        return { ok: res.ok, status: res.status, error: body.error, field: body.field };
      });
    }, function () { return { ok: false, status: 0 }; });
  }

  // No working backend: hand the finished text to the visitor's mail program,
  // and always offer to copy it, since not every device has one set up.
  var LABELS = { name: "Name", email: "E-Mail", telefon: "Telefon", anlass: "Anlass", format: "Format", raum: "Raum", zeitraum: "Zeitraum", ort: "Ort", nachricht: "Nachricht" };
  function offerMail(form, status, data, subject) {
    var text = Object.keys(LABELS).filter(function (k) { return data[k]; })
      .map(function (k) { return LABELS[k] + ": " + data[k]; }).join("\n");
    var address = form.getAttribute("data-email");
    var href = "mailto:" + address + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(text);
    status.textContent = "";
    var p = doc.createElement("p");
    p.textContent = "Noch ein Schritt: Die Nachricht liegt fertig im Mailprogramm und muss dort nur abgeschickt werden. Falls sich nichts öffnet, den Text kopieren und an diese Adresse schicken: " + address;
    var open = doc.createElement("a");
    open.className = "btn btn-primary";
    open.href = href;
    open.textContent = "E-Mail öffnen";
    var copy = doc.createElement("button");
    copy.type = "button";
    copy.className = "btn btn-ghost";
    copy.textContent = "Text kopieren";
    wireCopy(copy, text);
    status.append(p, open, copy);
    window.location.href = href;
  }

  function submit(form, status, subject, onDone) {
    var button = $("[type=submit]", form);
    var data = values(form);
    button.disabled = true;
    status.textContent = "Wird gesendet …";
    send(data, form.hasAttribute("data-demo")).then(function (r) {
      button.disabled = false;
      status.textContent = "";
      if (r.ok) return onDone(data);
      var control = r.field && form.elements[r.field];
      if (control) { setError(control, r.error); control.focus(); return; }
      if (r.status === 429 || r.status === 400 || r.status === 413) { status.textContent = r.error || "Bitte die Angaben prüfen."; return; }
      offerMail(form, status, data, subject);
    });
  }

  /* ---- Studio waiting list ---- */
  var interest = $(".interest");
  if (interest) {
    interest.noValidate = true;
    interest.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate(interest)) return;
      var status = $(".form-status", interest);
      submit(interest, status, "Interesse am Studio", function (data) {
        $(".interest-row", interest).hidden = true;
        status.textContent = "Danke. " + data.ort + " ist notiert.";
      });
    });
  }

  /* ---- Inquiry in three steps ---- */
  var flow = $(".flow");
  if (flow) {
    var steps = $$("[data-step]", flow);
    var marks = $$(".progress li", flow);
    var at = 0;
    flow.noValidate = true;

    var format = new URLSearchParams(window.location.search).get("format");
    $$('[name="format"]', flow).forEach(function (r) { if (r.value === format) r.checked = true; });

    var go = function (index, opts) {
      at = index;
      steps.forEach(function (s, i) { s.classList.toggle("is-current", i === at); });
      marks.forEach(function (li, i) {
        li.className = i === at ? "is-current" : i < at ? "is-done" : "";
        var b = $("button", li);
        b.disabled = i >= at;
        if (i === at) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      });
      var v = values(flow);
      var summary = $(".flow-summary", flow);
      summary.textContent = [v.anlass, v.format, v.raum, v.zeitraum, v.ort].filter(Boolean).join(" · ");
      summary.hidden = at !== steps.length - 1;
      $(".form-status", flow).textContent = "";
      if (!opts || !opts.initial) {
        $("legend", steps[at]).focus({ preventScroll: true });
        if (flow.getBoundingClientRect().top < header.offsetHeight) flow.scrollIntoView({ block: "start" });
      }
      // Each step is a history entry, so the browser's back button goes one
      // step back instead of throwing the visitor off the page.
      if (opts && opts.push) window.history.pushState({ schritt: at }, "");
    };
    window.history.replaceState({ schritt: 0 }, "");
    go(0, { initial: true });
    window.addEventListener("popstate", function (e) { if (e.state && e.state.schritt != null) go(e.state.schritt); });

    flow.addEventListener("click", function (e) {
      if (e.target.closest("[data-next]")) { if (validate(steps[at])) go(at + 1, { push: true }); }
      else if (e.target.closest("[data-prev]")) window.history.back();
      else if (e.target.closest("[data-goto]")) window.history.go(Number(e.target.closest("[data-goto]").getAttribute("data-goto")) - at);
    });
    flow.addEventListener("submit", function (e) {
      e.preventDefault();
      // Enter in a text field submits the form; treat it as "Weiter" until the end.
      if (!validate(steps[at])) return;
      if (at < steps.length - 1) return go(at + 1, { push: true });
      submit(flow, $(".form-status", flow), flow.getAttribute("data-subject"), function () { window.location.assign("/danke"); });
    });
  }
})();
