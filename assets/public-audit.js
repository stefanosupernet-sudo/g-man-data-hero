(function () {
  var root = document.getElementById("public-audit");
  if (!root) return;
  var en = root.getAttribute("data-lang") === "en";
  var form = document.getElementById("audit-form");
  var out = document.getElementById("audit-out");
  var status = document.getElementById("audit-status");
  var btn = document.getElementById("audit-go");

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      if (c === "&") return "&amp;";
      if (c === "<") return "&lt;";
      if (c === ">") return "&gt;";
      if (c === '"') return "&quot;";
      return "&#39;";
    });
  }
  function hostOf(raw) {
    var s = String(raw || "").trim();
    if (!s) return "";
    if (!/^https?:\/\//i.test(s)) s = "https://" + s;
    try {
      var h = new URL(s).hostname.toLowerCase().replace(/\.$/, "");
      if (!h || h.indexOf(".") < 1) return "";
      if (h === "localhost" || /^(?:\d{1,3}\.){3}\d{1,3}$/.test(h)) return "";
      return h;
    } catch (e) {
      return "";
    }
  }
  function dns(name, type) {
    return fetch("https://dns.google/resolve?name=" + encodeURIComponent(name) + "&type=" + type, { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("dns");
        return r.json();
      });
  }
  function txtOf(j) {
    var list = j && j.Status === 0 && j.Answer ? j.Answer : [];
    return list.map(function (a) { return String(a.data || "").replace(/^"|"$/g, ""); }).join(" ");
  }
  function hasAnswer(j) {
    return !!(j && j.Status === 0 && j.Answer && j.Answer.length);
  }
  function httpsUp(host) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 7000);
    return fetch("https://" + host + "/", { mode: "no-cors", cache: "no-store", signal: ctrl.signal })
      .then(function () { return true; })
      .catch(function () { return false; })
      .then(function (ok) { clearTimeout(timer); return ok; });
  }
  function li(state, title, detail) {
    var label = state === "ok" ? "OK" : state === "bad" ? "NO" : state === "mid" ? (en ? "PARTIAL" : "PARZIALE") : (en ? "CLOSED" : "CHIUSO");
    return '<li><span class="tag ' + state + '">' + label + '</span><span><strong>' + esc(title) + '</strong><br><span style="color:var(--text-muted,#a3a3a3)">' + esc(detail) + "</span></span></li>";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var host = hostOf($("audit-url").value);
    var brand = String($("audit-brand").value || "").trim().slice(0, 80);
    var region = $("audit-region").value || "IT";
    if (!host) {
      status.textContent = en ? "Enter a public domain, like shop.com." : "Inserisci un dominio pubblico, per esempio negozio.it.";
      return;
    }
    btn.disabled = true;
    status.textContent = en ? "Reading only what is public\u2026" : "Leggo solo ci\u00f2 che \u00e8 pubblico\u2026";
    var bare = host.replace(/^www\./, "");
    Promise.all([
      dns(bare, "A").catch(function () { return null; }),
      dns(bare, "AAAA").catch(function () { return null; }),
      dns(bare, "NS").catch(function () { return null; }),
      dns(bare, "MX").catch(function () { return null; }),
      dns(bare, "TXT").catch(function () { return null; }),
      dns("_dmarc." + bare, "TXT").catch(function () { return null; }),
      httpsUp(host).then(function (ok) { return ok ? host : httpsUp(bare === host ? "www." + bare : bare).then(function (ok2) { return ok2 ? (bare === host ? "www." + bare : bare) : ""; }); })
    ]).then(function (res) {
      var A = res[0], AAAA = res[1], NS = res[2], MX = res[3], TXT = res[4], DMARC = res[5], httpsHost = res[6];
      var dnsFail = !A && !NS;
      var resolves = hasAnswer(A) || hasAnswer(AAAA) || hasAnswer(NS);
      var mail = hasAnswer(MX);
      var txt = txtOf(TXT);
      var spf = /v=spf1/i.test(txt);
      var dmarc = /v=DMARC1/i.test(txtOf(DMARC));
      var gverify = /google-site-verification/i.test(txt);
      var points = 0;
      if (resolves) points += 10;
      if (httpsHost) points += 10;
      if (mail) points += 6;
      if (spf) points += 7;
      if (dmarc) points += 7;
      var hl = en ? "en" : "it";
      var siteQ = "site:" + bare;
      var brandQ = brand ? '"' + brand + '"' : bare;
      var origin = "https://" + (httpsHost || bare) + "/";
      var g = function (q) { return "https://www.google.com/search?hl=" + hl + "&q=" + encodeURIComponent(q); };
      var transparency = "https://adstransparency.google.com/?region=" + encodeURIComponent(region) + "&domain=" + encodeURIComponent(bare);
      var pagespeed = "https://pagespeed.web.dev/analysis?url=" + encodeURIComponent(origin);
      var rich = "https://search.google.com/test/rich-results?url=" + encodeURIComponent(origin);
      var waText = en
        ? "Hi Stefano, I want a precise audit of " + bare + (brand ? " (" + brand + ")" : "") + ". The public check is not enough."
        : "Ciao Stefano, vorrei un audit preciso di " + bare + (brand ? " (" + brand + ")" : "") + ". Il controllo pubblico non basta.";
      var wa = "https://wa.me/393471988894?text=" + encodeURIComponent(waText);

      $("audit-score").textContent = dnsFail ? "\u2014" : String(points);
      $("audit-score-copy").textContent = dnsFail
        ? (en ? "Public DNS did not answer. The doors below still open: Google and the Ads Transparency Center do not need this check." : "Il DNS pubblico non ha risposto. Le porte sotto si aprono lo stesso: Google e il Centro Trasparenza non dipendono da questo controllo.")
        : (en
          ? points + " out of 40 public points. The other 60 \u2014 copy, schema, FAQ, queries, spend, ROAS \u2014 stay inside the site and the ad account."
          : points + " su 40 punti pubblici. Gli altri 60 \u2014 testi, schema, FAQ, query, spesa, ROAS \u2014 restano dentro il sito e dentro l\u2019account.");
      $("audit-bar-on").style.width = (dnsFail ? 0 : points) + "%";
      $("audit-bar-lock").style.width = "60%";

      $("audit-read").innerHTML =
        li(resolves ? "ok" : "bad", en ? "The name exists" : "Il nome esiste", resolves ? (en ? "Public DNS answers for " + bare + "." : "Il DNS pubblico risponde per " + bare + ".") : (en ? "No public address. Typo, or the site is not online." : "Nessun indirizzo pubblico. Errore di battitura, oppure il sito non \u00e8 online.")) +
        li(httpsHost ? "ok" : "bad", "HTTPS", httpsHost ? (en ? "Something answered at " + httpsHost + ". We did not read the page." : "Qualcosa ha risposto su " + httpsHost + ". Non abbiamo letto la pagina.") : (en ? "No HTTPS answer from here. It can be a firewall, not a dead site." : "Nessuna risposta HTTPS da qui. Pu\u00f2 essere un firewall, non un sito morto.")) +
        li(mail ? "ok" : "mid", en ? "Company mail" : "Posta aziendale", mail ? (en ? "MX records exist. A sign there is an organisation, not proof of SEO." : "Ci sono record MX. Segno che c\u2019\u00e8 un\u2019organizzazione, non una prova SEO.") : (en ? "No public MX. Fine for a landing page, odd for a shop." : "Nessun MX pubblico. Va bene per una landing, strano per un negozio.")) +
        li(spf ? "ok" : "mid", "SPF", spf ? (en ? "A sender policy is published." : "C\u2019\u00e8 una policy di invio.") : (en ? "No SPF in public TXT. Mail can still work." : "Nessun SPF nei TXT pubblici. La posta pu\u00f2 funzionare lo stesso.")) +
        li(dmarc ? "ok" : "mid", "DMARC", dmarc ? (en ? "DMARC is published." : "DMARC \u00e8 pubblicato.") : (en ? "No DMARC. Common, and invisible to customers." : "Niente DMARC. Frequente, e invisibile ai clienti.")) +
        li(gverify ? "ok" : "lock", en ? "Search Console proof" : "Prova Search Console", gverify ? (en ? "A Google site-verification TXT is public." : "Un TXT di verifica Google \u00e8 pubblico.") : (en ? "Not visible from outside. Verification can live in a file or a tag." : "Non visibile da fuori. La verifica pu\u00f2 stare in un file o in un tag."));

      $("audit-find").innerHTML =
        "<h3>02 \u00b7 " + (en ? "Can Google find you?" : "Google ti trova?") + "</h3>" +
        '<p style="color:var(--text-muted,#a3a3a3)">' + (en
          ? "We do not invent rankings. These open the same Google anyone can use. Position, clicks and queries are not on this page."
          : "Non inventiamo posizioni. Questi link aprono lo stesso Google che pu\u00f2 usare chiunque. Posizione, click e query non stanno in questa pagina.") + "</p>" +
        '<div class="lens">' +
        '<a target="_blank" rel="noopener noreferrer" href="' + g(siteQ) + '">' + (en ? "Pages Google has" : "Pagine che Google ha") + "</a>" +
        '<a target="_blank" rel="noopener noreferrer" href="' + g(brandQ) + '">' + (en ? "Brand on Google" : "Il brand su Google") + "</a>" +
        '<a target="_blank" rel="noopener noreferrer" href="' + pagespeed + '">PageSpeed</a>' +
        '<a target="_blank" rel="noopener noreferrer" href="' + rich + '">' + (en ? "Rich results" : "Risultati multimediali") + "</a>" +
        "</div>";

      var formats = en
        ? [
          ["Search", "Text ads on Google search.", "Not here: queries, CPC, impression share."],
          ["Shopping", "Product creatives, if a feed is live.", "Not here: which SKUs burn budget."],
          ["YouTube", "Video ads tied to this advertiser.", "Not here: views that never bought."],
          ["Display / Demand Gen", "Image ads around the web.", "Not here: whether they only spend."],
          ["Performance Max", "Often mixed into the same library.", "Not here: which asset really won."]
        ]
        : [
          ["Search", "Annunci di testo sulla ricerca Google.", "Non qui: query, CPC, impression share."],
          ["Shopping", "Creativit\u00e0 prodotto, se il feed \u00e8 vivo.", "Non qui: quali SKU bruciano budget."],
          ["YouTube", "Video legati a questo inserzionista.", "Non qui: le view che non comprano."],
          ["Display / Demand Gen", "Annunci illustrati nel resto del web.", "Non qui: se servono solo a spendere."],
          ["Performance Max", "Spesso mescolata nella stessa libreria.", "Non qui: quale asset ha vinto davvero."]
        ];
      $("audit-ads-cards").innerHTML = formats.map(function (f) {
        return '<article class="ad-card"><h3>' + esc(f[0]) + "</h3><p>" + esc(f[1]) + '</p><p class="miss">' + esc(f[2]) + "</p></article>";
      }).join("");
      var openAds = $("audit-ads-open");
      openAds.href = transparency;
      openAds.onclick = function () {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(bare).catch(function () {});
      };

      var book = $("audit-book");
      book.href = wa;
      var hidden = document.getElementById("audit-domain-field");
      if (hidden) hidden.value = bare + (brand ? " | " + brand : "") + " | region " + region;

      out.hidden = false;
      status.textContent = en ? "Done. This is the glass. The engine is not." : "Fatto. Questo \u00e8 il vetro. Il motore no.";
      out.scrollIntoView({ behavior: "smooth", block: "start" });
    }).catch(function () {
      status.textContent = en ? "The check stopped. Try again in a moment." : "Il controllo si \u00e8 fermato. Riprova tra un attimo.";
    }).then(function () {
      btn.disabled = false;
    });
  });
})();
