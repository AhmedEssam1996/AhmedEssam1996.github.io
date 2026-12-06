/* =========================================================================
   PAGE — renders content.js into the page, reveals, nav and site events.
   The 3D world behind the page lives in scene.js; Rafiq in robot.js +
   assistant.js (they listen to the site:* events emitted here).
   ========================================================================= */
(() => {
  "use strict";
  const P = window.PORTFOLIO;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad2 = (n) => String(n).padStart(2, "0");
  const arrow = `<svg class="arrow" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const diag = `<svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11l6-6M6 5h5v5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  // headline words, each in its own mask so it can rise into view
  const words = (text, accentIdx = -1) => text.split(" ").map((w, i) =>
    `<span class="w"><span class="wi${i === accentIdx ? " grad" : ""}" style="--i:${i}">${esc(w)}</span></span>`).join(" ");
  const kicker = (n, label) => `<div class="kicker reveal"><span class="k-num">${n}</span><span class="k-line"></span><span>${esc(label)}</span></div>`;

  const heroWords = P.hero.headline.join(" ").split(" ");
  const yearsStat = `${P.profile.years}+`;
  const jobs = P.experience.filter((j) => !/degree|certif/i.test(j.period));

  document.getElementById("app").innerHTML = `
  <section class="hero" id="hero" data-section="hero">
    <div class="hero-inner">
      <span class="tag reveal"><i class="dot"></i>${esc(P.hero.tag)}</span>
      <h1 class="hero-title rise">${heroWords.map((w, i) => `<span class="w"><span class="wi${i === 1 ? " grad" : ""}" style="--i:${i}">${esc(w)}</span></span>`).join(" ")}</h1>
      <p class="lede reveal" style="--d:.5s">${esc(P.hero.summary)}</p>
      <div class="hero-actions reveal" style="--d:.65s">
        <a href="#work" class="btn btn-primary">See my work ${arrow}</a>
        <a href="${esc(P.cvUrl)}" class="btn btn-ghost" data-say="cv" target="_blank" rel="noopener">View CV</a>
      </div>
    </div>
    <dl class="stats reveal" style="--d:.8s">
      <div><dt>${yearsStat}</dt><dd>Years in data &amp; AI</dd></div>
      <div><dt>${P.projects.length}</dt><dd>AI systems built</dd></div>
      <div><dt>${P.profile.certificates.length}</dt><dd>Certificates</dd></div>
      <div><dt>AR·EN</dt><dd>Languages</dd></div>
    </dl>
    <a class="scroll-hint" href="#about" aria-label="Scroll to About"><span></span></a>
  </section>

  <section class="panel" id="about" data-section="about">
    <div class="panel-copy">
      ${kicker("01", "About")}
      <h2 class="h2 rise">${words(P.about.headline.join(" "), 1)}</h2>
      <p class="lede reveal">${esc(P.about.summary)}</p>
      <div class="caps">
        ${P.about.capabilities.map((c, i) => `
          <article class="glass cap reveal" style="--d:${i * 0.08}s">
            <span class="num">${pad2(i + 1)}</span>
            <div><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></div>
          </article>`).join("")}
      </div>
    </div>
  </section>

  <section class="panel" id="work" data-section="work">
    <div class="panel-copy wide">
      ${kicker("02", "Selected work")}
      <h2 class="h2 rise">${words("Systems that ship", 2)}</h2>
      <p class="lede reveal">Taken from a notebook to production — agents, retrieval, Arabic document AI and the models underneath.</p>
      <div class="projects">
        ${P.projects.map((p, i) => `
          <article class="glass project reveal" data-project="${i}" style="--d:${(i % 4) * 0.06}s">
            <span class="num">${pad2(i + 1)}</span>
            <div class="p-main">
              <span class="kind">${esc(p.kind)}</span>
              <h3>${esc(p.title)}</h3>
              <p>${esc(p.text)}</p>
              <div class="stack-row">${p.stack.map((s) => `<span class="mini">${esc(s)}</span>`).join("")}</div>
            </div>
            <div class="metric"><b>${esc(p.metric.value)}</b><span>${esc(p.metric.label)}</span></div>
            ${p.url && p.url !== "#" ? `<a class="go" href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="Open ${esc(p.title)}">${diag}</a>` : ""}
          </article>`).join("")}
      </div>
    </div>
  </section>

  <section class="panel" id="experience" data-section="experience">
    <div class="panel-copy">
      ${kicker("03", "Experience")}
      <h2 class="h2 rise">${words("Where I've built", 2)}</h2>
      <div class="timeline">
        ${P.experience.map((j, i) => `
          <article class="job reveal" style="--d:${i * 0.07}s">
            <span class="node" aria-hidden="true"></span>
            <span class="period">${esc(j.period)}</span>
            <h3>${esc(j.role)}</h3>
            <span class="org">${esc(j.org)}</span>
            <p>${esc(j.text)}</p>
          </article>`).join("")}
      </div>
    </div>
  </section>

  <section class="panel" id="stack" data-section="stack">
    <div class="panel-copy">
      ${kicker("04", "Toolbox")}
      <h2 class="h2 rise">${words("The toolbox", 1)}</h2>
      <p class="lede reveal">What I reach for, grouped by where it sits in the life of a model.</p>
      <div class="stack-grid">
        ${P.stack.map((g, i) => `
          <div class="glass stack-col reveal" style="--d:${i * 0.08}s">
            <div class="eyebrow"><span>${esc(g.group)}</span><span>${pad2(i + 1)}</span></div>
            <ul>${g.items.map((it) => `<li>${esc(it)}</li>`).join("")}</ul>
          </div>`).join("")}
      </div>
    </div>
  </section>

  <section class="contact" id="contact" data-section="contact">
    ${kicker("05", "Contact")}
    <h2 class="h2 xl rise">${words("Let's build something smart", 3)}</h2>
    <p class="lede reveal">Roles, collaborations, or a hard AI problem that needs a second pair of eyes.</p>
    <button class="btn btn-primary email-btn reveal" id="emailBtn" type="button">${esc(P.email)} ${arrow}</button>
    <div class="links reveal">
      ${P.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ${diag}</a>`).join("")}
      <a href="${esc(P.cvUrl)}" data-say="cv" target="_blank" rel="noopener">CV ${diag}</a>
    </div>
  </section>`;

  document.title = `${P.name} — ${P.role}`;
  document.getElementById("brandName").textContent = P.name;
  document.getElementById("footName").textContent = `${P.fullName} · ${P.role}`;
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------------- reveals (fade/rise) ---------------- */
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); revealIO.unobserve(e.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal, .rise").forEach((el) => revealIO.observe(el));
  requestAnimationFrame(() => document.body.classList.add("loaded"));

  /* ---------------- nav + scroll progress ---------------- */
  const nav = document.querySelector(".nav");
  const navLinks = [...document.querySelectorAll(".pill-nav a")];
  const bar = document.getElementById("progress");
  const onScroll = () => {
    nav.classList.toggle("scrolled", scrollY > 20);
    const max = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // glass highlight follows the pointer
  document.addEventListener("pointermove", (e) => {
    const g = e.target.closest && e.target.closest(".glass");
    if (!g) return;
    const r = g.getBoundingClientRect();
    g.style.setProperty("--mx", `${e.clientX - r.left}px`);
    g.style.setProperty("--my", `${e.clientY - r.top}px`);
  });

  /* ---------------- site events (assistant.js + scene.js listen) ---------------- */
  const emit = (type, detail) => dispatchEvent(new CustomEvent(type, { detail }));
  document.querySelectorAll("[data-project]").forEach((el) => {
    const i = +el.dataset.project;
    el.addEventListener("pointerenter", () => emit("site:project", { index: i, el }));
    el.addEventListener("pointerleave", () => emit("site:project-leave", { index: i }));
  });
  document.querySelectorAll("[data-say]").forEach((el) => {
    const fire = () => emit("site:hint", { key: el.dataset.say, el });
    el.addEventListener("pointerenter", fire);
    el.addEventListener("focus", fire);
  });
  document.getElementById("emailBtn").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(P.email); emit("site:copied", {}); }
    catch { location.href = `mailto:${P.email}`; }
  });

  /* ---------------- section tracking ---------------- */
  let activeSection = "hero";
  const sectionIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const id = e.target.dataset.section;
      if (id === activeSection) return;
      activeSection = id;
      document.body.dataset.section = id;
      navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${id}`));
      emit("site:section", { id });
    });
  }, { rootMargin: "-45% 0px -45% 0px" });
  document.querySelectorAll("[data-section]").forEach((s) => sectionIO.observe(s));
  document.body.dataset.section = "hero";

  window.__activeSection = () => activeSection;
})();
