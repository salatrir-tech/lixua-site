/* lixua — moteur de démonstration statique.
 * Portage en JavaScript des règles du service (app/retrieval.py + app/answer.py) pour que la
 * démonstration tourne sur GitHub Pages sans serveur : filtrage sur les vraies colonnes,
 * citation de la ligne source, refus explicite quand la donnée manque.
 * Les réponses sont vérifiées identiques à celles du service Python sur un jeu de questions
 * (voir tests/demo_parity.py). Aucune coordonnée n'est enregistrée ici : cette page ne stocke rien.
 */
(function (global) {
  "use strict";

  var LISTINGS = [
    { ref: "MB-01", title: "Studio avec chambre en résidence avec lagon", transaction: "vente", type: "appartement", city: "Marrakech", district: "Route Amizmiz", price: 1314000, currency: "MAD", area_m2: 47, rooms: 1, status: "disponible" },
    { ref: "MB-02", title: "Grande villa 312 m² 5 chambres double salon et piscine", transaction: "vente", type: "villa", city: "Marrakech", district: "Route Amizmiz", price: 395000, currency: "EUR", area_m2: 312, rooms: 5, status: "disponible" },
    { ref: "MB-03", title: "Appartement à vendre à Guéliz 34 m²", transaction: "vente", type: "appartement", city: "Marrakech", district: "Gueliz", price: 840000, currency: "MAD", area_m2: 34, rooms: 1, status: "disponible" },
    { ref: "MB-04", title: "Appartement neuf tout équipé à 1 min de Plaza Guéliz", transaction: "vente", type: "appartement", city: "Marrakech", district: "Gueliz", price: 1590000, currency: "MAD", area_m2: 46, rooms: 1, status: "disponible" },
    { ref: "MB-05", title: "Appartement à vendre à Agdal 65 m²", transaction: "vente", type: "appartement", city: "Marrakech", district: "Agdal", price: 1226000, currency: "MAD", area_m2: 65, rooms: 1, status: "disponible" },
    { ref: "MB-06", title: "Studio à vendre vue sur la piscine Semlalia Guéliz", transaction: "vente", type: "studio", city: "Marrakech", district: "Semlalia", price: 1150000, currency: "MAD", area_m2: 47, rooms: 1, status: "disponible" },
    { ref: "MB-07", title: "Riad Titré médina accès voiture", transaction: "vente", type: "riad", city: "Marrakech", district: "Medina", price: 4100000, currency: "MAD", area_m2: 147, rooms: 3, status: "disponible" },
    { ref: "MB-08", title: "Appartement neuf T3 53 m² Bouakkaz", transaction: "vente", type: "appartement", city: "Marrakech", district: "Bouakkaz", price: 680000, currency: "MAD", area_m2: 53, rooms: 2, status: "disponible" },
    { ref: "MB-09", title: "Appartement 134 m² à Marrakech", transaction: "vente", type: "appartement", city: "Marrakech", district: "Marrakech", price: 1515000, currency: "MAD", area_m2: 134, rooms: 2, status: "disponible" },
    { ref: "MB-10", title: "Villa 3 chambres vue Atlas", transaction: "vente", type: "villa", city: "Marrakech", district: "Route de l'Ourika", price: 2773900, currency: "MAD", area_m2: 260, rooms: 3, status: "disponible" },
    { ref: "MB-11", title: "Riad rénové avec hammam et terrasses Kasbah", transaction: "vente", type: "riad", city: "Marrakech", district: "Kasbah", price: 341000, currency: "EUR", area_m2: 135, rooms: 2, status: "disponible" }
  ];

  var OFFICE = { name: "Démonstration Marrakech", city: "Marrakech", hours: "lun-ven 9h-18h" };

  var S = {
    greeting: {
      fr: "Bonjour, je suis le réceptionniste de la démonstration. Je réponds à partir des onze annonces ci-dessus. Que cherchez-vous ?",
      en: "Hello, this is the demo receptionist. I answer from the eleven listings above. What are you looking for?",
      ar: "مرحبًا، أنا مستقبل النسخة التجريبية. أجيب من الإعلانات الأحد عشر أعلاه. ما الذي تبحث عنه؟",
      es: "Hola, soy el recepcionista de la demostración. Respondo a partir de los once anuncios de arriba. ¿Qué busca?"
    },
    found: { fr: "Voici ce que contient notre stock :", en: "Here is what we have on file:", ar: "هذا ما لدينا في قائمة عقاراتنا:", es: "Esto es lo que tenemos registrado:" },
    no_match: {
      fr: "Je n'ai rien dans nos annonces qui corresponde à cette demande. Je ne veux pas vous donner une information inventée.",
      en: "Nothing in our listings matches that request. I would rather not give you an invented answer.",
      ar: "لا يوجد في إعلاناتنا ما يطابق هذا الطلب، ولا أريد أن أعطيك معلومة غير موجودة في بياناتنا.",
      es: "No hay nada en nuestros anuncios que coincida. Prefiero no darle una respuesta inventada."
    },
    no_match_ask: {
      fr: "Je peux transmettre votre demande à un conseiller, ou élargir la recherche (budget, quartier, type).",
      en: "I can pass this to an advisor, or we can widen the search (budget, area, type).",
      ar: "يمكنني تحويل طلبك إلى مستشار، أو توسيع البحث (الميزانية، الحي، النوع).",
      es: "Puedo pasarlo a un asesor o ampliar la búsqueda (presupuesto, zona, tipo)."
    },
    no_match_city: {
      fr: "Je ne couvre que {city} : je n'ai aucune annonce en dehors de cette zone, et je ne veux pas vous orienter vers un bien que je ne connais pas.",
      en: "I only cover {city}: I hold no listings outside that area.",
      ar: "أغطي {city} فقط: لا توجد لدي إعلانات خارج هذه المنطقة.",
      es: "Solo cubro {city}: no tengo anuncios fuera de esa zona."
    },
    above_budget: {
      fr: "Rien dans nos annonces ne rentre dans ce budget. La moins chère est [{ref}] à {price}. Je ne vous annonce pas un prix qui n'existe pas dans notre stock.",
      en: "Nothing in our listings fits that budget. The cheapest is [{ref}] at {price}.",
      ar: "لا يوجد في إعلاناتنا ما يدخل في هذه الميزانية. الأرخص هو [{ref}] بـ {price}.",
      es: "Nada entra en ese presupuesto. El más barato es [{ref}] a {price}."
    },
    out_of_scope: {
      fr: "Cette question sort de ce que je peux traiter : je ne donne pas de conseil juridique, fiscal ou financier. Un conseiller peut vous orienter.",
      en: "That is outside what I can handle: I do not give legal, tax or financial advice.",
      ar: "هذا السؤال خارج ما أستطيع الإجابة عنه: لا أقدّم استشارة قانونية أو ضريبية أو مالية.",
      es: "Eso está fuera de lo que puedo responder: no doy asesoramiento legal, fiscal ni financiero."
    },
    handoff: { fr: "Je vous mets en relation avec un conseiller.", en: "I am connecting you with an advisor.", ar: "أحوّلك إلى أحد المستشارين.", es: "Le paso con un asesor." },
    ask_contact: {
      fr: "Pour qu'un conseiller vous rappelle, laissez-moi votre nom et un numéro. (Dans cette démonstration, rien n'est enregistré.)",
      en: "For an advisor to call you back, leave your name and number. (In this demo nothing is stored.)",
      ar: "لكي يتصل بك مستشار، أعطني اسمك ورقمك. (في هذه النسخة التجريبية لا يُسجَّل شيء.)",
      es: "Para que un asesor le llame, deje su nombre y teléfono. (En esta demo no se guarda nada.)"
    },
    visit_ack: {
      fr: "J'ai enregistré une demande de visite pour {ref} ({when}). Le conseiller confirme le créneau, ce n'est pas encore une réservation ferme.",
      en: "I logged a viewing request for {ref} ({when}). An advisor confirms the slot; it is not a firm booking yet.",
      ar: "سجّلت طلب معاينة للعقار {ref} ({when}). المستشار هو من يؤكد الموعد، وليس حجزًا نهائيًا بعد.",
      es: "He registrado una solicitud de visita para {ref} ({when}). Un asesor confirma la cita."
    },
    thanks: { fr: "Avec plaisir. Autre chose ?", en: "You are welcome. Anything else?", ar: "على الرحب والسعة. هل من شيء آخر؟", es: "Con gusto. ¿Algo más?" },
    hours: { fr: "Nos horaires : {hours}.", en: "Our hours: {hours}.", ar: "أوقات عملنا: {hours}.", es: "Nuestro horario: {hours}." },
    gap: { fr: "non renseigné", en: "not recorded", ar: "غير مسجل", es: "sin dato" },
    field_line: { fr: "Annonce [{ref}] {title} — {label} : {value}.", en: "Listing [{ref}] {title} — {label}: {value}.", ar: "العقار [{ref}] {title} — {label}: {value}.", es: "Anuncio [{ref}] {title} — {label}: {value}." }
  };
  var LABELS = {
    area: { fr: "surface", en: "surface", ar: "المساحة", es: "superficie" },
    price: { fr: "prix", en: "price", ar: "السعر", es: "precio" },
    rooms: { fr: "chambres", en: "bedrooms", ar: "الغرف", es: "habitaciones" },
    status: { fr: "statut", en: "status", ar: "الحالة", es: "estado" }
  };

  var TYPE_WORDS = {
    villa: ["villa", "villas", "فيلا", "فيلات"],
    appartement: ["appartement", "appartements", "appart", "appt", "flat", "apartment", "شقة", "شقق"],
    riad: ["riad", "riads", "رياض"],
    terrain: ["terrain", "terrains", "land", "أرض", "ارض"],
    bureau: ["bureau", "bureaux", "office", "مكتب"],
    local: ["local commercial", "local", "commerce", "محل"],
    maison: ["maison", "house", "home", "منزل", "دار"],
    studio: ["studio", "studios", "استوديو"]
  };
  var TXN_WORDS = { vente: ["vente", "acheter", "achat", "buy", "sale", "شراء", "بيع", "للبيع"], location: ["location", "louer", "rent", "إيجار", "كراء", "للكراء"] };
  var OUT_OF_SCOPE = ["impot", "impots", "fiscal", "fiscale", "notaire", "juridique", "avocat", "heritage", "succession", "credit", "hypotheque", "taux", "banque", "pret", "assurance", "visa", "titre de sejour", "tax", "legal", "lawyer", "mortgage", "inheritance", "loan", "insurance", "ضريبة", "قانوني", "محامي", "قرض", "بنك", "تأمين", "ميراث"];
  var HUMAN_WORDS = ["humain", "conseiller", "agent", "appeler", "telephone", "human", "advisor", "call me", "speak to", "موظف", "مستشار", "اتصل"];
  var VISIT_WORDS = ["visite", "visiter", "rendez", "rdv", "voir l", "voir le", "visit", "viewing", "appointment", "معاينة", "زيارة", "موعد"];
  var HOURS_WORDS = ["horaire", "ouvert", "ouverture", "open", "hours", "ساعات", "مفتوح"];
  var CONTACT_WORDS = ["telephone", "numero", "contact", "email", "mail", "adresse", "هاتف", "رقم", "بريد"];
  var THANKS = ["merci", "thanks", "thank you", "شكرا", "شكرًا", "gracias"];
  var GREETINGS = ["bonjour", "bonsoir", "salut", "hello", "hi", "hey", "salam", "مرحبا", "السلام", "اهلا", "hola"];
  var CITY_HINTS = ["marrakech", "casablanca", "rabat", "tanger", "agadir", "fes", "essaouira", "paris", "lyon", "dubai", "الدار البيضاء", "الرباط", "مراكش", "طنجة", "دبي"];
  var TIMELINE_WORDS = ["rapidement", "asap", "ce mois", "cette semaine", "soon", "this month", "قريبا", "هذا الشهر", "2027"];

  function norm(text) {
    if (!text) return "";
    var t = String(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    t = t.replace(/[^\w\s\u0600-\u06FF]/g, " ");
    return t.replace(/\s+/g, " ").trim();
  }
  function has(t, words) { for (var i = 0; i < words.length; i++) { if (t.indexOf(words[i]) !== -1) return true; } return false; }

  function detectLang(text) {
    if (/[\u0600-\u06FF]/.test(text || "")) return "ar";
    var t = norm(text);
    var fr = ["bonjour", "je", "cherche", "combien", "quel", "quelle", "appartement", "maison", "visite", "rendez", "merci", "svp", "prix", "chambres", "location", "vente"];
    var es = ["hola", "busco", "cuanto", "precio", "casa", "piso", "visita", "gracias", "habitaciones"];
    var en = ["hello", "hi", "looking", "how much", "price", "visit", "viewing", "thanks", "please", "bedroom"];
    var sc = { fr: 0, es: 0, en: 0 };
    fr.forEach(function (w) { if (t.indexOf(w) !== -1) sc.fr++; });
    es.forEach(function (w) { if (t.indexOf(w) !== -1) sc.es++; });
    en.forEach(function (w) { if (t.indexOf(w) !== -1) sc.en++; });
    var best = "fr";
    if (sc.es > sc[best]) best = "es";
    if (sc.en > sc[best]) best = "en";
    return sc[best] > 0 ? best : "fr";
  }

  function amount(token) {
    var t = String(token).replace(/\u00a0/g, " ").replace(/\s/g, "");
    var mult = 1;
    if (/million|mio/i.test(t)) mult = 1000000;
    else if (/k\b|mille/i.test(t)) mult = 1000;
    var num = t.replace(/[^\d.,]/g, "");
    if (!num) return null;
    var groups = num.split(/[.,]/).filter(function (g) { return g !== ""; });
    if (!groups.length) return null;
    var value;
    var thousands = groups.length > 1 && groups.slice(1).every(function (g) { return g.length === 3; });
    if (thousands) value = parseFloat(groups.join(""));
    else if (groups.length === 1) value = parseFloat(groups[0]);
    else value = parseFloat(groups.slice(0, -1).join("") + "." + groups[groups.length - 1]);
    if (isNaN(value)) return null;
    return value * mult;
  }

  function parseBudget(text) {
    var pre = String(text || "").replace(/(\d)\s*,\s*(\d)/g, "$1.$2");
    pre = pre.replace(/\b[A-Za-z\u0600-\u06FF]{1,3}\s?-\s?\d{2,5}\b/g, " ");
    var t = norm(text);
    var keywords = ["moins de", "max", "maximum", "jusqu a", "budget", "under", "below", "up to", "plus de", "min", "minimum", "over", "above", "اقل من", "حتى", "اكثر من", "فوق", "ميزانية"];
    var hasKw = has(t, keywords);
    var hasCur = /mad|dh\b|dirham|eur|euro|€|\$|usd|درهم/i.test(pre);
    var m = pre.match(/(\d[\d\s.,]*(?:million|mio|k\b|mille)?)/i);
    if (!m) return { max: null, min: null, label: null };
    var raw = m[1].trim();
    var hasScale = /million|mio|k\b|mille/i.test(raw);
    if (!(hasKw || hasCur || hasScale)) return { max: null, min: null, label: null };
    var value = amount(raw);
    if (!value) return { max: null, min: null, label: null };
    if (has(t, ["moins de", "max", "maximum", "jusqu a", "budget", "under", "below", "up to", "اقل من", "حتى"])) return { max: value, min: null, label: raw };
    if (has(t, ["plus de", "min", "minimum", "over", "above", "اكثر من", "فوق"])) return { max: null, min: value, label: raw };
    return { max: value, min: null, label: raw };
  }

  function parseRooms(text) {
    var t = norm(text), m;
    m = t.match(/\b(?:t|f)\s?(\d)\b/); if (m) return parseInt(m[1], 10);
    m = t.match(/(\d)\s*(?:chambres?|pieces?|bedrooms?|beds?|غرف|غرفة)/); if (m) return parseInt(m[1], 10);
    m = t.match(/(?:chambres?|bedrooms?|غرف)\D{0,6}(\d)/); if (m) return parseInt(m[1], 10);
    return null;
  }

  function parseFilters(text) {
    var t = norm(text), f = { types: [], transaction: null, rooms: null, max: null, min: null, label: null };
    Object.keys(TYPE_WORDS).forEach(function (k) { if (has(t, TYPE_WORDS[k])) f.types.push(k); });
    Object.keys(TXN_WORDS).forEach(function (k) { if (has(t, TXN_WORDS[k])) f.transaction = k; });
    f.rooms = parseRooms(text);
    var b = parseBudget(text); f.max = b.max; f.min = b.min; f.label = b.label;
    return f;
  }

  function placesIn(text) {
    var t = norm(text), out = [];
    LISTINGS.forEach(function (r) {
      ["district", "city"].forEach(function (f) {
        var v = norm(r[f] || "");
        if (v && t.indexOf(v) !== -1 && out.indexOf(v) === -1) out.push(v);
      });
    });
    return out;
  }

  function citiesOutside(text) {
    var t = norm(text), stock = {}, named = [], outside = [];
    LISTINGS.forEach(function (r) { stock[norm(r.city || "")] = 1; stock[norm(r.district || "")] = 1; });
    CITY_HINTS.forEach(function (c) { if (t.indexOf(norm(c)) !== -1) named.push(c); });
    named.forEach(function (c) { if (!stock[norm(c)]) outside.push(c); });
    return outside;
  }

  function fmtPrice(row, lang) {
    if (row.price === null || row.price === undefined) return null;
    var v = Math.round(row.price), s = String(v).replace(/\B(?=(\d{3})+(?!\d))/g, lang === "en" ? "," : " ");
    var suffix = row.transaction === "location" ? ({ fr: " /mois", en: " /month", ar: " /شهر", es: " /mes" }[lang] || " /month") : "";
    return (s + " " + String(row.currency || "").toUpperCase() + suffix).trim();
  }

  function byRef(text) {
    var t = norm(text);
    for (var i = 0; i < LISTINGS.length; i++) {
      var ref = norm(LISTINGS[i].ref);
      if (ref && (t.indexOf(ref) !== -1 || t.replace(/ /g, "").indexOf(ref.replace(/ /g, "")) !== -1)) return LISTINGS[i];
    }
    return null;
  }

  function search(text) {
    var f = parseFilters(text), places = placesIn(text);
    var direct = byRef(text);
    if (direct) return { rows: [direct], fields: ["ref"], filters: f };
    var scored = [];
    LISTINGS.forEach(function (row) {
      var score = 0, fields = [];
      var title = norm(row.title || "");
      if (title && title.split(" ").some(function (tok) { return tok.length > 3 && norm(text).indexOf(tok) !== -1; })) { score += 2; fields.push("title"); }
      if (f.types.length && f.types.indexOf(row.type) !== -1) { score += 2; fields.push("type"); }
      if (f.transaction && row.transaction === f.transaction) { score += 1; fields.push("transaction"); }
      if (places.length && places.indexOf(norm(row.district || "")) !== -1) { score += 3; fields.push("district"); }
      if (f.rooms && row.rooms && Math.abs(row.rooms - f.rooms) <= 1) { score += 1; fields.push("rooms"); }
      if (f.max && row.price) { if (row.price <= f.max) { score += 2; fields.push("price"); } else { score -= 3; } }
      if (score > 0) scored.push({ s: score, row: row, f: fields });
    });
    scored.sort(function (a, b) { return b.s - a.s || (a.row.ref < b.row.ref ? -1 : 1); });
    if (!scored.length) return { rows: [], fields: [], filters: f };
    var top = scored[0].s;
    var rows = scored.filter(function (x) { return x.s >= Math.max(1, top - 1); }).slice(0, 3).map(function (x) { return x.row; });
    var fields = {};
    scored.slice(0, 3).forEach(function (x) { x.f.forEach(function (k) { fields[k] = 1; }); });
    return { rows: rows, fields: Object.keys(fields).sort(), filters: f };
  }

  function describe(row, lang) {
    var gap = S.gap[lang];
    var parts = ["[" + row.ref + "] " + (row.title || gap)];
    var meta = [];
    if (row.type) meta.push(row.type);
    if (row.transaction) meta.push(row.transaction);
    if (row.district) meta.push(row.district);
    if (row.city && norm(row.city) !== norm(row.district || "")) meta.push(row.city);
    if (row.rooms) meta.push(row.rooms + " " + ({ fr: "ch.", en: "br", ar: "غرف", es: "hab." }[lang]));
    if (row.area_m2) meta.push(Math.round(row.area_m2) + " m2");
    if (meta.length) parts.push("(" + meta.join(", ") + ")");
    var price = fmtPrice(row, lang);
    if (price && lang === "ar") price = "\u2066" + price + "\u2069";
    parts.push(price || gap);
    if (row.status) parts.push("- " + row.status);
    return parts.join(" ");
  }

  function askedField(text) {
    var t = norm(text);
    if (has(t, ["surface", "superficie", "m2", "metres carres", "مساحة"])) return "area";
    if (has(t, ["prix", "combien", "tarif", "cout", "price", "cost", "سعر", "ثمن", "كم"])) return "price";
    if (has(t, ["chambres", "pieces", "bedrooms", "rooms", "غرف", "غرفة"])) return "rooms";
    if (has(t, ["disponible", "disponibilite", "statut", "available", "status", "متاح", "الحالة"])) return "status";
    return null;
  }
  function fieldValue(row, field, lang) {
    if (field === "area") return row.area_m2 ? Math.round(row.area_m2) + " m2" : null;
    if (field === "price") { var p = fmtPrice(row, lang); return (p && lang === "ar") ? "\u2066" + p + "\u2069" : p; }
    if (field === "rooms") return row.rooms ? String(row.rooms) : null;
    if (field === "status") return row.status || null;
    return null;
  }

  function classify(text) {
    var t = norm(text), words = t.split(" ");
    if (has(t, OUT_OF_SCOPE)) return "out_of_scope";
    if (has(t, HUMAN_WORDS)) return "human";
    if (has(t, VISIT_WORDS)) return "visit";
    if (has(t, HOURS_WORDS)) return "hours";
    if (has(t, CONTACT_WORDS) && words.length <= 6) return "contact";
    if (has(t, THANKS) && words.length <= 4) return "thanks";
    if (words.length <= 4 && has(t, GREETINGS)) return "greeting";
    return "search";
  }

  function t(lang, key, vars) {
    var tpl = (S[key] && (S[key][lang] || S[key].en)) || "";
    return tpl.replace(/\{(\w+)\}/g, function (_, k) { return vars && vars[k] !== undefined ? vars[k] : ""; });
  }

  function answer(text) {
    var lang = detectLang(text), intent = classify(text);
    var res = search(text), rows = res.rows, filters = res.filters, sources = [], refused = false, handoff = false;
    var reply;

    if (intent === "out_of_scope") { reply = t(lang, "out_of_scope"); refused = true; handoff = true; rows = []; }
    else if (intent === "greeting") { reply = t(lang, "greeting"); rows = []; }
    else if (intent === "thanks") { reply = t(lang, "thanks"); rows = []; }
    else if (intent === "hours") { reply = t(lang, "hours", { hours: OFFICE.hours }); }
    else if (intent === "contact") { reply = t(lang, "handoff") + " " + t(lang, "ask_contact"); handoff = true; rows = []; }
    else if (intent === "human") { reply = t(lang, "handoff") + " " + t(lang, "ask_contact"); handoff = true; rows = []; }
    else if (intent === "visit") {
      var ref = rows.length ? rows[0].ref : null;
      if (ref) { reply = t(lang, "visit_ack", { ref: ref, when: lang === "fr" ? "à confirmer" : "to confirm" }) + " " + t(lang, "ask_contact"); }
      else { reply = t(lang, "no_match") + " " + t(lang, "ask_contact"); refused = true; }
    } else {
      var outside = citiesOutside(text);
      var tooLow = filters.max && rows.length && rows.every(function (r) { return (r.price || 0) > filters.max; });
      if (tooLow) {
        var cheapest = rows.slice().sort(function (a, b) { return a.price - b.price; })[0];
        sources.push({ id: cheapest.ref, ref: cheapest.ref, fields: ["price"] });
        reply = t(lang, "above_budget", { ref: cheapest.ref, price: fmtPrice(cheapest, lang) }) + "\n" + t(lang, "no_match_ask");
        refused = true; handoff = true;
      } else if (outside.length && !placesIn(text).length) {
        reply = t(lang, "no_match_city", { city: OFFICE.city }) + " " + t(lang, "no_match_ask");
        refused = true; handoff = true;
      } else if (rows.length) {
        var field = askedField(text);
        if (field && rows.length === 1) {
          var row = rows[0], value = fieldValue(row, field, lang);
          sources.push({ id: row.ref, ref: row.ref, fields: [field] });
          reply = t(lang, "field_line", { ref: row.ref, title: row.title || "", label: LABELS[field][lang], value: value || S.gap[lang] });
          refused = !value;
        } else {
          var lines = [t(lang, "found")];
          rows.forEach(function (r) {
            lines.push("- " + describe(r, lang));
            sources.push({ id: r.ref, ref: r.ref, fields: res.fields.length ? res.fields : ["title"] });
          });
          reply = lines.join("\n");
        }
      } else {
        reply = t(lang, "no_match") + " " + t(lang, "no_match_ask");
        refused = true; handoff = true;
      }
    }
    return { reply: reply, lang: lang, intent: intent, refused: refused, handoff: handoff, sources: sources, provider: "static-demo" };
  }

  global.LixuaDemo = { answer: answer, LISTINGS: LISTINGS };
})(window);
