/* Not Another Monday — site interactions */

// Live store listings. While a link is empty, its badge reads "Coming soon"
// and tapping it shows a message instead of going nowhere.
const STORE_LINKS = {
  ios: "https://apps.apple.com/app/id6809999070",
  android: "https://play.google.com/store/apps/details?id=com.chookychasinglife.notanothermonday",
};

(() => {
  const doc = document.documentElement;
  const body = document.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Touch screens and narrow layouts skip the expensive extras (parallax,
  // particles, leave-fade) that make scrolling stutter on phones.
  const lite = window.matchMedia("(hover: none), (max-width: 900px)").matches;

  /* ---------- Page enter / leave ---------- */

  window.__namReady = true;
  const markReady = () => body.classList.add("is-ready");
  requestAnimationFrame(markReady);
  setTimeout(markReady, 80);
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) body.classList.remove("is-leaving");
    body.classList.add("is-ready");
  });

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || reduceMotion || lite) return;
    // A button handler already took over (e.g. the "Coming soon" Google Play
    // badge), or the link only points within this page: no fade-out.
    if (e.defaultPrevented || a.getAttribute("href").startsWith("#")) return;
    if (a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    if (a.hasAttribute("download") || a.protocol === "mailto:") return;
    e.preventDefault();
    body.classList.add("is-leaving");
    setTimeout(() => (location.href = a.href), 260);
  });

  /* ---------- Nav ---------- */

  const nav = document.querySelector(".nav");
  const toggle = document.querySelector(".nav-toggle");
  const progress = document.querySelector(".progress");

  const onScroll = () => {
    const y = window.scrollY;
    nav?.classList.toggle("is-scrolled", y > 20);
    if (progress) {
      const max = doc.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
    }
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  toggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  nav?.querySelectorAll(".nav-links a").forEach((a) =>
    a.addEventListener("click", () => {
      nav.classList.remove("is-open");
      toggle?.setAttribute("aria-expanded", "false");
    })
  );
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav?.classList.contains("is-open")) {
      nav.classList.remove("is-open");
      toggle?.setAttribute("aria-expanded", "false");
      toggle?.focus();
    }
  });

  /* ---------- Toast ---------- */

  let toastEl;
  let toastTimer;
  const toast = (msg) => {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    requestAnimationFrame(() => toastEl.classList.add("is-on"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-on"), 3200);
  };

  /* ---------- Store buttons ---------- */

  const isAndroid = /android/i.test(navigator.userAgent);

  // Android waitlist (until Google Play is live): badges and links jump to the form
  const waitlist = document.querySelector("[data-waitlist]");
  if (waitlist && STORE_LINKS.android) {
    waitlist.remove();
    document.querySelectorAll("[data-waitlist-link]").forEach((el) => el.remove());
  }
  const openWaitlist = () => {
    const wl = document.querySelector("[data-waitlist]");
    if (!wl) return false;
    wl.classList.add("is-in");
    wl.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    setTimeout(() => wl.querySelector('input[type="email"]')?.focus({ preventScroll: true }), reduceMotion ? 0 : 600);
    return true;
  };
  document.querySelectorAll("[data-waitlist-link]").forEach((a) =>
    a.addEventListener("click", (e) => {
      if (openWaitlist()) e.preventDefault();
    })
  );

  document.querySelectorAll("[data-store]").forEach((btn) => {
    // "auto" buttons (Start free / Start 7-day free trial) follow the visitor's phone
    let key = btn.dataset.store;
    if (key === "auto") key = isAndroid ? "android" : "ios";
    const href = STORE_LINKS[key];
    if (href) {
      btn.setAttribute("href", href);
      btn.setAttribute("target", "_blank");
      btn.setAttribute("rel", "noopener");
      return;
    }
    if (btn.classList.contains("store")) {
      btn.classList.add("is-soon");
      const small = btn.querySelector("small");
      if (small) small.textContent = "Coming soon to";
      btn.setAttribute("aria-label", key === "ios" ? "Coming soon to the App Store" : "Coming soon to Google Play");
    }
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      if (key === "android" && openWaitlist()) return;
      toast(key === "ios" ? "Coming soon to the App Store 🌱" : "Coming soon to Google Play. We’re almost there 🌱");
    });
  });

  // Android visitors (until Google Play is live) get one "Join the Android
  // waitlist" button first, instead of a badge that can't take them anywhere
  if (isAndroid && !STORE_LINKS.android) doc.classList.add("is-android-waitlist");
  else if (isAndroid) document.querySelectorAll(".stores").forEach((el) => el.classList.add("android-first"));

  /* ---------- Split headlines ---------- */

  document.querySelectorAll("[data-split]").forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    el.classList.add("split");
    const base = Number(el.dataset.delay || 0);
    words.forEach((word, i) => {
      const w = document.createElement("span");
      w.className = "w";
      const inner = document.createElement("span");
      inner.textContent = word;
      inner.style.setProperty("--d", `${base + i * 70}ms`);
      w.appendChild(inner);
      el.appendChild(w);
      if (i < words.length - 1) el.appendChild(document.createTextNode(" "));
    });
    el.setAttribute("aria-label", words.join(" "));
  });

  /* ---------- Reveal on scroll ----------
     Position-based instead of IntersectionObserver thresholds: an element
     reveals as soon as its top edge enters the viewport, or if it is already
     above it. Very tall blocks (a whole policy on a phone) and fast jumps
     (anchor links, scrollbar drags) can't get stuck invisible. */

  const scrollChecks = [];
  let pending = [...document.querySelectorAll("[data-reveal], .split, .reward, .timeline, [data-count]")];
  scrollChecks.push(() => {
    if (!pending.length) return;
    const vh = window.innerHeight;
    const limit = lite ? vh * 1.25 : vh * 0.92;
    pending = pending.filter((el) => {
      const r = el.getBoundingClientRect();
      if (r.top >= limit && r.height < vh) return true;
      el.classList.add("is-in");
      if (el.hasAttribute("data-count")) countUp(el);
      return false;
    });
  });

  let checkQueued = false;
  const runChecks = () => {
    checkQueued = false;
    scrollChecks.forEach((fn) => fn());
  };
  const queueChecks = () => {
    if (checkQueued) return;
    checkQueued = true;
    requestAnimationFrame(runChecks);
    setTimeout(() => checkQueued && runChecks(), 120); // rAF is paused in background tabs
  };
  ["scroll", "resize", "load", "hashchange", "orientationchange"].forEach((evt) =>
    window.addEventListener(evt, queueChecks, { passive: true })
  );
  document.fonts?.ready.then(queueChecks);

  function countUp(el) {
    const end = Number(el.dataset.count);
    if (reduceMotion) return (el.textContent = end);
    const dur = 1400;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- Parallax scenery ---------- */

  const parallax = [...document.querySelectorAll("[data-parallax]")];
  if (parallax.length && !reduceMotion && !lite) {
    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      parallax.forEach((el) => {
        const speed = Number(el.dataset.parallax);
        el.style.translate = `0 ${y * speed}px`;
      });
      ticking = false;
    };
    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          requestAnimationFrame(update);
          ticking = true;
        }
      },
      { passive: true }
    );
    update();
  }

  /* ---------- Seeds (floating particles) ---------- */

  document.querySelectorAll("[data-seeds]").forEach((host) => {
    if (reduceMotion || lite) return;
    const n = Number(host.dataset.seeds) || 10;
    for (let i = 0; i < n; i++) {
      const s = document.createElement("i");
      s.className = "seed";
      s.style.left = `${Math.random() * 100}%`;
      s.style.top = `${55 + Math.random() * 45}%`;
      s.style.animationDelay = `${-Math.random() * 14}s`;
      s.style.animationDuration = `${11 + Math.random() * 8}s`;
      const size = 3 + Math.random() * 5;
      s.style.width = s.style.height = `${size}px`;
      host.appendChild(s);
    }
  });

  /* ---------- Hero phone tilt ---------- */

  const stage = document.querySelector(".hero-stage");
  const mainPhone = stage?.querySelector(".phone-main");
  if (stage && mainPhone && !reduceMotion && window.matchMedia("(hover: hover)").matches) {
    stage.addEventListener("pointermove", (e) => {
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      mainPhone.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 10}deg) translateZ(20px)`;
    });
    stage.addEventListener("pointerleave", () => (mainPhone.style.transform = ""));
  }

  /* ---------- Check-in ring demo ---------- */

  const ringCard = document.querySelector("[data-ring]");
  if (ringCard) {
    const ring = ringCard.querySelector(".ring");
    const bar = ringCard.querySelector(".bar");
    const label = ringCard.querySelector(".ring-label .t");
    const countEl = ringCard.querySelector(".ring-label .n");
    const habits = [...ringCard.querySelectorAll(".habit")];
    const C = 628.3;
    const total = habits.length;

    // Burst particles around the ring
    const burst = ringCard.querySelector(".ring-burst");
    for (let i = 0; i < 18; i++) {
      const p = document.createElement("i");
      p.style.setProperty("--a", `${(360 / 18) * i}deg`);
      p.style.setProperty("--dist", `${120 + Math.random() * 50}px`);
      p.style.animationDelay = `${Math.random() * 0.15}s`;
      if (i % 3 === 0) p.style.background = "var(--amber)";
      if (i % 3 === 1) p.style.background = "var(--sage-2)";
      burst.appendChild(p);
    }

    const render = () => {
      const done = habits.filter((h) => h.getAttribute("aria-pressed") === "true").length;
      bar.style.strokeDashoffset = String(C - (C * done) / total);
      countEl.textContent = `${done} / ${total}`;
      const complete = done === total;
      label.textContent = complete ? "Day complete" : done ? "Keep going" : "Move Forward";
      if (complete && !ring.classList.contains("is-done")) {
        ring.classList.remove("is-done");
        void ring.offsetWidth;
        ring.classList.add("is-done");
      } else if (!complete) {
        ring.classList.remove("is-done");
      }
      habits.forEach((h) => {
        const s = h.querySelector(".streak");
        const on = h.getAttribute("aria-pressed") === "true";
        const base = Number(h.dataset.streak);
        s.textContent = `${on ? base + 1 : base} ${on || base !== 1 ? "days" : "day"}`;
      });
    };

    habits.forEach((h) =>
      h.addEventListener("click", () => {
        stopAuto();
        h.setAttribute("aria-pressed", h.getAttribute("aria-pressed") === "true" ? "false" : "true");
        render();
      })
    );

    let autoTimers = [];
    const stopAuto = () => {
      autoTimers.forEach(clearTimeout);
      autoTimers = [];
    };
    let ringStarted = false;
    scrollChecks.push(() => {
      if (ringStarted || ringCard.getBoundingClientRect().top > window.innerHeight * 0.7) return;
      ringStarted = true;
      habits.forEach((h, i) => {
          autoTimers.push(
            setTimeout(() => {
              h.setAttribute("aria-pressed", "true");
              render();
            }, reduceMotion ? 0 : 700 + i * 650)
          );
      });
    });
    render();
  }

  /* ---------- Feature story (sticky phone) ---------- */

  const story = document.querySelector("[data-story]");
  if (story) {
    const steps = [...story.querySelectorAll(".story-step")];
    const shots = [...story.querySelectorAll(".story-stage .screen img")];
    const dots = [...story.querySelectorAll(".story-dots i")];
    const halo = story.querySelector(".halo");
    const halos = [
      "rgba(155,178,147,.45)",
      "rgba(247,220,179,.55)",
      "rgba(155,178,147,.45)",
      "rgba(214,225,205,.8)",
      "rgba(247,220,179,.5)",
    ];
    const setActive = (i) => {
      steps.forEach((s, k) => s.classList.toggle("is-active", k === i));
      shots.forEach((s, k) => s.classList.toggle("is-active", k === i));
      dots.forEach((s, k) => s.classList.toggle("is-active", k === i));
      if (halo) halo.style.background = `radial-gradient(circle, ${halos[i % halos.length]}, transparent 65%)`;
    };
    const stageEl = story.querySelector(".story-stage");
    let current = -1;
    scrollChecks.push(() => {
      if (!stageEl || stageEl.offsetParent === null) return; // phone layout: no sticky phone to drive
      const mid = window.innerHeight / 2;
      let best = 0;
      let bestDist = Infinity;
      steps.forEach((s, k) => {
        const r = s.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - mid);
        if (d < bestDist) {
          bestDist = d;
          best = k;
        }
      });
      if (best !== current) setActive((current = best));
    });
  }

  /* ---------- Gallery drag + arrows ---------- */

  const track = document.querySelector(".gallery-track");
  if (track) {
    let down = false;
    let startX = 0;
    let startLeft = 0;
    let moved = false;
    track.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") return;
      down = true;
      moved = false;
      startX = e.clientX;
      startLeft = track.scrollLeft;
    });
    window.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) {
        moved = true;
        track.classList.add("is-dragging");
      }
      track.scrollLeft = startLeft - dx;
    });
    window.addEventListener("pointerup", () => {
      if (!down) return;
      down = false;
      track.classList.remove("is-dragging");
    });
    track.addEventListener("click", (e) => moved && e.preventDefault(), true);

    const step = () => (track.querySelector(".shot")?.getBoundingClientRect().width || 260) + 32;
    document.querySelector("[data-gallery-prev]")?.addEventListener("click", () =>
      track.scrollBy({ left: -step(), behavior: "smooth" })
    );
    document.querySelector("[data-gallery-next]")?.addEventListener("click", () =>
      track.scrollBy({ left: step(), behavior: "smooth" })
    );
  }

  /* ---------- Legal table of contents scrollspy ---------- */

  const tocLinks = [...document.querySelectorAll(".toc a")];
  if (tocLinks.length) {
    const sections = tocLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
    scrollChecks.push(() => {
      const line = window.innerHeight * 0.3;
      let id = sections[0]?.id;
      sections.forEach((s) => {
        if (s.getBoundingClientRect().top < line) id = s.id;
      });
      tocLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${id}`));
    });
  }

  /* ---------- Android waitlist → MailerLite ---------- */

  const wlForm = document.querySelector(".waitlist-form");
  if (wlForm) {
    const wlMsg = document.querySelector(".wl-msg");
    const wlBtn = wlForm.querySelector(".wl-btn");
    const wlEmail = wlForm.querySelector('input[type="email"]');
    const show = (text, type) => {
      wlMsg.textContent = text;
      wlMsg.className = "wl-msg" + (type ? " is-" + type : "");
    };
    wlForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (wlForm.nam_wl_website && wlForm.nam_wl_website.value) return; // bot
      const value = (wlEmail.value || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        show("Please enter a valid email address.", "error");
        wlEmail.focus();
        return;
      }
      wlBtn.disabled = true;
      show("Adding you…");
      const data = new FormData(wlForm);
      data.delete("nam_wl_website");
      // MailerLite's public form endpoint allows cross-origin requests, so the
      // reply can be read directly. No retry on failure: a retry could send
      // the double-opt-in confirmation email twice.
      fetch(wlForm.action, { method: "POST", body: data })
        .then((r) => r.json().catch(() => ({})))
        .then((res) => {
          if (res && res.success === false) {
            const err = res.errors?.fields?.email?.[0] || "Something went wrong. Please try again.";
            show(err, "error");
            wlBtn.disabled = false;
            return;
          }
          wlForm.reset();
          wlForm.hidden = true;
          show("You’re on the list! Check your inbox and tap the confirm link so we can tell you when it lands on Google Play.", "success");
        })
        .catch(() => {
          show("Couldn’t connect. Please check your connection and try again.", "error");
          wlBtn.disabled = false;
        });
    });
  }

  /* ---------- Homepage mini-FAQ ---------- */

  document.querySelectorAll(".mini-faq .qa").forEach((qa, i) => {
    const btn = qa.querySelector("button");
    const ans = qa.querySelector(".ans");
    ans.id = `mqa-${i}`;
    btn.setAttribute("aria-controls", ans.id);
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", () => {
      const open = !qa.classList.contains("is-open");
      qa.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
  });

  /* ---------- FAQ: accordion, categories, search ---------- */

  const faq = document.querySelector("[data-faq]");
  if (faq) {
    const items = [...faq.querySelectorAll(".qa")];
    const groups = [...faq.querySelectorAll(".faq-group")];
    const catButtons = [...document.querySelectorAll(".cats button")];
    const search = document.querySelector("#faq-search");
    const empty = faq.querySelector(".no-results");
    let activeCat = "all";

    items.forEach((qa, i) => {
      const btn = qa.querySelector("button");
      const ans = qa.querySelector(".ans");
      const id = `qa-${i}`;
      ans.id = id;
      btn.setAttribute("aria-controls", id);
      btn.setAttribute("aria-expanded", "false");
      ans.querySelector(".ans-in").dataset.html = ans.querySelector(".ans-in").innerHTML;
      btn.dataset.text = btn.querySelector("span").textContent;
      btn.addEventListener("click", () => {
        const open = !qa.classList.contains("is-open");
        qa.classList.toggle("is-open", open);
        btn.setAttribute("aria-expanded", String(open));
      });
    });

    // Counts per category
    catButtons.forEach((b) => {
      const cat = b.dataset.cat;
      const n = cat === "all" ? items.length : faq.querySelectorAll(`.faq-group[data-cat="${cat}"] .qa`).length;
      const em = b.querySelector("em");
      if (em) em.textContent = n;
    });

    const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const highlight = (html, q) => {
      if (!q) return html;
      const re = new RegExp(`(${escapeRe(q)})`, "gi");
      return html.replace(/>([^<]+)</g, (m, text) => `>${text.replace(re, "<mark>$1</mark>")}<`);
    };

    const apply = () => {
      const q = (search?.value || "").trim().toLowerCase();
      let visible = 0;
      groups.forEach((g) => {
        const inCat = activeCat === "all" || g.dataset.cat === activeCat;
        let groupVisible = 0;
        g.querySelectorAll(".qa").forEach((qa) => {
          const btn = qa.querySelector("button");
          const inner = qa.querySelector(".ans-in");
          const text = (btn.dataset.text + " " + inner.textContent).toLowerCase();
          const match = inCat && (!q || text.includes(q));
          qa.hidden = !match;
          if (match) groupVisible++;
          const span = btn.querySelector("span");
          span.innerHTML = q ? highlight(`>${btn.dataset.text}<`, q).slice(1, -1) : btn.dataset.text;
          inner.innerHTML = q ? highlight(inner.dataset.html, q) : inner.dataset.html;
          if (q && match) {
            qa.classList.add("is-open");
            btn.setAttribute("aria-expanded", "true");
          }
        });
        g.hidden = groupVisible === 0;
        visible += groupVisible;
      });
      empty?.classList.toggle("is-on", visible === 0);
    };

    catButtons.forEach((b) =>
      b.addEventListener("click", () => {
        activeCat = b.dataset.cat;
        catButtons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        apply();
        const top = faq.getBoundingClientRect().top + window.scrollY - 110;
        if (window.scrollY > top) window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
      })
    );

    let debounce;
    search?.addEventListener("input", () => {
      clearTimeout(debounce);
      debounce = setTimeout(apply, 120);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "/" && document.activeElement !== search && !/input|textarea/i.test(document.activeElement.tagName)) {
        e.preventDefault();
        search?.focus();
      }
    });

    // Open a question directly from a #hash link
    const openFromHash = () => {
      const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
      if (target && target.classList.contains("qa")) {
        target.classList.add("is-open");
        target.querySelector("button")?.setAttribute("aria-expanded", "true");
      }
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    // The browser jumps to #q-… before fonts load and the layout settles, so
    // re-align to the opened question once everything has its final height.
    // Android Chrome also runs its own fragment scroll around load, which
    // cancels a smooth scroll, so jump instantly and repeat briefly — but
    // stop the moment the visitor starts scrolling themselves.
    const hashTarget = location.hash && document.getElementById(location.hash.slice(1));
    if (hashTarget && hashTarget.classList.contains("qa")) {
      let userMoved = false;
      ["touchstart", "wheel", "keydown"].forEach((evt) =>
        window.addEventListener(evt, () => (userMoved = true), { once: true, passive: true })
      );
      const realign = () => {
        if (!userMoved) hashTarget.scrollIntoView({ block: "start", behavior: "instant" });
      };
      const settle = () => [60, 400, 1000].forEach((ms) => setTimeout(realign, ms));
      if (document.readyState === "complete") settle();
      else window.addEventListener("load", settle, { once: true });
      document.fonts?.ready.then(realign);
    }
  }

  /* ---------- Copy email ---------- */

  document.querySelectorAll("[data-copy]").forEach((el) =>
    el.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(el.dataset.copy);
        toast("Email address copied");
      } catch {
        toast(el.dataset.copy);
      }
    })
  );

  runChecks();
  setTimeout(queueChecks, 400);

  /* ---------- Live fasting timer (hero card + Lock Screen) ----------
     A pretend 16-hour fast that started 14½ hours ago, ticking each second. */

  const clocks = [...document.querySelectorAll("[data-fast-clock]")];
  const rings = [...document.querySelectorAll("[data-fast-ring]")];
  if (clocks.length || rings.length) {
    const goal = 16 * 3600;
    const started = Date.now() - (14 * 3600 + 32 * 60 + 8) * 1000;
    const pad = (n) => String(n).padStart(2, "0");
    const tickFast = () => {
      const secs = Math.floor((Date.now() - started) / 1000) % goal;
      const text = `${pad(Math.floor(secs / 3600))}:${pad(Math.floor((secs % 3600) / 60))}:${pad(secs % 60)}`;
      clocks.forEach((el) => (el.textContent = text));
      const left = String(100 - (secs / goal) * 100);
      rings.forEach((r) => r.style.setProperty("stroke-dashoffset", left));
    };
    // Let the rings sweep in from empty once the page has painted.
    setTimeout(tickFast, reduceMotion ? 0 : 500);
    setInterval(() => !document.hidden && tickFast(), 1000);
  }

  /* ---------- Lock Screen style switch ---------- */

  const lock = document.querySelector("[data-lock]");
  if (lock) {
    const dateEl = lock.querySelector("[data-lock-date]");
    if (dateEl) {
      try {
        dateEl.textContent = new Date().toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "long" }).replace(",", "");
      } catch (e) { /* keep the written date */ }
    }
    const buttons = [...lock.querySelectorAll("[data-lock-style]")];
    let userPicked = false;
    const pick = (style) => {
      lock.dataset.style = style;
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lockStyle === style)));
    };
    buttons.forEach((b) => b.addEventListener("click", () => { userPicked = true; pick(b.dataset.lockStyle); }));
    // Show off the three styles once while the section is in view, until someone picks one.
    if (!reduceMotion) {
      const order = ["moss", "light", "dark"];
      let i = 0;
      const timer = setInterval(() => {
        if (userPicked) return clearInterval(timer);
        const r = lock.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight || document.hidden) return;
        i = (i + 1) % order.length;
        pick(order[i]);
      }, 3200);
    }
  }

  /* ---------- Training toolkit tabs ---------- */

  const toolkit = document.querySelector("[data-toolkit]");
  if (toolkit) {
    const tabs = [...toolkit.querySelectorAll(".tk-tab")];
    const panels = [...toolkit.querySelectorAll(".tk-panel")];
    const fronts = [...toolkit.querySelectorAll(".tk-front img")];
    const backs = [...toolkit.querySelectorAll(".tk-back img")];
    const cycleMs = 6500;
    toolkit.style.setProperty("--tk-time", `${cycleMs}ms`);
    let current = 0;
    let auto = !reduceMotion;
    let timer = null;
    const show = (i, focus) => {
      current = i;
      tabs.forEach((t, k) => {
        t.setAttribute("aria-selected", String(k === i));
        t.tabIndex = k === i ? 0 : -1;
        // restart the progress bar
        const bar = t.querySelector(".tk-bar");
        if (bar) { bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = ""; }
      });
      panels.forEach((p, k) => {
        p.hidden = k !== i;
        p.classList.toggle("is-active", k === i);
      });
      fronts.forEach((im, k) => im.classList.toggle("is-active", k === i));
      backs.forEach((im, k) => im.classList.toggle("is-active", k === i));
      toolkit.querySelectorAll("[data-tk-chip]").forEach((c) => c.classList.toggle("is-active", Number(c.dataset.tkChip) === i));
      if (focus) tabs[i].focus();
    };
    const stopAuto = () => {
      auto = false;
      toolkit.classList.remove("is-cycling");
      clearInterval(timer);
    };
    tabs.forEach((t, k) => {
      t.addEventListener("click", () => { stopAuto(); show(k); });
      t.addEventListener("keydown", (e) => {
        const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        stopAuto();
        show((current + dir + tabs.length) % tabs.length, true);
      });
    });
    if (auto) {
      // Only cycle while the section is on screen; start the bar when it first appears.
      let started = false;
      scrollChecks.push(() => {
        if (started || !auto) return;
        const r = toolkit.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.6 && r.bottom > 0) {
          started = true;
          show(0);
          toolkit.classList.add("is-cycling");
          timer = setInterval(() => {
            const r2 = toolkit.getBoundingClientRect();
            if (!auto || document.hidden) return;
            if (r2.bottom < 0 || r2.top > window.innerHeight) return;
            show((current + 1) % tabs.length);
          }, cycleMs);
        }
      });
    }
  }

  /* ---------- Year ---------- */
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
})();
