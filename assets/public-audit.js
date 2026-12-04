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
  function answer(kind, title, text) {
    var word = kind === "yes" ? (en ? "Yes" : "Sì") : kind === "no" ? "No" : (en ? "Not shown" : "Non risulta");
    return '<article class="card answer-card"><h3>' + esc(title) + '</h3><p class="yn ' + kind + '">' + word + '</p><p>' + esc(text) + "</p></article>";
  }
  var regions = {
    IT: en ? "Italy" : "Italia",
    PL: en ? "Poland" : "Polonia",
    DE: en ? "Germany" : "Germania",
    FR: en ? "France" : "Francia",
    ES: en ? "Spain" : "Spagna",
    GB: en ? "the United Kingdom" : "Regno Unito",
    US: en ? "the United States" : "Stati Uniti",
    anywhere: en ? "every country" : "tutti i paesi"
  };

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
    status.textContent = en ? "Checking whether the site exists and opens…" : "Controllo se il sito esiste e se si apre…";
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
      var place = regions[region] || region;
      var waText = en
        ? "Hi Stefano, I want a precise audit of " + bare + (brand ? " (" + brand + ")" : "") + ". The public check is not enough."
        : "Ciao Stefano, vorrei un audit preciso di " + bare + (brand ? " (" + brand + ")" : "") + ". Il controllo pubblico non basta.";
      var wa = "https://wa.me/393471988894?text=" + encodeURIComponent(waText);

      var title;
      if (dnsFail) title = en ? "The public directory did not answer." : "L’elenco pubblico dei domini non ha risposto.";
      else if (!resolves) title = en ? bare + " does not exist." : bare + " non esiste.";
      else if (!httpsHost) title = en ? "The name exists. The page did not open from here." : "Il nome esiste. La pagina, da qui, non si è aperta.";
      else title = en ? "The site exists and the page opens." : "Il sito esiste e la pagina si apre.";
      $("audit-verdict").textContent = title;
      $("audit-verdict-body").textContent = en
        ? "Read the three answers. That is everything this page can know without opening the site or the ad account. A yes does not mean Google ranks you, that an AI will cite you, or that the ads make money."
        : "Leggi le tre risposte. È tutto quello che questa pagina può sapere senza aprire il sito e senza entrare nell’account. Un sì non vuol dire che Google vi mette in alto, che un’AI vi cita, o che le campagne rendono.";

      $("audit-answers").innerHTML =
        answer(dnsFail ? "mid" : resolves ? "yes" : "no", en ? "Does the domain exist?" : "Il dominio esiste?",
          dnsFail
            ? (en ? "The public directory did not answer. Try again in a moment. The ad link below still works." : "L’elenco pubblico non ha risposto. Riprova tra un attimo. Il link agli annunci sotto funziona lo stesso.")
            : resolves
              ? (en ? "The name has a public address. It is not a typo, or at least not a dead name." : "Il nome ha un indirizzo pubblico. Non è un refuso, o almeno non è un nome morto.")
              : (en ? "No public address. Check the spelling, or the site is not online." : "Nessun indirizzo pubblico. Controlla se è scritto giusto, oppure il sito non è online.")) +
        answer(!httpsHost ? "no" : "yes", en ? "Does the page open?" : "La pagina si apre?",
          httpsHost
            ? (en ? "Something answered over HTTPS. I did not read the text: this page cannot open someone else’s site." : "Qualcosa ha risposto in HTTPS. Non ho letto i testi: da qui non si può aprire il sito di un altro.")
            : (en ? "No HTTPS answer from here. It may be down, or a firewall blocking this check. It is not proof the shop is dead." : "Nessuna risposta HTTPS da qui. Può essere spento, o un firewall che blocca questo controllo. Non è la prova che il negozio sia morto.")) +
        answer(mail ? "yes" : "mid", en ? "Is there a company mailbox?" : "C’è una mail aziendale?",
          mail
            ? (en ? "A mail server is published. I do not know if anyone reads it." : "C’è un server di posta. Non so se qualcuno la legge.")
            : (en ? "None showed up. Fine for a landing page. Odd for a shop." : "Non risulta. Va bene per una landing. Strano per un negozio."));

      $("audit-find").innerHTML =
        '<div class="card"><h3>' + (en ? "Where to look on Google" : "Dove guardare su Google") + "</h3>" +
        "<p>" + (en
          ? "I do not invent a ranking. These open the same Google anyone can use, already searched. Position, clicks and queries are not on this page."
          : "Non invento una posizione. Questi aprono lo stesso Google che può usare chiunque, già cercato. Posizione, click e query non stanno in questa pagina.") + "</p>" +
        '<div class="lens">' +
        '<a target="_blank" rel="noopener noreferrer" href="' + g(siteQ) + '">' + (en ? "Pages of this site" : "Pagine di questo sito") + "</a>" +
        '<a target="_blank" rel="noopener noreferrer" href="' + g(brandQ) + '">' + (en ? "The name on Google" : "Il nome su Google") + "</a>" +
        '<a target="_blank" rel="noopener noreferrer" href="' + pagespeed + '">' + (en ? "How fast the page is" : "Quanto è veloce la pagina") + "</a>" +
        '<a target="_blank" rel="noopener noreferrer" href="' + rich + '">' + (en ? "Whether Google reads the structured data" : "Se Google legge i dati strutturati") + "</a>" +
        "</div></div>";

      $("audit-score").textContent = dnsFail ? "\u2014" : String(points);
      $("audit-score-copy").textContent = dnsFail
        ? (en ? "No count: the directory did not answer. 40 would only measure the outside. Copy, schema, queries, spend and ROAS stay locked either way." : "Niente conteggio: l’elenco non ha risposto. 40 misurerebbe solo il fuori. Testi, schema, query, spesa e ROAS restano chiusi comunque.")
        : (en
          ? points + " out of 40. It counts these outside checks. It is not a grade from Google. The other 60 — copy, schema, queries, spend, ROAS — have no honest number without the account."
          : points + " su 40. Conta questi controlli esterni. Non è un voto di Google. Gli altri 60 — testi, schema, query, spesa, ROAS — non hanno un numero onesto senza l’account.");
      $("audit-bar-on").style.width = (dnsFail ? 0 : points) + "%";
      $("audit-bar-lock").style.width = "60%";

      $("audit-read").innerHTML =
        li(resolves ? "ok" : "bad", en ? "The name exists" : "Il nome esiste", resolves ? (en ? "Public DNS answers for " + bare + "." : "Il DNS pubblico risponde per " + bare + ".") : (en ? "No public address." : "Nessun indirizzo pubblico.")) +
        li(httpsHost ? "ok" : "bad", "HTTPS", httpsHost ? (en ? "Something answered at " + httpsHost + "." : "Qualcosa ha risposto su " + httpsHost + ".") : (en ? "No HTTPS answer from here." : "Nessuna risposta HTTPS da qui.")) +
        li(mail ? "ok" : "mid", en ? "Company mail" : "Posta aziendale", mail ? (en ? "MX records exist." : "Ci sono record MX.") : (en ? "No public MX." : "Nessun MX pubblico.")) +
        li(spf ? "ok" : "mid", "SPF", spf ? (en ? "A sender policy is published. It makes fake mail harder." : "C’è una policy di invio. Rende più difficile la posta falsa.") : (en ? "No SPF in the public records. Mail can still work." : "Nessun SPF nei registri pubblici. La posta può funzionare lo stesso.")) +
        li(dmarc ? "ok" : "mid", "DMARC", dmarc ? (en ? "DMARC is published. It tells other servers what to do with fake mail." : "DMARC è pubblicato. Dice agli altri server cosa fare della posta falsa.") : (en ? "No DMARC. Common, and invisible to customers." : "Niente DMARC. Frequente, e invisibile ai clienti.")) +
        li(gverify ? "ok" : "lock", en ? "Search Console proof" : "Prova Search Console", gverify ? (en ? "A Google site-verification record is public." : "Un record di verifica Google è pubblico.") : (en ? "Not visible from outside. Verification can live in a file or a tag." : "Non visibile da fuori. La verifica può stare in un file o in un tag."));

      var openAds = $("audit-ads-open");
      openAds.href = transparency;
      openAds.className = "btn btn-primary";
      openAds.textContent = en ? "See the ads of " + bare : "Vedi gli annunci di " + bare;
      openAds.onclick = function () {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(bare).catch(function () {});
      };
      var note = $("audit-ads-note");
      if (note) {
        note.textContent = en
          ? "Opens the public gallery for " + bare + " in " + place + ". If the search box is empty, paste: " + bare + " is already copied. If nothing appears, three causes look the same from outside: no ads, ads under another company name, or the ad points at a different domain."
          : "Apre la vetrina pubblica di " + bare + " in " + place + ". Se il campo è vuoto, incolla: " + bare + " è già copiato. Se non compare niente, da fuori le cause sono uguali: niente ads, ads a nome di un’altra società, o l’annuncio punta a un altro dominio.";
      }
      var live = $("audit-ads-live");
      if (live) {
        live.innerHTML =
          '<div class="card" style="margin-top:1rem"><h3>' + esc(en ? "How to read the card" : "Come si legge la scheda") + " · " + esc(bare) + "</h3>" +
          "<p>" + esc(en
            ? "Google does not allow this site to paste the ads in place. The orange button opens the real cards. On each card, read only this:"
            : "Google non permette di incollare gli annunci in questa pagina. Il pulsante arancione apre le schede vere. Su ogni scheda leggi solo questo:") + "</p>" +
          '<ul class="audit-list">' +
          "<li><span class=\"tag ok\">1</span><span><strong>" + (en ? "The picture or the text" : "La foto o il testo") + "</strong><br><span style=\"color:var(--text-muted,#a3a3a3)\">" + (en ? "That is the ad, as people can see it." : "È l’annuncio, come può vederlo la gente.") + "</span></span></li>" +
          "<li><span class=\"tag mid\">2</span><span><strong>" + (en ? "The name at the top" : "Il nome in alto") + "</strong><br><span style=\"color:var(--text-muted,#a3a3a3)\">" + (en ? "Who pays. It may not be the same as the domain." : "Chi paga. Può non coincidere con il dominio.") + "</span></span></li>" +
          "<li><span class=\"tag lock\">3</span><span><strong>" + (en ? "The dates" : "Le date") + "</strong><br><span style=\"color:var(--text-muted,#a3a3a3)\">" + (en ? "When it was seen. Not the spend, not the sales, not the ROAS." : "Quando è stato visto. Non la spesa, non le vendite, non il ROAS.") + "</span></span></li>" +
          "</ul></div>";
      }

      var book = $("audit-book");
      book.href = wa;
      var hidden = document.getElementById("audit-domain-field");
      if (hidden) hidden.value = bare + (brand ? " | " + brand : "") + " | region " + region;

      out.hidden = false;
      status.textContent = en ? "Done. The three answers are the result. The ads open below." : "Fatto. Le tre risposte sono il risultato. Gli annunci si aprono più sotto.";
      out.scrollIntoView({ behavior: "smooth", block: "start" });
    }).catch(function () {
      status.textContent = en ? "The check stopped. Try again in a moment." : "Il controllo si è fermato. Riprova tra un attimo.";
    }).then(function () {
      btn.disabled = false;
    });
  });
})();
