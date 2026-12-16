/* lixua Reception — embeddable widget.
 * <script src="/static/widget.js" data-office="atlas" data-color="#0d3b66" defer></script>
 * No framework, no external requests except the office's own /api/chat.
 */
(function () {
  var script = document.currentScript;
  var office = (script && script.getAttribute("data-office")) || "atlas";
  var color = (script && script.getAttribute("data-color")) || "#0d3b66";
  var mode = (script && script.getAttribute("data-mode")) || "api";
  var api = (script && script.getAttribute("data-api")) || (location.origin + "/api/chat");

  var STR = {
    fr: { title: "Réception", open: "Une question ?", placeholder: "Écrivez votre message…", send: "Envoyer",
          hello: "Bonjour, je réponds à partir des annonces de l'agence. Que cherchez-vous ?",
          error: "Le service est momentanément indisponible. Laissez un message, un conseiller vous répondra.",
          sources: "Source" },
    en: { title: "Reception", open: "A question?", placeholder: "Type your message…", send: "Send",
          hello: "Hello, I answer from the agency's own listings. What are you looking for?",
          error: "The service is temporarily unavailable. Leave a message and an advisor will reply.",
          sources: "Source" },
    ar: { title: "الاستقبال", open: "هل لديك سؤال؟", placeholder: "اكتب رسالتك…", send: "إرسال",
          hello: "مرحبًا، أجيب من إعلانات المكتب. ما الذي تبحث عنه؟",
          error: "الخدمة غير متاحة الآن. اترك رسالة وسيجيبك أحد المستشارين.",
          sources: "المصدر" },
    es: { title: "Recepción", open: "¿Una pregunta?", placeholder: "Escriba su mensaje…", send: "Enviar",
          hello: "Hola, respondo a partir de los anuncios de la agencia. ¿Qué busca?",
          error: "El servicio no está disponible. Deje un mensaje y un asesor le responderá.",
          sources: "Fuente" }
  };
  var lang = (document.documentElement.lang || navigator.language || "fr").slice(0, 2);
  if (!STR[lang]) lang = "fr";
  var T = STR[lang];

  var session = sessionStorage.getItem("lixua_session");
  if (!session) {
    session = "s" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    sessionStorage.setItem("lixua_session", session);
  }

  var css = document.createElement("style");
  css.textContent =
    ".lixua-btn{position:fixed;bottom:22px;inset-inline-end:22px;z-index:2147483000;border:0;border-radius:999px;" +
    "padding:14px 20px;font:600 15px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#fff;cursor:pointer;" +
    "box-shadow:0 8px 24px rgba(0,0,0,.18)}" +
    ".lixua-panel{position:fixed;bottom:22px;inset-inline-end:22px;z-index:2147483001;width:360px;max-width:calc(100vw - 24px);" +
    "height:520px;max-height:calc(100vh - 40px);background:#fff;border-radius:16px;display:none;flex-direction:column;" +
    "box-shadow:0 18px 48px rgba(0,0,0,.22);overflow:hidden;font:14px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#16181d}" +
    ".lixua-head{padding:14px 16px;color:#fff;font-weight:600;display:flex;justify-content:space-between;align-items:center}" +
    ".lixua-close{background:transparent;border:0;color:#fff;font-size:20px;cursor:pointer;line-height:1}" +
    ".lixua-log{flex:1;overflow-y:auto;padding:14px;background:#f7f9fc}" +
    ".lixua-msg{margin-bottom:10px;padding:10px 12px;border-radius:12px;max-width:88%;white-space:pre-wrap;word-wrap:break-word}" +
    ".lixua-bot{background:#fff;border:1px solid #e3e9f2;border-start-start-radius:4px}" +
    ".lixua-user{background:var(--lixua,#0d3b66);color:#fff;margin-inline-start:auto;border-start-end-radius:4px}" +
    ".lixua-src{font-size:11px;color:#6b7280;margin:-6px 0 10px;padding-inline-start:4px}" +
    ".lixua-form{display:flex;gap:8px;padding:10px;border-top:1px solid #e8edf5;background:#fff}" +
    ".lixua-input{flex:1;border:1px solid #d7dee9;border-radius:10px;padding:10px 12px;font:inherit;resize:none;height:42px}" +
    ".lixua-send{border:0;border-radius:10px;padding:0 16px;color:#fff;font:600 14px system-ui;cursor:pointer}" +
    ".lixua-typing{font-size:12px;color:#6b7280;padding:0 14px 8px}";
  document.head.appendChild(css);

  var btn = document.createElement("button");
  btn.className = "lixua-btn";
  btn.style.background = color;
  btn.textContent = T.open;
  btn.setAttribute("aria-label", T.open);

  var panel = document.createElement("div");
  panel.className = "lixua-panel";
  panel.style.setProperty("--lixua", color);
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", T.title);
  panel.innerHTML =
    '<div class="lixua-head" style="background:' + color + '"><span>' + T.title +
    '</span><button class="lixua-close" aria-label="Fermer">×</button></div>' +
    '<div class="lixua-log" id="lixua-log"></div>' +
    '<form class="lixua-form"><textarea class="lixua-input" placeholder="' + T.placeholder + '"></textarea>' +
    '<button class="lixua-send" style="background:' + color + '">' + T.send + "</button></form>";

  document.body.appendChild(btn);
  document.body.appendChild(panel);

  var log = panel.querySelector("#lixua-log");
  var form = panel.querySelector("form");
  var input = panel.querySelector(".lixua-input");
  var close = panel.querySelector(".lixua-close");

  function bubble(text, who, dir, sources) {
    var div = document.createElement("div");
    div.className = "lixua-msg " + (who === "user" ? "lixua-user" : "lixua-bot");
    div.dir = dir || "auto";
    div.textContent = text;
    log.appendChild(div);
    if (sources && sources.length) {
      var s = document.createElement("div");
      s.className = "lixua-src";
      s.textContent = T.sources + ": " + sources.map(function (x) { return x.ref; }).join(", ");
      log.appendChild(s);
    }
    log.scrollTop = log.scrollHeight;
  }

  var opened = false;
  function openPanel() {
    opened = true;
    panel.style.display = "flex";
    btn.style.display = "none";
    if (!log.children.length) bubble(T.hello, "bot", lang === "ar" ? "rtl" : "ltr");
    input.focus();
  }
  btn.addEventListener("click", function () {
    if (opened) { opened = false; panel.style.display = "none"; btn.style.display = "block"; }
    else { openPanel(); }
  });
  close.addEventListener("click", function () { opened = false; panel.style.display = "none"; btn.style.display = "block"; });

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    bubble(text, "user", lang === "ar" ? "rtl" : "ltr");
    input.value = "";
    var typing = document.createElement("div");
    typing.className = "lixua-typing";
    typing.textContent = "…";
    log.appendChild(typing);
    log.scrollTop = log.scrollHeight;
    var ask = (mode === "static" && window.LixuaDemo)
      ? Promise.resolve(window.LixuaDemo.answer(text))
      : fetch(api, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ office: office, session: session, message: text })
        }).then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); });
    ask
      .then(function (data) {
        typing.remove();
        var dir = data.lang === "ar" ? "rtl" : "ltr";
        if (data.lang === "ar") {
          panel.dir = "rtl";
          input.dir = "rtl";
          input.placeholder = STR.ar.placeholder;
          panel.querySelector(".lixua-send").textContent = STR.ar.send;
        } else if (panel.dir === "rtl") {
          panel.dir = "ltr";
          input.dir = "ltr";
          input.placeholder = T.placeholder;
          panel.querySelector(".lixua-send").textContent = T.send;
        }
        bubble(data.reply, "bot", dir, data.sources);
      })
      .catch(function () {
        typing.remove();
        bubble(T.error, "bot", lang === "ar" ? "rtl" : "ltr");
      });
  });
  // Deep links: ?open=1 opens the panel, ?ask=… pre-fills and sends one question.
  var params = new URLSearchParams(location.search);
  if (params.get("open") === "1") { openPanel(); }
  var prefill = params.get("ask");
  if (prefill) {
    if (!opened) openPanel();
    input.value = prefill;
    setTimeout(function () { form.dispatchEvent(new Event("submit")); }, 150);
  }
})();
