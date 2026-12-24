/**
 * G-Man FAQ Chatbot
 * Knowledge source: /blog/faq-google-ads-analytics-tracking/ (100 FAQ)
 */
(function () {
  "use strict";

  var KB = [];
  var IS_EN =
    location.pathname === "/en" || location.pathname.indexOf("/en/") === 0;
  var FAQ_URL = IS_EN
    ? "/en/blog/faq-google-ads-analytics-tracking/"
    : "/blog/faq-google-ads-analytics-tracking/";
  var T = IS_EN
    ? {
        loading:
          "Still loading the FAQ. Try again in a second, or open the full guide: " +
          FAQ_URL,
        noHit:
          "I could not find a precise FAQ answer. Try rephrasing (for example ROAS, GA4, tracking, Consent Mode, lead generation) or request a free audit — reply within 24 hours.",
        also: "\n\nYou may also want:\n",
        source: "\n\nSource: FAQ #",
        fab: "Ask the AI",
        fabAria: "Open AI assistant",
        panelAria: "G-Man FAQ assistant",
        title: "G-Man assistant",
        subtitle: "Answers from the 100 FAQs · Google Ads, tracking, GA4",
        close: "Close",
        placeholder: "E.g. What is ROAS? How do I track conversions?",
        send: "Send",
        allFaq: "Open all FAQs →",
        ready: function (n) {
          return "Ready: " + n + " FAQs loaded.";
        },
        loadingKb: "Loading FAQs…",
        hello:
          "Hi! I am G-Man's virtual assistant. I answer from the FAQs on Google Ads, tracking, GA4, ROAS, Consent Mode and lead generation. ",
        ask: " What would you like to know?",
        updated: function (n) {
          return "Knowledge base updated: " + n + " FAQ answers available.";
        }
      }
    : {
        loading:
          "Sto ancora caricando le FAQ. Riprova tra un secondo, oppure apri la guida completa: " +
          FAQ_URL,
        noHit:
          "Non ho trovato una risposta precisa nelle FAQ. Prova a riformulare (es. ROAS, GA4, tracking, Consent Mode, lead generation) oppure richiedi un audit gratuito: ti rispondo entro 24 ore.",
        also: "\n\nPotrebbe interessarti anche:\n",
        source: "\n\nFonte: FAQ #",
        fab: "Chiedi alla AI",
        fabAria: "Apri assistente AI",
        panelAria: "Assistente G-Man FAQ",
        title: "Assistente G-Man",
        subtitle: "Risposte dalle 100 FAQ · Google Ads, tracking, GA4",
        close: "Chiudi",
        placeholder: "Es. Cos'è il ROAS? Come tracciare le conversioni?",
        send: "Invia",
        allFaq: "Apri tutte le FAQ →",
        ready: function (n) {
          return "Pronto: " + n + " FAQ caricate.";
        },
        loadingKb: "Caricamento FAQ in corso…",
        hello:
          "Ciao! Sono l'assistente virtuale di G-Man. Rispondo usando le FAQ su Google Ads, tracking, GA4, ROAS, Consent Mode e lead generation. ",
        ask: " Cosa vuoi sapere?",
        updated: function (n) {
          return "Knowledge base aggiornata: " + n + " risposte disponibili dalle FAQ.";
        }
      };

  var STOP = {
    a:1, ad:1, al:1, alla:1, allo:1, ai:1, agli:1, alle:1, con:1, da:1, dal:1, dalla:1,
    dei:1, del:1, della:1, delle:1, dello:1, di:1, e:1, ed:1, che:1, chi:1, come:1, cosa:1,
    i:1, il:1, in:1, la:1, le:1, lo:1, mi:1, o:1, per:1, un:1, una:1, uno:1, sul:1,
    sulla:1, sui:1, sulle:1, se:1, si:1, sono:1, the:1, is:1, are:1, of:1, to:1,
    for:1, my:1, me:1, you:1, your:1, can:1, what:1, how:1, why:1, quando:1, quale:1,
    quali:1, quanto:1, quanti:1, serve:1, meglio:1, bisogna:1, sempre:1, davvero:1
  };

  function norm(s) {
    return (s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function tokens(s) {
    return norm(s).split(" ").filter(function (t) {
      return t.length > 2 && !STOP[t];
    });
  }

  function score(query, item) {
    var qt = tokens(query);
    if (!qt.length) return 0;
    var hay = norm(item.q + " " + item.a);
    var qn = norm(item.q);
    var sc = 0;
    for (var i = 0; i < qt.length; i++) {
      var t = qt[i];
      if (qn.indexOf(t) !== -1) sc += 3;
      else if (hay.indexOf(t) !== -1) sc += 1.2;
    }
    var nq = norm(query);
    if (qn.indexOf(nq) !== -1) sc += 8;
    var boosts = [
      ["roas", "roas"], ["cpa", "cpa"], ["ga4", "ga4"], ["gtm", "tag manager"],
      ["consent", "consent"], ["merchant", "merchant"], ["shopping", "shopping"],
      ["performance max", "performance max"], ["pmax", "performance max"],
      ["lead", "lead"], ["whatsapp", "whatsapp"], ["maps", "maps"],
      ["tracking", "tracking"], ["conversione", "conversione"], ["budget", "budget"],
      ["audit", "audit"], ["feed", "feed"], ["cookie", "cookie"], ["gdpr", "gdpr"]
    ];
    for (var b = 0; b < boosts.length; b++) {
      if (nq.indexOf(boosts[b][0]) !== -1 && hay.indexOf(boosts[b][1]) !== -1) sc += 2.5;
    }
    return sc;
  }

  function search(query, limit) {
    limit = limit || 3;
    var ranked = KB.map(function (item) {
      return { item: item, sc: score(query, item) };
    }).filter(function (x) { return x.sc > 0; });
    ranked.sort(function (a, b) { return b.sc - a.sc; });
    return ranked.slice(0, limit);
  }

  function parseFaqHtml(html) {
    var items = [];
    var re = /<summary><strong>(\d+)\.\s*([\s\S]*?)<\/strong><\/summary>\s*<p>([\s\S]*?)<\/p>/gi;
    var m;
    while ((m = re.exec(html))) {
      var q = m[2].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
      var a = m[3].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
      if (q && a) items.push({ id: parseInt(m[1], 10), q: q, a: a });
    }
    return items;
  }

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function addMsg(box, role, text, meta) {
    var row = el("div", "gman-chat-msg gman-chat-" + role);
    var bubble = el("div", "gman-chat-bubble");
    bubble.textContent = text;
    row.appendChild(bubble);
    if (meta) {
      var m = el("div", "gman-chat-meta");
      m.textContent = meta;
      row.appendChild(m);
    }
    box.appendChild(row);
    box.scrollTop = box.scrollHeight;
  }

  function answer(query) {
    if (!KB.length) {
      return {
        text: T.loading,
        meta: null
      };
    }
    var hits = search(query, 3);
    if (!hits.length || hits[0].sc < 2) {
      return {
        text: T.noHit,
        meta: null
      };
    }
    var best = hits[0].item;
    var more = hits.slice(1).filter(function (h) { return h.sc >= hits[0].sc * 0.45; });
    var text = best.a;
    if (more.length) {
      text += T.also;
      more.forEach(function (h) {
        text += "• " + h.item.q + "\n";
      });
    }
    text += T.source + best.id + " — " + FAQ_URL;
    return { text: text, meta: "FAQ #" + best.id + " · " + best.q };
  }

  function openChat() {
    var panel = document.getElementById("gman-chat-panel");
    if (!panel) return;
    panel.classList.add("is-open");
    panel.setAttribute("aria-hidden", "false");
    var input = document.getElementById("gman-chat-input");
    if (input) setTimeout(function () { input.focus(); }, 120);
  }

  function closeChat() {
    var panel = document.getElementById("gman-chat-panel");
    if (!panel) return;
    panel.classList.remove("is-open");
    panel.setAttribute("aria-hidden", "true");
  }

  function buildUI() {
    if (document.getElementById("gman-chat-root")) return;

    var root = el("div", "gman-chat-root");
    root.id = "gman-chat-root";

    var fab = el("button", "gman-chat-fab");
    fab.type = "button";
    fab.setAttribute("aria-label", T.fabAria);
    fab.innerHTML = '<span aria-hidden="true">✦</span> ' + T.fab;
    fab.addEventListener("click", openChat);

    var panel = el("div", "gman-chat-panel");
    panel.id = "gman-chat-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", T.panelAria);
    panel.setAttribute("aria-hidden", "true");
    panel.innerHTML =
      '<div class="gman-chat-header">' +
        '<div><strong>' + T.title + '</strong><span>' + T.subtitle + '</span></div>' +
        '<button type="button" class="gman-chat-close" aria-label="' + T.close + '">×</button>' +
      '</div>' +
      '<div class="gman-chat-messages" id="gman-chat-messages"></div>' +
      '<form class="gman-chat-form" id="gman-chat-form">' +
        '<input id="gman-chat-input" type="text" autocomplete="off" placeholder="' + T.placeholder + '" maxlength="300" />' +
        '<button type="submit" class="gman-chat-send">' + T.send + '</button>' +
      '</form>' +
      '<div class="gman-chat-footer"><a href="' + FAQ_URL + '">' + T.allFaq + '</a></div>';

    root.appendChild(panel);
    root.appendChild(fab);
    document.body.appendChild(root);

    var msgs = document.getElementById("gman-chat-messages");
    var ready = KB.length ? T.ready(KB.length) : T.loadingKb;
    addMsg(msgs, "bot", T.hello + ready + T.ask);

    panel.querySelector(".gman-chat-close").addEventListener("click", closeChat);

    document.getElementById("gman-chat-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var input = document.getElementById("gman-chat-input");
      var q = (input.value || "").trim();
      if (!q) return;
      addMsg(msgs, "user", q);
      input.value = "";
      var res = answer(q);
      addMsg(msgs, "bot", res.text, res.meta);
    });

    document.querySelectorAll("[data-gman-chat-open]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        openChat();
      });
    });
  }

  function mount() {
    buildUI();
    fetch(FAQ_URL)
      .then(function (r) { return r.text(); })
      .then(function (html) {
        KB = parseFaqHtml(html);
        var msgs = document.getElementById("gman-chat-messages");
        if (msgs && KB.length) {
          addMsg(msgs, "bot", T.updated(KB.length));
        }
      })
      .catch(function () {
        KB = [];
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
