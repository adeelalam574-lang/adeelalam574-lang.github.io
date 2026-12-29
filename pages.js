// One small animation for each page
(function () {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (id) => document.getElementById(id);

  // About: dots gather into a word, and scatter away from the pointer
  const spell = $("spell");
  if (spell) {
    const pen = spell.getContext("2d");
    const words = ["CURIOUS", "PATIENT", "LEARNING"];
    const mouse = { x: -999, y: -999 };
    let dots = [],
      w = 0,
      n = 0,
      since = 0;
    const h = 360;
    function build() {
      w = spell.width = spell.clientWidth;
      spell.height = h;
      pen.font = `800 ${Math.min(150, w / 6)}px Syne, sans-serif`;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.fillText(words[n], w / 2, h / 2);
      const data = pen.getImageData(0, 0, w, h).data;
      const gap = w < 600 ? 4 : 6;
      const spots = [];
      for (let y = 0; y < h; y += gap)
        for (let x = 0; x < w; x += gap)
          if (data[(y * w + x) * 4 + 3] > 128) spots.push({ x, y });
      dots = spots.map((s, i) => {
        const d = dots[i] || {
          x: Math.random() * w,
          y: Math.random() * h,
          vx: 0,
          vy: 0,
        };
        d.tx = s.x;
        d.ty = s.y;
        return d;
      });
    }
    spell.addEventListener("pointermove", (e) => {
      const box = spell.getBoundingClientRect();
      mouse.x = e.clientX - box.left;
      mouse.y = e.clientY - box.top;
    });
    spell.addEventListener("pointerleave", () => (mouse.x = mouse.y = -999));
    function draw(now) {
      if (!still && (!since || now - since > 4500)) {
        if (since) n = (n + 1) % words.length;
        since = now;
        build();
      }
      pen.clearRect(0, 0, w, h);
      dots.forEach((d, i) => {
        const dx = d.x - mouse.x,
          dy = d.y - mouse.y;
        const near = Math.hypot(dx, dy);
        if (near < 70) {
          d.vx += (dx / (near || 1)) * 2.5;
          d.vy += (dy / (near || 1)) * 2.5;
        }
        d.vx = (d.vx + (d.tx - d.x) * 0.02) * 0.86;
        d.vy = (d.vy + (d.ty - d.y) * 0.02) * 0.86;
        d.x += d.vx;
        d.y += d.vy;
        pen.fillStyle = i % 9 ? "#f7f5f1" : "#f0a04b";
        pen.fillRect(d.x, d.y, 3, 3);
      });
      if (!still) requestAnimationFrame(draw);
    }
    document.fonts.ready.then(() => {
      if (still) {
        build();
        dots.forEach((d) => ((d.x = d.tx), (d.y = d.ty)));
      }
      requestAnimationFrame(draw);
    });
  }

  // Services: floating boxes you can drag, throw and click
  const play = $("play");
  if (play) {
    let held = null,
      hover = null,
      moved = false,
      last;
    const items = [...play.querySelectorAll(".box")].map((el, i) => {
      const b = {
        el,
        x: 0,
        y: 0,
        vx: (i % 2 ? 1 : -1) * (0.5 + i * 0.1),
        vy: i % 3 ? 0.6 : -0.6,
      };
      el.addEventListener("pointerdown", (e) => {
        held = b;
        moved = false;
        last = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY };
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener("pointermove", (e) => {
        if (held !== b) return;
        if (Math.hypot(e.clientX - last.sx, e.clientY - last.sy) > 6)
          moved = true;
        if (!moved) return;
        b.vx = e.clientX - last.x;
        b.vy = e.clientY - last.y;
        b.x += b.vx;
        b.y += b.vy;
        last.x = e.clientX;
        last.y = e.clientY;
        if (still) place(b);
      });
      el.addEventListener("pointerup", () => (held = null));
      el.addEventListener("pointercancel", () => (held = null));
      el.addEventListener("mouseenter", () => (hover = b));
      el.addEventListener("mouseleave", () => (hover = null));
      el.addEventListener("click", () => {
        if (moved) {
          moved = false;
          return;
        }
        const card = $(el.dataset.go);
        card.scrollIntoView({
          behavior: still ? "auto" : "smooth",
          block: "center",
        });
        card.classList.add("found");
        setTimeout(() => card.classList.remove("found"), 2500);
      });
      return b;
    });
    const place = (b) => {
      b.x = Math.max(0, Math.min(b.x, play.clientWidth - b.el.offsetWidth));
      b.y = Math.max(
        0,
        Math.min(b.y, play.clientHeight - b.el.offsetHeight - 40),
      );
      b.el.style.translate = `${b.x}px ${b.y}px`;
    };
    const cols = play.clientWidth < 600 ? 2 : 3;
    items.forEach((b, i) => {
      b.x = ((i % cols) * play.clientWidth) / cols + 15;
      b.y = Math.floor(i / cols) * 122 + 20;
      place(b);
    });
    (function float() {
      if (still) return;
      items.forEach((b) => {
        if (b === held || b === hover) return;
        b.x += b.vx;
        b.y += b.vy;
        if (b.x <= 0 || b.x >= play.clientWidth - b.el.offsetWidth) b.vx *= -1;
        if (b.y <= 0 || b.y >= play.clientHeight - b.el.offsetHeight - 40)
          b.vy *= -1;
        // a thrown box slowly calms down
        if (Math.hypot(b.vx, b.vy) > 1.2) {
          b.vx *= 0.97;
          b.vy *= 0.97;
        }
      });
      // boxes bounce off each other
      items.forEach((a, i) =>
        items.slice(i + 1).forEach((b) => {
          const dx = b.x - a.x,
            dy = b.y - a.y;
          const ox = (dx > 0 ? a : b).el.offsetWidth - Math.abs(dx);
          const oy = (dy > 0 ? a : b).el.offsetHeight - Math.abs(dy);
          if (ox <= 0 || oy <= 0) return;
          const axis = ox < oy ? "x" : "y",
            v = "v" + axis;
          const push =
            ((Math.sign(b[axis] - a[axis]) || 1) * Math.min(ox, oy)) / 2;
          a[axis] -= push;
          b[axis] += push;
          [a[v], b[v]] = [b[v], a[v]];
        }),
      );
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
      [
        "<p>Learn, build, break, fix.</p>\n",
        "<p>Learn, build, break, fix.</p>",
      ],
      ["<div class='picture'></div>\n", "<i></i>"],
      ["<button>It works!</button>", "<span>It works!</span>"],
    ];
    let s = 0,
      c = 0;
    (function type() {
      if (s === steps.length) return;
      const text = steps[s][0];
      code.textContent += still ? text : text[c];
      if (still || ++c === text.length) {
        $("mini").insertAdjacentHTML("beforeend", steps[s][1]);
        s++;
        c = 0;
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
if (active)
  active.parentElement.scrollLeft =
    active.offsetLeft - active.parentElement.offsetLeft - 20;

// Home: a slow radar sweep finds the "right prospects" among many
(function () {
  const radar = document.getElementById("radar");
  if (!radar) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pen = radar.getContext("2d");
  let w, h, people;
  function setup() {
    w = radar.width = radar.clientWidth;
    h = radar.height = radar.clientHeight;
    people = Array.from({ length: w < 600 ? 45 : 110 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      right: i % 6 === 0,
      lit: 0,
    }));
  }
  function draw(now) {
    const cx = w * 0.72,
      cy = h * 0.45;
    const sweep = (now / 2200) % (Math.PI * 2);
    const reach = Math.hypot(w, h);
    pen.clearRect(0, 0, w, h);
    pen.strokeStyle = "rgba(43,58,70,0.09)";
    for (let r = 120; r < reach; r += 120) {
      pen.beginPath();
      pen.arc(cx, cy, r, 0, 7);
      pen.stroke();
    }
    for (let i = 0; i < 30; i++) {
      pen.fillStyle = `rgba(169,99,63,${0.09 * (1 - i / 30)})`;
      pen.beginPath();
      pen.moveTo(cx, cy);
      pen.arc(cx, cy, reach, sweep - (i + 1) * 0.02, sweep - i * 0.02);
      pen.fill();
    }
    people.forEach((p) => {
      const angle =
        (Math.atan2(p.y - cy, p.x - cx) + Math.PI * 2) % (Math.PI * 2);
      if (Math.abs(angle - sweep) < 0.05) p.lit = 1;
      p.lit *= 0.99;
      const found = p.right && p.lit > 0.05;
      pen.fillStyle = found
        ? "#a9633f"
        : `rgba(43,58,70,${0.18 + p.lit * 0.4})`;
      pen.beginPath();
      pen.arc(p.x, p.y, found ? 5 : 3, 0, 7);
      pen.fill();
      if (found) {
        pen.strokeStyle = `rgba(169,99,63,${p.lit})`;
        pen.beginPath();
        pen.arc(p.x, p.y, 8 + (1 - p.lit) * 22, 0, 7);
        pen.stroke();
      }
    });
    if (!still) requestAnimationFrame(draw);
  }
  window.addEventListener("resize", setup);
  setup();
  requestAnimationFrame(draw);
})();

// Education: give a card a swing on hover or tap, without replaying its entrance
document.querySelectorAll(".tag").forEach((tag) => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let swinging;
  const swing = () => {
    if (swinging && swinging.playState === "running") return;
    swinging = tag.animate(
      { rotate: ["0deg", "10deg", "-7deg", "4deg", "-2deg", "0deg"] },
      { duration: 1400, easing: "ease-in-out" },
    );
  };
  tag.addEventListener("pointerenter", swing);
  tag.addEventListener("click", swing);
});
