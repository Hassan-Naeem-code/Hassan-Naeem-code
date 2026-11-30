/* ==============================
   Hassan Naeem — Portfolio JS
   ============================== */

(() => {
  'use strict';

  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Nav: mobile toggle ---------- */
  const navToggle = $('#nav-toggle');
  const navMenu   = $('#nav-menu');

  if (navToggle && navMenu) {
    const setOpen = (open, { returnFocus = false } = {}) => {
      navMenu.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (!open && returnFocus) navToggle.focus();
    };

    navToggle.addEventListener('click', () =>
      setOpen(!navMenu.classList.contains('is-open'))
    );
    $$('.nav__link', navMenu).forEach(link =>
      link.addEventListener('click', () => setOpen(false))
    );
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && navMenu.classList.contains('is-open')) {
        setOpen(false, { returnFocus: true });
      }
    });
    document.addEventListener('click', e => {
      if (
        navMenu.classList.contains('is-open') &&
        !navMenu.contains(e.target) &&
        !navToggle.contains(e.target)
      ) {
        setOpen(false);
      }
    });
  }

  /* ---------- Nav: shadow on scroll + back-to-top ---------- */
  const nav   = $('#nav');
  const toTop = $('#to-top');
  const onScroll = () => {
    nav?.classList.toggle('is-scrolled', window.scrollY > 20);
    toTop?.classList.toggle('is-visible', window.scrollY > 400);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Nav: active link on scroll ---------- */
  const navLinks = $$('.nav__link');
  const linkMap  = new Map(
    navLinks.map(link => [link.getAttribute('href')?.slice(1), link])
  );

  const spy = new IntersectionObserver(
    entries => {
      entries.forEach(e => {
        const link = linkMap.get(e.target.id);
        if (!link || !e.isIntersecting) return;
        navLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
      });
    },
    { rootMargin: '-45% 0px -50% 0px' }
  );
  $$('section[id]').forEach(s => spy.observe(s));

  /* ---------- Reveal on scroll ---------- */
  const revealEls = $$('[data-reveal]');
  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('is-visible'));
  } else {
    const revealer = new IntersectionObserver(
      entries => {
        entries.forEach(e => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
            revealer.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach(el => revealer.observe(el));
  }
  // Printing should never produce blank, not-yet-revealed sections.
  window.addEventListener('beforeprint', () =>
    revealEls.forEach(el => el.classList.add('is-visible'))
  );

  /* ---------- Cursor glow ---------- */
  /* Eases toward the pointer and stops the rAF loop once it settles, so
     nothing runs while the mouse is idle. Skipped on touch and reduced motion. */
  const glow = $('#cursor-glow');
  if (glow && window.matchMedia('(pointer: fine)').matches && !reducedMotion.matches) {
    let tx = 0, ty = 0, cx = 0, cy = 0, running = false;

    const step = () => {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      glow.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
      if (Math.abs(tx - cx) > 0.5 || Math.abs(ty - cy) > 0.5) {
        requestAnimationFrame(step);
      } else {
        running = false;
      }
    };

    window.addEventListener('mousemove', e => {
      tx = e.clientX;
      ty = e.clientY;
      glow.style.opacity = '0.6';
      if (!running) {
        running = true;
        requestAnimationFrame(step);
      }
    }, { passive: true });
  }

  /* ---------- Skill-card spotlight ---------- */
  $$('.skill-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* ---------- Hero: live agent trace ---------- */
  /* Replays a few illustrative agent runs (plan → tool → result → answer).
     The HTML already holds a finished run, so without JS or with reduced
     motion the panel simply stays as it is. Pauses while off-screen or while
     the tab is hidden, so it never burns CPU nobody is looking at. */
  const agent = $('.agent');
  const agentLog = $('#agent-log');
  if (agent && agentLog && !reducedMotion.matches) {
    const SCENARIOS = [
      {
        task: 'Find 20 dentists in Austin with no website',
        lines: [
          ['plan', 'search → verify → rank by fit'],
          ['tool', 'search_leads(trade="dentists", city="Austin, TX")'],
          ['ok', '184 businesses · 31 with no website'],
          ['tool', 'verify_contacts(ids=top_20)'],
          ['ok', 'phones ring-tested · 18 reachable'],
          ['answer', '18 verified leads, ranked for web design.'],
        ],
      },
      {
        task: 'Why did checkout fail for order #4821?',
        lines: [
          ['plan', 'read logs → match runbook → find root cause'],
          ['tool', 'query_logs(order=4821, window="1h")'],
          ['ok', '3 retries · each returned 402 card_declined'],
          ['tool', 'retrieve(index="runbooks", k=4)'],
          ['ok', 'match: "declined cards: do not retry" (0.91)'],
          ['answer', 'The card was declined. Stop retrying 402s.'],
        ],
      },
      {
        task: 'Summarize our refund policy, with sources',
        lines: [
          ['plan', 'retrieve → rerank → answer with citations'],
          ['tool', 'retrieve(index="policies", k=8)'],
          ['ok', '8 chunks found · reranked to the best 3'],
          ['tool', 'llm.generate(cite=true, temperature=0)'],
          ['ok', 'grounded in 3 sources · 0 unsupported claims'],
          ['answer', 'Full refund within 30 days, prorated after. [1][2][3]'],
        ],
      },
    ];
    const CLASS = { plan: 'plan', tool: 'tool', ok: 'ok', answer: 'answer' };
    const TAG = { plan: 'plan', tool: 'tool', ok: 'result', answer: 'answer' };
    const taskText = $('#agent-task-text');
    const stepEl = $('#agent-step');
    const tokEl = $('#agent-tokens');
    const msEl = $('#agent-ms');
    const fmt = n => n.toLocaleString('en-US');

    let onScreen = false;
    let wake = null;
    const resumeIfReady = () => {
      if (onScreen && !document.hidden && wake) { const w = wake; wake = null; w(); }
    };
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; resumeIfReady(); })
      .observe(agent);
    document.addEventListener('visibilitychange', resumeIfReady);

    const ready = () => (onScreen && !document.hidden)
      ? Promise.resolve()
      : new Promise(res => { wake = res; });
    const sleep = async ms => {
      await new Promise(res => setTimeout(res, ms));
      await ready();
    };

    const typeInto = async (el, text, speed) => {
      for (let i = 1; i <= text.length; i++) {
        el.textContent = text.slice(0, i);
        await sleep(speed);
      }
    };

    const run = async () => {
      let n = 1; // the HTML already shows scenario 0, so start with the next one
      await sleep(2600);
      for (;;) {
        const sc = SCENARIOS[n % SCENARIOS.length];
        agent.classList.add('is-fading');
        await sleep(500);
        agentLog.textContent = '';
        taskText.textContent = '';
        agent.classList.remove('is-fading');
        let tokens = 0, ms = 0;
        stepEl.textContent = `step 0/${sc.lines.length}`;
        tokEl.textContent = '0 tok';
        msEl.textContent = '0 ms';

        await typeInto(taskText, sc.task, 28);
        await sleep(350);

        for (const [i, [kind, text]] of sc.lines.entries()) {
          const li = document.createElement('li');
          li.className = `agent__line agent__line--${CLASS[kind]} is-typing`;
          const tag = document.createElement('span');
          tag.className = 'agent__tag';
          tag.textContent = TAG[kind];
          const body = document.createElement('span');
          body.className = 'agent__text';
          li.append(tag, body);
          agentLog.append(li);

          await typeInto(body, text, kind === 'tool' ? 14 : 20);
          li.classList.remove('is-typing');

          tokens += 90 + Math.round(text.length * 3.1 + Math.random() * 60);
          ms += kind === 'tool' ? 280 + Math.round(Math.random() * 420) : 90 + Math.round(Math.random() * 120);
          stepEl.textContent = `step ${i + 1}/${sc.lines.length}`;
          tokEl.textContent = `${fmt(tokens)} tok`;
          msEl.textContent = `${fmt(ms)} ms`;
          await sleep(kind === 'tool' ? 520 : 380);
        }
        await sleep(3200);
        n++;
      }
    };
    run();
  }

  /* ---------- Year ---------- */
  const yr = $('#year');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- Email link ---------- */
  /* The address is stored base64-encoded in data-email and turned into a
     mailto at runtime. This only deters naive HTML scrapers; it is not a
     secret. Without JS the links fall back to #contact. */
  $$('.email-link').forEach(el => {
    const encoded = el.dataset.email;
    if (!encoded) return;
    try {
      const email = atob(encoded);
      el.href = 'mailto:' + email;
      const label = el.querySelector('.email-link__text');
      if (label) label.textContent = email;
    } catch (e) {
      /* fail silently */
    }
  });
})();
