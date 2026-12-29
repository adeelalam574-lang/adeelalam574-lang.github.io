// Dots come together and then turn into the photo
const canvas = document.getElementById("portrait");
const ctx = canvas && canvas.getContext("2d");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const SIZE = 600; // canvas size
const GAP = 7; // space between dots (smaller = more dots)
const photo = new Image();
let dots = [];
let startTime = 0;
let frame;

photo.onload = function () {
  if (reduceMotion) {
    ctx.drawImage(photo, 0, 0, SIZE, SIZE);
    return;
  }

  // Read the colour of the photo at every dot position
  ctx.drawImage(photo, 0, 0, SIZE, SIZE);
  const pixels = ctx.getImageData(0, 0, SIZE, SIZE).data;

  for (let y = 0; y < SIZE; y += GAP) {
    for (let x = 0; x < SIZE; x += GAP) {
      const i = (y * SIZE + x) * 4;
      dots.push({
        x: x,
        y: y,
        color: `rgb(${pixels[i]}, ${pixels[i + 1]}, ${pixels[i + 2]})`,
      });
    }
  }
  new IntersectionObserver(
    function (items, watcher) {
      if (items[0].isIntersecting) {
        watcher.disconnect();
        setTimeout(start, 300);
      }
    },
    { threshold: 0.4 },
  ).observe(canvas);
  ctx.clearRect(0, 0, SIZE, SIZE);
};

function start() {
  cancelAnimationFrame(frame);
  // give every dot a new random starting point
  dots.forEach(function (dot) {
    dot.fromX = Math.random() * SIZE;
    dot.fromY = Math.random() * SIZE;
  });
  startTime = performance.now();
  frame = requestAnimationFrame(draw);
}

function draw(now) {
  const seconds = (now - startTime) / 1000;
  const move = Math.min(seconds / 2.5, 1); // 0 to 1 in 2.5 seconds
  const ease = 1 - Math.pow(1 - move, 3); // slow down at the end
  const fade = Math.min(Math.max(seconds - 2.5, 0), 1); // then show the photo

  ctx.clearRect(0, 0, SIZE, SIZE);
  dots.forEach(function (dot) {
    ctx.fillStyle = dot.color;
    ctx.fillRect(
      dot.fromX + (dot.x - dot.fromX) * ease,
      dot.fromY + (dot.y - dot.fromY) * ease,
      6,
      6,
    );
  });

  ctx.globalAlpha = fade;
  ctx.drawImage(photo, 0, 0, SIZE, SIZE);
  ctx.globalAlpha = 1;

  if (fade < 1) frame = requestAnimationFrame(draw);
}

if (canvas) photo.src = PHOTO;

// Progress bar at the top
window.addEventListener(
  "scroll",
  function () {
    const total = document.documentElement.scrollHeight - window.innerHeight;
    document.getElementById("progress").style.width =
      (window.scrollY / total) * 100 + "%";
  },
  { passive: true },
);

if (!reduceMotion) {
  // Sections appear while scrolling
  const watcher = new IntersectionObserver(
    function (items) {
      items.forEach(function (item) {
        if (item.isIntersecting) {
          item.target.classList.remove("hide");
          watcher.unobserve(item.target);
        }
      });
    },
    { threshold: 0.15 },
  );

  document.querySelectorAll(".reveal").forEach(function (element) {
    element.classList.add("hide");
    watcher.observe(element);
  });

  // Cards tilt towards the mouse
  document.querySelectorAll(".tilt").forEach(function (card) {
    card.addEventListener("mousemove", function (event) {
      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      card.style.transform = `perspective(700px) rotateX(${-y * 10}deg) rotateY(${x * 10}deg)`;
    });
    card.addEventListener("mouseleave", function () {
      card.style.transform = "";
    });
  });
}

if (!reduceMotion) {
  // Ripple when a button is clicked
  document.querySelectorAll(".btn").forEach(function (button) {
    button.addEventListener("click", function (event) {
      const box = button.getBoundingClientRect();
      const circle = document.createElement("span");
      circle.className = "ripple";
      circle.style.left = event.clientX - box.left + "px";
      circle.style.top = event.clientY - box.top + "px";
      button.appendChild(circle);
      setTimeout(function () {
        circle.remove();
      }, 700);
    });
  });
}

// Network background: dots are businesses, lines are connections
(function () {
  if (reduceMotion || !document.querySelector(".hero")) return;

  const hero = document.querySelector(".hero");
  const net = document.getElementById("network");
  const pen = net.getContext("2d");
  const mouse = { x: -999, y: -999 };
  let points = [];
  let visible = true;
  let running = false;

  function setup() {
    net.width = hero.clientWidth;
    net.height = hero.clientHeight;
    const count = window.innerWidth < 850 ? 25 : 55; // fewer dots on mobile
    points = [];
    for (let i = 0; i < count; i++) {
      points.push({
        x: Math.random() * net.width,
        y: Math.random() * net.height,
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.6,
      });
    }
  }

  function line(a, b, limit) {
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    if (distance > limit) return;
    pen.strokeStyle = `rgba(134, 172, 208, ${(1 - distance / limit) * 0.6})`;
    pen.beginPath();
    pen.moveTo(a.x, a.y);
    pen.lineTo(b.x, b.y);
    pen.stroke();
  }

  function animate() {
    if (!visible) {
      running = false;
      return;
    } // stop when hero is off screen
    pen.clearRect(0, 0, net.width, net.height);
    points.forEach(function (p, i) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > net.width) p.vx *= -1;
      if (p.y < 0 || p.y > net.height) p.vy *= -1;
      pen.fillStyle = "#f0a04b";
      pen.fillRect(p.x - 2, p.y - 2, 4, 4);
      for (let j = i + 1; j < points.length; j++) line(p, points[j], 130);
      line(p, mouse, 180);
    });
    requestAnimationFrame(animate);
  }

  function run() {
    if (!running) {
      running = true;
      animate();
    }
  }

  hero.addEventListener("mousemove", function (e) {
    const box = hero.getBoundingClientRect();
    mouse.x = e.clientX - box.left;
    mouse.y = e.clientY - box.top;
  });
  hero.addEventListener("mouseleave", function () {
    mouse.x = mouse.y = -999;
  });
  window.addEventListener("resize", setup);

  new IntersectionObserver(function (items) {
    visible = items[0].isIntersecting;
    if (visible) run();
  }).observe(hero);

  setup();
  run();
})();
