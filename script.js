// Dots come together and then turn into the photo
const canvas = document.getElementById("portrait");
const ctx = canvas && canvas.getContext("2d");
const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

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
}
