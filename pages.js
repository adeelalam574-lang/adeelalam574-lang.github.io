// One small animation for each page
(function () {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (id) => document.getElementById(id);

  // About: a magnifying glass over a crowd of companies
  const lens = $("lens");
  if (lens) {
    const html = "dream begin curious brave focus grow learn create build explore imagine hustle patience courage progress spark believe rise shine adapt persist discover wonder evolve improve practise commit deliver inspire connect listen ask try <b>keep going</b> stumble recover refine polish launch climb reach stretch aspire ambition purpose passion clarity balance momentum discipline honesty trust respect kindness gratitude hope faith resilience grit effort craft detail quality insight vision mindset energy action start finish celebrate share teach lead support uplift dare leap bloom flourish thrive breakthrough possibility opportunity tomorrow today onward upward steady bold calm sharp humble hungry ready";
    lens.querySelectorAll("p").forEach((p) => (p.innerHTML = html));
    let touched = false;
    const move = (x, y) => {
      lens.style.setProperty("--x", x + "px");
      lens.style.setProperty("--y", y + "px");
    };
    lens.addEventListener("pointermove", (e) => {
      touched = true;
      const box = lens.getBoundingClientRect();
      move(e.clientX - box.left, e.clientY - box.top);
    });
    (function wander(t) {
      if (touched || still) return;
      move(lens.clientWidth * (0.5 + 0.35 * Math.sin(t / 1300 || 0)), 150 + 70 * Math.sin(t / 700 || 0));
      requestAnimationFrame(wander);
    })(0);
  }

  // Services: floating boxes you can drag, throw and click
  const play = $("play");
  if (play) {
    let held = null, hover = null, moved = false, last;
    const items = [...play.querySelectorAll(".box")].map((el, i) => {
      const b = { el, x: 0, y: 0, vx: (i % 2 ? 1 : -1) * (0.5 + i * 0.1), vy: i % 3 ? 0.6 : -0.6 };
      el.addEventListener("pointerdown", (e) => {
        held = b; moved = false; last = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY };
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener("pointermove", (e) => {
        if (held !== b) return;
        if (Math.hypot(e.clientX - last.sx, e.clientY - last.sy) > 6) moved = true;
        if (!moved) return;
        b.vx = e.clientX - last.x; b.vy = e.clientY - last.y;
        b.x += b.vx; b.y += b.vy;
        last.x = e.clientX; last.y = e.clientY;
        if (still) place(b);
      });
      el.addEventListener("pointerup", () => (held = null));
      el.addEventListener("pointercancel", () => (held = null));
      el.addEventListener("mouseenter", () => (hover = b));
      el.addEventListener("mouseleave", () => (hover = null));
      el.addEventListener("click", () => {
        if (moved) { moved = false; return; }
        const card = $(el.dataset.go);
        card.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
        card.classList.add("found");
        setTimeout(() => card.classList.remove("found"), 2500);
      });
      return b;
    });
    const place = (b) => {
      b.x = Math.max(0, Math.min(b.x, play.clientWidth - b.el.offsetWidth));
      b.y = Math.max(0, Math.min(b.y, play.clientHeight - b.el.offsetHeight - 40));
      b.el.style.translate = `${b.x}px ${b.y}px`;
    };
    const cols = play.clientWidth < 600 ? 2 : 3;
    items.forEach((b, i) => {
      b.x = ((i % cols) * play.clientWidth) / cols + 15;
      b.y = Math.floor(i / cols) * 110 + 30;
      place(b);
    });
    (function float() {
      if (still) return;
      items.forEach((b) => {
        if (b === held || b === hover) return;
        b.x += b.vx; b.y += b.vy;
        if (b.x <= 0 || b.x >= play.clientWidth - b.el.offsetWidth) b.vx *= -1;
        if (b.y <= 0 || b.y >= play.clientHeight - b.el.offsetHeight - 40) b.vy *= -1;
        // a thrown box slowly calms down
        if (Math.hypot(b.vx, b.vy) > 1.2) { b.vx *= 0.97; b.vy *= 0.97; }
      });
      // boxes bounce off each other
      items.forEach((a, i) => items.slice(i + 1).forEach((b) => {
        const dx = b.x - a.x, dy = b.y - a.y;
        const ox = (dx > 0 ? a : b).el.offsetWidth - Math.abs(dx);
        const oy = (dy > 0 ? a : b).el.offsetHeight - Math.abs(dy);
        if (ox <= 0 || oy <= 0) return;
        const axis = ox < oy ? "x" : "y", v = "v" + axis;
        const push = (Math.sign(b[axis] - a[axis]) || 1) * Math.min(ox, oy) / 2;
        a[axis] -= push; b[axis] += push;
        [a[v], b[v]] = [b[v], a[v]];
      }));
      items.forEach(place);
      requestAnimationFrame(float);
    })();
  }

  // Journey: the road draws itself
  const trail = $("trail");
  if (trail) {
    const length = trail.getTotalLength();
    let start;
    function walk(now) {
      start = start || now;
      const p = still ? 1 : Math.min((now - start) / 4000, 1);
      const at = trail.getPointAtLength(length * p);
      trail.style.strokeDashoffset = 1 - p;
      $("walker").setAttribute("transform", `translate(${at.x} ${at.y})`);
      if (p < 1) requestAnimationFrame(walk);
    }
    requestAnimationFrame(walk);
  }

  // Beyond: code types itself and the little page appears
  const code = $("code");
  if (code) {
    const steps = [
      ["<h4>My first idea</h4>\n", "<h4>My first idea</h4>"],
      ["<p>Learn, build, break, fix.</p>\n", "<p>Learn, build, break, fix.</p>"],
      ["<div class='picture'></div>\n", "<i></i>"],
      ["<button>It works!</button>", "<span>It works!</span>"],
    ];
    let s = 0, c = 0;
    (function type() {
      if (s === steps.length) return;
      const text = steps[s][0];
      code.textContent += still ? text : text[c];
      if (still || ++c === text.length) {
        $("mini").insertAdjacentHTML("beforeend", steps[s][1]);
        s++; c = 0;
      }
      setTimeout(type, still ? 0 : 55);
    })();
  }

  // Contact: open the envelope
  const env = $("env");
  if (env) {
    env.addEventListener("click", () => env.classList.toggle("open"));
    setTimeout(() => env.classList.add("open"), 1200);
  }
})();

// On phones, keep the current page's link visible in the menu
const active = document.querySelector("nav a.on");
if (active) active.parentElement.scrollLeft = active.offsetLeft - active.parentElement.offsetLeft - 20;
