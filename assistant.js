/* =========================================================================
   ASSISTANT — Rafiq's brain: movement around the page, speech bubble,
   chat and behaviour (text only, no voice). Writes Egyptian Arabic by default; answers in
   English when the visitor writes in English.
   Answers come from a local knowledge base built from content.js. Set
   PORTFOLIO.assistant.endpoint to route questions to your own LLM backend
   (POST {question, profile} -> {answer}); the local engine stays as fallback.
   ========================================================================= */
(() => {
  "use strict";
  const P = window.PORTFOLIO;
  const A = P.assistant;
  const M = P.messages;
  const R = window.Robot;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const isArabic = (s) => /[؀-ۿ]/.test(s);
  const label = (key) => (A.labels && A.labels[key]) || key;

  const companion = $("companion"), bubble = $("bubble"), bubbleText = $("bubbleText"), bubbleLabel = $("bubbleSection");
  const chat = $("chat"), log = $("chatLog"), form = $("chatForm"), input = $("chatInput"), chips = $("chips");
  const isOpen = () => chat.classList.contains("open");

  /* ---------------- robot boot (falls back to the photo) ---------------- */
  const has3D = R && R.init($("robot"));
  if (!has3D) companion.classList.add("no-3d");
  const bot = has3D ? R : { setMood() {}, gesture() {}, lookAtPoint() {}, clearLook() {}, setTalking() {}, setHover() {}, setVelocity() {}, mood: "idle" };
  document.querySelectorAll("[data-portrait]").forEach((img) => { img.src = P.character; });

  // mouth animation: Rafiq "talks" (face equaliser) while his words are being typed out
  let typing = false;
  (function mouthLoop() {
    requestAnimationFrame(mouthLoop);
    const jitter = typing ? 0.35 + 0.45 * Math.abs(Math.sin(performance.now() / 70)) * Math.random() : 0;
    bot.setTalking(jitter);
    companion.classList.toggle("talking", typing);
  })();

  /* ---------------- speech bubble ---------------- */
  const seen = {};
  const pick = (key) => {
    const list = M[key]; if (!Array.isArray(list)) return list;
    seen[key] = (seen[key] ?? -1) + 1; return list[seen[key] % list.length];
  };
  let typeTimer = 0, swapTimer = 0, restTimer = 0, current = "";
  function say(text, tag) {
    if (!text || text === current) return;
    current = text;
    clearTimeout(swapTimer); clearInterval(typeTimer); clearTimeout(restTimer);
    companion.classList.remove("resting");
    bubble.classList.add("swap");
    swapTimer = setTimeout(() => {
      bubbleLabel.textContent = tag || A.nameAr;
      bubble.classList.remove("swap");
      bubble.dir = isArabic(text) ? "rtl" : "ltr";
      if (reduceMotion) { bubbleText.textContent = text; return; }
      let i = 0; typing = true;
      typeTimer = setInterval(() => {
        i += 1;
        bubbleText.innerHTML = esc(text.slice(0, i)) + '<span class="caret"></span>';
        if (i >= text.length) {
          clearInterval(typeTimer); typing = false;
          setTimeout(() => { if (bubbleText.textContent.startsWith(text.slice(0, 5))) bubbleText.textContent = text; }, 700);
          restTimer = setTimeout(() => companion.classList.add("resting"), innerWidth < 760 ? 5000 : 9000);
        }
      }, 26);
    }, 240);
  }

  /* =====================================================================
     MOVEMENT — Rafiq roams the whole viewport. Horizontal moves are walked
     on two legs; mostly-vertical moves are flown on thrusters (robot.js
     decides from the velocity). A target is either a free point or an
     "anchor": a page element Rafiq stands on / beside, tracked while the
     page scrolls.
     ===================================================================== */
  const botEl = companion.querySelector(".bot");
  const NAV = 70, EDGE = 8;
  const size = () => ({ w: botEl.offsetWidth || 150, h: botEl.offsetHeight || 190 });
  const narrow = () => innerWidth < 760;
  const clampPt = (x, y) => {
    const { w, h } = size();
    return { x: Math.max(EDGE, Math.min(innerWidth - w - EDGE, x)), y: Math.max(NAV, Math.min(innerHeight - h - 4, y)) };
  };
  const home = () => { const { w, h } = size(); return clampPt(innerWidth - w - EDGE, innerHeight - h - 4); };

  let pos = home(), free = { ...pos }, anchor = null, onArrive = null, wasMoving = false, lastT = performance.now();

  // anchor placement relative to an element's rect
  function anchorPoint(a) {
    const r = a.el.getBoundingClientRect(), { w, h } = size();
    const fx = narrow() ? 0.86 : a.fx ?? 0.85;
    switch (a.place) {
      case "top":   return { x: r.left + r.width * fx - w / 2, y: r.top - h * 0.93 };      // standing on its top edge
      case "right": return { x: r.right + 14, y: r.top + r.height / 2 - h * 0.62 };
      case "left":  return { x: r.left - w - 14, y: r.top + r.height / 2 - h * 0.62 };
      case "below": return { x: r.left + r.width / 2 - w / 2, y: r.bottom + 6 };
    }
    return pos;
  }
  function goTo(x, y, then) { anchor = null; free = clampPt(x, y); onArrive = then || null; }
  function goToFrac(fx, fy, then) { const { w, h } = size(); goTo(fx * innerWidth - w / 2, fy * innerHeight - h / 2, then); }
  function anchorTo(el, place, opts = {}, then) {
    if (!el) return goTo(home().x, home().y, then);
    if (narrow() && place !== "top") place = "top";   // on phones, stand on things instead of beside them
    anchor = { el, place, fx: opts.fx }; onArrive = then || null;
  }
  const target = () => (anchor ? clampPt(...Object.values(anchorPoint(anchor))) : free);

  (function moveLoop(now) {
    requestAnimationFrame(moveLoop);
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    const t = target();
    const dx = t.x - pos.x, dy = t.y - pos.y, dist = Math.hypot(dx, dy);
    let vx = 0, vy = 0;
    if (dist > 0.6) {
      if (reduceMotion) pos = { ...t };
      else {
        const speed = Math.min(230, 45 + dist * 1.6);            // eases in near the target
        const step = Math.min(dist, speed * dt);
        pos.x += (dx / dist) * step; pos.y += (dy / dist) * step;
        vx = (dx / dist) * step / Math.max(dt, 1e-3); vy = (dy / dist) * step / Math.max(dt, 1e-3);
      }
    }
    bot.setVelocity(vx, vy);
    const moving = Math.hypot(vx, vy) > 6;
    if (wasMoving && !moving && onArrive) { const f = onArrive; onArrive = null; f(); }
    wasMoving = moving;

    const { w, h } = size();
    companion.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;
    companion.classList.toggle("flip", pos.x + w / 2 < innerWidth / 2);   // bubble on the roomier side
    companion.classList.toggle("drop", pos.y < 150);                       // near the top: bubble hangs lower
    companion.classList.toggle("moving", moving);
  })(performance.now());
  addEventListener("resize", () => { free = clampPt(free.x, free.y); pos = clampPt(pos.x, pos.y); });

  /* ---------------- behaviour per section ---------------- */
  // where Rafiq goes in each section, what mood, which gesture on arrival
  const SECTION_BEHAVIOUR = {
    hero:       { mood: "idle",    gesture: "wave",  go: (then) => narrow() ? goTo(innerWidth, NAV + 20, then) : goToFrac(0.74, 0.42, then) },
    about:      { mood: "curious", gesture: "nod",   go: (then) => anchorTo(document.querySelector("#about .h2"), "right", {}, then) },
    work:       { mood: "curious", gesture: "point", go: (then) => anchorTo(document.querySelector("#work .h2"), "right", {}, then) },
    experience: { mood: "think",   gesture: null,    go: (then) => anchorTo(document.querySelector("#experience .h2"), "right", {}, then) },
    stack:      { mood: "happy",   gesture: "spin",  go: (then) => anchorTo(document.querySelector("#stack .h2"), "right", {}, then) },
    contact:    { mood: "happy",   gesture: "wave",  go: (then) => anchorTo($("emailBtn"), "right", {}, then) },
  };
  let section = "hero", sectionTimer, moodTimer, hoverProject = -1;
  const sectionMood = () => (SECTION_BEHAVIOUR[section] || {}).mood || "idle";
  function enterSection(id) {
    section = id;
    const b = SECTION_BEHAVIOUR[id] || {};
    clearTimeout(sectionTimer);
    sectionTimer = setTimeout(() => {
      bot.setMood(b.mood || "idle");
      if (isOpen()) { if (b.gesture) bot.gesture(b.gesture); return; }
      b.go && b.go(() => b.gesture && bot.gesture(b.gesture));
      say(pick(id), label(id));
    }, 380);
  }
  addEventListener("site:section", (e) => enterSection(e.detail.id));

  // projects: fly/walk onto the hovered card, point, tell something about it
  addEventListener("site:project", (e) => {
    const i = e.detail.index, p = P.projects[i];
    hoverProject = i;
    clearTimeout(sectionTimer);
    bot.setMood("listen");
    const r = e.detail.el.getBoundingClientRect();
    bot.lookAtPoint(r.left + r.width * 0.3, r.top + r.height / 2);
    if (isOpen()) return;
    anchorTo(e.detail.el, "top", { fx: 0.9 }, () => hoverProject === i && bot.gesture("point"));
    say(p.noteAr || p.note, p.title);
  });
  addEventListener("site:project-leave", (e) => { if (hoverProject === e.detail.index) hoverProject = -1; bot.clearLook(); bot.setMood(sectionMood()); });
  addEventListener("site:hint", (e) => {
    clearTimeout(sectionTimer); bot.setMood("happy");
    if (!isOpen()) { anchorTo(e.detail.el, "top", { fx: 0.5 }, () => bot.gesture("bounce")); say(pick(e.detail.key), label(e.detail.key)); }
  });
  addEventListener("site:copied", () => { bot.setMood("happy"); bot.gesture("bounce"); say(M.copied, label("copied")); });

  // double-click / double-tap anywhere: Rafiq comes to you
  addEventListener("dblclick", (e) => {
    if (e.target.closest("a, button, input, .chat, .project")) return;
    const { w, h } = size();
    bot.setMood("happy"); clearTimeout(sectionTimer);
    goTo(e.clientX - w / 2, e.clientY - h * 0.85, () => bot.gesture("wave"));
    say(pick("come"), label("come"));
  });

  // hovering Rafiq makes it smile
  const hit = $("botHit");
  hit.addEventListener("pointerenter", () => bot.setHover(true));
  hit.addEventListener("pointerleave", () => bot.setHover(false));

  // idle: little strolls/flights around the page, then a nap in the corner
  let idleTimer, strollTimer, dozing = false;
  const wake = () => {
    if (dozing) { dozing = false; bot.setMood(sectionMood()); bot.gesture("bounce"); }
    clearTimeout(idleTimer); clearTimeout(strollTimer);
    strollTimer = setTimeout(function stroll() {
      if (isOpen() || dozing || hoverProject >= 0) return;
      if (narrow()) goTo(Math.random() < 0.5 ? 0 : innerWidth, NAV + Math.random() * (innerHeight * 0.6), () => bot.gesture("nod"));
      else goToFrac(0.08 + Math.random() * 0.84, 0.2 + Math.random() * 0.6, () => bot.gesture(Math.random() < 0.5 ? "nod" : "bounce"));
      strollTimer = setTimeout(stroll, 9000 + Math.random() * 5000);
    }, 12000);
    idleTimer = setTimeout(() => {
      if (isOpen()) return;
      clearTimeout(strollTimer);
      const hm = home(); goTo(hm.x, hm.y);
      dozing = true; bot.setMood("sleepy"); say(pick("idle"), label("idle"));
    }, 40000);
  };
  ["scroll", "pointermove", "keydown", "touchstart"].forEach((ev) => addEventListener(ev, wake, { passive: true }));
  wake();

  /* =====================================================================
     KNOWLEDGE BASE + ANSWER ENGINE (Egyptian Arabic / English)
     ===================================================================== */
  const norm = (s) => s.toLowerCase()
    .replace(/[ً-ْـ]/g, "")
    .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
    .replace(/[^\p{L}\p{N}\s+#.]/gu, " ").replace(/\s+/g, " ").trim();
  const STOP = new Set("the a an is are was do does did what which who how about tell me his her their ahmed ahmeds of in on for to and or with any you your can could please i want know show give some has have get".split(" "));
  const tokens = (s) => norm(s).split(" ").filter((w) => w.length > 1 && !STOP.has(w));
  const list = (arr, ar) => arr.length < 2 ? arr.join("") : ar ? arr.slice(0, -1).join("، ") + " و" + arr.at(-1) : arr.slice(0, -1).join(", ") + " and " + arr.at(-1);
  const yearsAr = (n) => n === 1 ? "سنة" : n === 2 ? "سنتين" : `${n} سنين`;

  const pr = P.profile;
  const nowJob = P.experience[0];
  const jobs = P.experience.filter((j) => !/degree|certif/i.test(j.period));
  const techs = [...new Set([...P.stack.flatMap((g) => g.items), ...P.projects.flatMap((p) => p.stack)])];
  const techUsage = (t) => P.projects.filter((p) => p.stack.some((s) => norm(s) === norm(t)) || norm(p.text).includes(norm(t)));

  const INTENTS = [
    { id: "greet", en: ["hi", "hello", "hey", "good morning", "good evening", "yo"], ar: ["مرحبا", "اهلا", "السلام", "هاي", "صباح", "مساء", "ازيك", "عامل ايه"],
      a: (ar) => ar ? `أهلاً بيك! أنا ${A.nameAr}، مساعد أحمد. اسألني عن الخبرة أو المشاريع أو الأدوات.` : `Hi! I'm ${A.name}, Ahmed's assistant. Ask me about Ahmed's experience, projects or skills.` },
    { id: "about", en: ["who", "about", "introduce", "summary", "background", "yourself", "profile", "bio"], ar: ["مين", "من هو", "عرفني", "نبذه", "خلفيه", "عن احمد", "تعريف", "احكيلي"],
      a: (ar) => ar ? `${P.fullName} — ${P.role} من ${pr.locationAr}، وفي رصيده خبرة أكتر من ${yearsAr(pr.years)} في علوم البيانات والبيانات الضخمة والذكاء الاصطناعي. الشغل الحالي: ${nowJob.role} في ${nowJob.org}، والتركيز على الـagents وأنظمة RAG وفهم المستندات العربي.`
                     : `${P.fullName} is an ${P.role} from ${P.location} with ${pr.years}+ years across data science, big data and AI. Currently ${nowJob.role} at ${nowJob.org}, focused on AI agents, RAG systems and Arabic document AI.`, go: "about" },
    { id: "current", en: ["current", "now", "job", "work at", "works at", "company", "position", "title", "employer", "role"], ar: ["بيشتغل", "يشتغل", "شغال", "وظيفه", "حاليا", "شركه", "منصب", "الشغل الحالي", "دلوقتي"],
      a: (ar) => ar ? `الشغل الحالي: ${nowJob.role} في ${nowJob.org}.` : `Ahmed is currently ${nowJob.role} at ${nowJob.org}. ${nowJob.text}`, go: "experience" },
    { id: "experience", en: ["experience", "years", "career", "worked", "history", "jobs", "roles", "companies"], ar: ["خبره", "خبرت", "خبرات", "سنين", "سنوات", "سنه", "كام سنه", "اشتغل", "مسيره"],
      a: (ar) => ar ? `خبرة أحمد أكتر من ${yearsAr(pr.years)}: ${jobs.map((j) => `${j.role} في ${j.org} (${j.period === "Now" ? "دلوقتي" : j.period})`).join("، وقبلها ")}.`
                    : `Ahmed has ${pr.years}+ years of experience: ${jobs.map((j) => `${j.role} at ${j.org} (${j.period})`).join("; ")}.`, go: "experience" },
    { id: "education", en: ["degree", "study", "studied", "university", "education", "graduate", "biomedical", "college", "school"], ar: ["دراسه", "درس", "جامعه", "تعليم", "تخرج", "بكالوريوس", "طبيه", "كليه"],
      a: (ar) => ar ? `الدراسة: ${pr.educationAr}. ومشروع التخرج كان كرسي متحرك بيتحكم فيه بالصوت، وخد امتياز.` : `Ahmed holds a ${pr.education}. The graduation project was a voice-controlled wheelchair, graded Excellent.`, go: "experience" },
    { id: "projects", en: ["projects", "project", "portfolio", "built", "build", "made", "work samples", "best", "proud", "favorite", "showcase"], ar: ["مشاريع", "مشروع", "عمل ايه", "اعمال", "انجازات", "احسن", "اهم"],
      a: (ar) => {
        const top = P.projects.slice(0, 4).map((p) => p.title);
        return ar ? `في شغل أحمد ${P.projects.length} مشاريع. أهمهم: ${list(top, true)}. اسألني عن أي واحد بالاسم وأنا أحكيلك.`
                  : `Ahmed has built ${P.projects.length} systems. Highlights: ${list(top)}. Ask me about any of them by name.`;
      }, go: "work" },
    { id: "skills", en: ["skills", "stack", "tools", "technologies", "tech", "programming", "frameworks", "good at", "expertise", "specialize"], ar: ["مهارات", "ادوات", "تقنيات", "بيعرف", "برمجه", "تخصص", "شاطر", "العده"],
      a: (ar) => ar ? `أهم الأدوات في شغل أحمد: ${P.stack.map((g) => `${g.group}: ${g.items.slice(0, 4).join("، ")}`).join(" — ")}.`
                    : `Ahmed's toolbox: ${P.stack.map((g) => `${g.group} — ${g.items.slice(0, 4).join(", ")}`).join("; ")}.`, go: "stack" },
    { id: "contact", en: ["contact", "email", "hire", "reach", "linkedin", "github", "available", "open to", "message", "talk", "work together", "freelance"], ar: ["تواصل", "اتواصل", "ايميل", "بريد", "توظيف", "لينكد", "اكلمه", "اكلم", "اوصل", "متاح", "رقم"],
      a: (ar) => ar ? `تقدر تبعت لأحمد على ${P.email}، أو من LinkedIn وGitHub تحت خالص في الصفحة. ومتاح لفرص جديدة.` : `You can reach Ahmed at ${P.email}, or via LinkedIn and GitHub at the bottom of the page. Ahmed is open to new opportunities.`, go: "contact" },
    { id: "cv", en: ["cv", "resume", "résumé"], ar: ["سي في", "سي ڤي", "السيره"],
      a: (ar) => ar ? "السي ڤي موجود في زرار View CV فوق في أول الصفحة." : "The CV is one click away: the View CV button at the top of the page.", go: "hero" },
    { id: "location", en: ["where", "based", "live", "location", "country", "city", "from"], ar: ["فين", "مكان", "ساكن", "بلد", "منين"],
      a: (ar) => ar ? `أحمد من ${pr.locationAr}، والشغل الحالي مع ${nowJob.org}.` : `Ahmed is based in ${P.location} and currently works with ${nowJob.org}.` },
    { id: "certs", en: ["certificate", "certificates", "certification", "courses", "course", "diploma"], ar: ["شهادات", "شهاده", "كورسات", "كورس", "دبلومه"],
      a: (ar) => ar ? `الشهادات: ${pr.certificatesAr}` : `Ahmed's certificates: ${list(pr.certificates)}.` },
    { id: "languages", en: ["speak", "spoken", "languages", "language", "arabic", "english"], ar: ["بيتكلم", "لغات", "لغه"],
      a: (ar) => ar ? `اللغات: ${pr.languagesAr.join(" و")}.` : `Ahmed speaks ${list(pr.languages)}.` },
    { id: "assistant", en: ["are you", "your name", "robot", "bot", "how do you work", "who made you"], ar: ["انت مين", "اسمك", "روبوت", "مين عملك"],
      a: (ar) => ar ? `أنا ${A.nameAr}، روبوت معمول مخصوص للموقع ده. بجاوب من ملف أحمد ومشاريع أحمد.` : `I'm ${A.name}, the assistant built for this site. I answer from Ahmed's profile and projects.` },
    { id: "thanks", en: ["thanks", "thank you", "thx", "great", "awesome", "cool"], ar: ["شكرا", "تسلم", "جميل", "حلو", "ميرسي", "تمام"],
      a: (ar) => ar ? "العفو! لو عندك سؤال تاني أنا موجود." : "Anytime! Anything else you'd like to know?" },
  ];

  function scoreIntent(q, intent) {
    let s = 0;
    for (const k of [...intent.en, ...intent.ar]) {
      const nk = norm(k);
      if ((" " + q + " ").includes(" " + nk + " ")) s += nk.includes(" ") ? 3 : 2;
      else if (nk.length > 3 && q.includes(nk)) s += 1;
    }
    return s;
  }
  function scoreProject(qt, p) {
    let s = 0;
    const title = tokens(p.title), kind = tokens(p.kind), stack = p.stack.flatMap(tokens), text = tokens(p.text);
    for (const w of qt) {
      if (title.includes(w)) s += 3;
      if (stack.includes(w)) s += 1.5;
      if (kind.includes(w)) s += 1.5;
      if (text.includes(w)) s += 0.5;
    }
    return s;
  }
  const TOPICS = [
    { re: /\b(agent|agents|agentic)\b|وكيل|وكلاء|ايجنت/, en: "AI agents", ar: "الـagents" },
    { re: /\brag\b|retrieval|vector|embedding|استرجاع/, en: "RAG", ar: "أنظمة RAG" },
    { re: /\bocr\b|arabic text|document|invoice|مستند|فاتوره|فواتير|ocr/, en: "OCR & document AI", ar: "الـOCR وفهم المستندات" },
    { re: /voice|speech|whisper|صوت/, en: "speech AI", ar: "الذكاء الاصطناعي الصوتي" },
    { re: /health|medical|cancer|diabetes|طبي|سرطان|سكر/, en: "healthcare ML", ar: "الموديلات الطبية" },
  ];

  function projectAnswer(p, i, ar) {
    const metric = p.metric && p.metric.value !== "—" ? p.metric : null;
    return {
      text: ar ? `${p.title}: ${p.textAr || p.text}${metric ? ` والنتيجة: ${metric.value} (${metric.label}).` : ""}`
               : `${p.title} — ${p.text} Built with ${list(p.stack)}.${metric ? ` Result: ${metric.value} — ${metric.label}.` : ""}`,
      go: "work", project: i, link: p.url && p.url !== "#" ? p.url : null,
    };
  }

  // Arabic unless the visitor clearly wrote an English sentence
  const wantsArabic = (q) => isArabic(q) || !/[a-z]{2,}[^a-z]+[a-z]{2,}/i.test(q);

  const EMPTY = { ar: "اكتب سؤالك وأنا أجاوبك.", en: "Type a question and I'll answer it." };
  const FALLBACK = { ar: "مش متأكد من دي. جرّب تسألني عن الخبرة، أو المشاريع، أو الأدوات، أو إزاي تتواصل مع أحمد.",
                     en: "I'm not sure about that one. Try asking about Ahmed's experience, projects, skills, or how to get in touch." };
  function techAnswer(tech, ar) {
    const used = techUsage(tech).map((p) => p.title);
    return { go: used.length ? "work" : "stack", project: used.length ? P.projects.findIndex((p) => p.title === used[0]) : null,
      text: ar ? `أيوه، ${tech} من الأدوات اللي في شغل أحمد${used.length ? `، واتستخدمت في: ${used.join("، ")}` : ""}.`
               : `Yes — ${tech} is part of Ahmed's toolkit${used.length ? `, used in ${list(used)}` : ""}.` };
  }
  function topicAnswer(topic, ar) {
    const hits = P.projects.filter((p) => topic.re.test(norm(p.title + " " + p.kind + " " + p.text + " " + p.stack.join(" "))));
    hits.sort((x, y) => topic.re.test(norm(y.title + " " + y.kind)) - topic.re.test(norm(x.title + " " + x.kind)));  // name match first
    if (!hits.length) return null;
    return { go: "work", project: P.projects.indexOf(hits[0]),
      text: ar ? `في ${topic.ar}، عند أحمد: ${hits.map((p) => p.title).join("، ")}. أبرزهم ${hits[0].title}: ${hits[0].textAr || hits[0].text}`
               : `On ${topic.en}, Ahmed built ${list(hits.map((p) => p.title))}. ${hits[0].title}: ${hits[0].text}` };
  }

  function answer(question) {
    const ar = wantsArabic(question);
    const q = norm(question), qt = tokens(question);
    if (!q) return { text: ar ? EMPTY.ar : EMPTY.en };

    const ranked = P.projects.map((p, i) => ({ p, i, s: scoreProject(qt, p) })).sort((a, b) => b.s - a.s);
    const bestIntent = INTENTS.map((it) => ({ it, s: scoreIntent(q, it) })).sort((a, b) => b.s - a.s)[0];
    const titleHit = qt.some((w) => tokens(ranked[0].p.title).includes(w));

    // 1) "does Ahmed know X?" — technology lookup (unless a project is named)
    const tech = techs.find((t) => { const nt = norm(t); return nt.length > 1 && (" " + q + " ").includes(" " + nt + " "); });
    const techBlocked = bestIntent.s > 0 && ["contact", "cv", "greet"].includes(bestIntent.it.id);
    if (tech && !titleHit && !techBlocked) return techAnswer(tech, ar);

    // 2) a specific project named or strongly described
    if (ranked[0].s >= 3 && ranked[0].s > (bestIntent.s || 0)) return projectAnswer(ranked[0].p, ranked[0].i, ar);

    // "does Ahmed know <something not listed>?" — answer honestly
    const askTool = question.match(/\b(?:know|knows|use|uses|used|familiar with|experience with|work with|worked with)\s+([A-Za-z][\w.+#-]{1,30})/i)
                 || question.match(/(?:بيعرف|يعرف|بيستخدم|استخدم|اشتغل على|اشتغل ب)\s*([A-Za-z][\w.+#-]{1,30})/);
    if (askTool && !TOPICS.some((t) => t.re.test(norm(askTool[1])))) {
      const tool = askTool[1], near = P.stack.flatMap((g) => g.items).slice(0, 4);
      return { go: "stack",
        text: ar ? `${tool} مش في قايمة الأدوات اللي هنا. الأقرب: ${near.join("، ")}. وممكن تسأل أحمد مباشرة من قسم التواصل.`
                 : `${tool} isn't on Ahmed's listed toolkit. Closest matches: ${list(near)}. You can ask Ahmed directly via the contact section.` };
    }

    // 3) a topic (agents, RAG, OCR...) maps to matching projects
    const topic = TOPICS.find((t) => t.re.test(q));
    if (topic && bestIntent.s < 3) { const t = topicAnswer(topic, ar); if (t) return t; }

    // 4) general intents
    if (bestIntent.s > 0) return { text: bestIntent.it.a(ar), go: bestIntent.it.go };
    if (ranked[0].s >= 1.5) return projectAnswer(ranked[0].p, ranked[0].i, ar);

    return { fallback: true, text: ar ? FALLBACK.ar : FALLBACK.en };
  }

  async function remoteAnswer(question) {
    if (!A.endpoint) return null;
    try {
      const res = await fetch(A.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question, profile: P }) });
      if (!res.ok) return null;
      const data = await res.json();
      return data && data.answer ? { text: String(data.answer) } : null;
    } catch { return null; }
  }

  /* ---------------- chat UI ---------------- */
  function addMsg(text, who, extra) {
    const el = document.createElement("div");
    el.className = `msg from-${who}`;
    el.dir = isArabic(text) ? "rtl" : "ltr";
    el.innerHTML = `<p>${esc(text)}</p>`
      + (extra && extra.link ? `<a href="${esc(extra.link)}" target="_blank" rel="noopener">${isArabic(text) ? "شوف الكود ←" : "View the code →"}</a>` : "");
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }
  function typingDots() {
    const el = document.createElement("div"); el.className = "msg from-bot typing"; el.innerHTML = "<span></span><span></span><span></span>";
    log.appendChild(el); log.scrollTop = log.scrollHeight; return el;
  }
  function spotlight(i) {
    const card = document.querySelector(`[data-project="${i}"]`); if (!card) return;
    card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    card.classList.remove("spotlight"); void card.offsetWidth; card.classList.add("spotlight");
    setTimeout(() => card.classList.remove("spotlight"), 2600);
  }

  let busy = false;
  async function ask(question) {
    question = question.trim(); if (!question || busy) return;
    busy = true;
    addMsg(question, "user");
    input.value = "";
    bot.setMood("think"); bot.clearLook();
    const dots = typingDots();
    const started = performance.now();
    const res = (await remoteAnswer(question)) || answer(question);
    await new Promise((r) => setTimeout(r, Math.max(0, 550 - (performance.now() - started))));
    dots.remove();
    addMsg(res.text, "bot", res);
    typing = true; setTimeout(() => (typing = false), Math.min(4500, res.text.length * 30));
    bot.setMood(res.fallback ? "curious" : "happy"); bot.gesture(res.fallback ? "nod" : "bounce");
    setTimeout(() => bot.setMood("listen"), 1800);
    if (res.project != null) setTimeout(() => spotlight(res.project), 450);
    else if (res.go && res.go !== window.__activeSection?.()) {
      const t = $(res.go);
      if (t && !narrow()) setTimeout(() => t.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" }), 450);
    }
    busy = false;
  }

  function renderChips() {
    chips.innerHTML = A.suggestions.map((s) => `<button type="button" class="chip-q" dir="${isArabic(s) ? "rtl" : "ltr"}">${esc(s)}</button>`).join("");
    chips.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => ask(b.textContent)));
  }

  let greeted = false;
  function openChat() {
    chat.classList.add("open"); companion.classList.add("chatting");
    chat.setAttribute("aria-hidden", "false");
    bot.setMood("listen");
    const hm = home(); goTo(hm.x, hm.y, () => bot.gesture("bounce"));   // walks/flies to its spot under the chat
    if (!greeted) { greeted = true; addMsg(A.greeting, "bot"); renderChips(); }
    setTimeout(() => input.focus({ preventScroll: true }), 250);
  }
  function closeChat() {
    chat.classList.remove("open"); companion.classList.remove("chatting");
    chat.setAttribute("aria-hidden", "true");
    bot.setMood(sectionMood());
    const b = SECTION_BEHAVIOUR[section]; b && b.go && b.go();
  }
  hit.addEventListener("click", () => (isOpen() ? closeChat() : openChat()));
  $("askBtn").addEventListener("click", openChat);
  $("chatClose").addEventListener("click", closeChat);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen()) closeChat(); });
  form.addEventListener("submit", (e) => { e.preventDefault(); ask(input.value); });
  input.addEventListener("focus", () => bot.setMood("listen"));
  input.addEventListener("input", () => {
    bot.setMood("listen");
    const r = input.getBoundingClientRect(); bot.lookAtPoint(r.left + 40, r.top);
    clearTimeout(moodTimer); moodTimer = setTimeout(() => bot.clearLook(), 1200);
  });

  // first hello: start near the bottom corner, then head to the hero spot
  pos = home();
  setTimeout(() => {
    SECTION_BEHAVIOUR.hero.go(() => bot.gesture("wave"));
    say(pick("hero"), label("hello"));
  }, reduceMotion ? 300 : 1200);

  window.Assistant = { ask, answer, openChat, closeChat, say, goTo, anchorTo };
})();
