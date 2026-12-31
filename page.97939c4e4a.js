// Everything on the page can be read and used without this file. It adds the
// moving opening, the large view of the pictures, and the button on the trailer.

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const sparing = navigator.connection?.saveData === true;

// The line at the top gets a ground of its own once the opening has gone.
const top = document.querySelector(".top");
const opening = document.querySelector(".opening");
new IntersectionObserver(([seen]) => top.classList.toggle("solid", !seen.isIntersecting), {
  rootMargin: "-72px 0px 0px",
}).observe(opening);

// The moving opening: only for people who want movement, and it can be held.
const loop = document.querySelector(".behind video");
const hold = document.querySelector(".hold");
if (loop && hold) {
  let held = calm.matches || sparing;
  const show = () => {
    hold.textContent = held ? "Play the film" : "Pause the film";
    if (held) loop.pause();
    else {
      loop.preload = "auto";
      loop.play().catch(() => {});
    }
  };
  loop.addEventListener("playing", () => loop.classList.add("on"));
  hold.addEventListener("click", () => {
    held = !held;
    show();
  });
  calm.addEventListener("change", () => {
    held = calm.matches;
    show();
  });
  new IntersectionObserver(([seen]) => {
    if (held) return;
    if (seen.isIntersecting) loop.play().catch(() => {});
    else loop.pause();
  }).observe(opening);
  hold.hidden = false;
  if (document.readyState === "complete") show();
  else addEventListener("load", show, { once: true });
}

// The trailer starts with one large button; after that the browser's own keys take over.
const trailer = document.querySelector(".trailer video");
const start = document.querySelector(".start");
if (trailer && start) {
  const begin = () => {
    start.hidden = true;
    trailer.controls = true;
    trailer.play().catch(() => {});
    trailer.focus({ preventScroll: true });
  };
  trailer.controls = false;
  start.hidden = false;
  start.addEventListener("click", begin);
  document.querySelector("[data-start-trailer]")?.addEventListener("click", begin);
}

// The star system the game begins in. Each row is a planet: how large its orbit is drawn, how far that is from a circle, where on it the
// planet stands on day 0, how many of our days one round takes, and which way its nearest point lies. All but the first are the numbers the
// game works out for itself (orlo-worlds, system 12231728). Distances are drawn as their square roots, or the inner planets would sit in the star.
const PLANETS = [
  [59.92, 0.0000, 0.7897, 47.30, 2.6491],
  [71.36, 0.0000, 0.4662, 79.89, 3.9685],
  [87.97, 0.0000, 0.2072, 149.68, 0.2492],
  [117.06, 0.0400, 0.3531, 352.65, 1.3182],
  [154.51, 0.0327, 0.0890, 810.88, 3.5823],
  [217.89, 0.0047, 0.8052, 2274.07, 1.0095],
  [297.72, 0.0051, 0.5373, 5801.50, 4.8494],
  [438.38, 0.0137, 0.8508, 18520.90, 3.4563],
  [620.00, 0.0560, 0.0947, 52394.88, 0.7366],
];
const YEAR = PLANETS[3][3]; // Veridian Prime
const FLAT = 0.44; // seen from the side
const SEASONS = [[67.5, "autumn"], [158.8, "winter"], [241.5, "spring"], [326.4, "summer"], [Infinity, "autumn"]]; // in the south, where Threshold lies
const system = document.querySelector(".turning");
const balls = system ? [...system.querySelectorAll(".ball")] : [];
if (balls.length === PLANETS.length) {
  const day = system.querySelector(".day");
  const told = day.querySelector("span");
  const name = system.querySelector(".round text");
  const place = (time) => {
    const k = parseFloat(getComputedStyle(name).fontSize) / 19; // the name is written larger on a small screen
    PLANETS.forEach(([size, e, start, period, near], n) => {
      const mean = 2 * Math.PI * ((start + time / period) % 1);
      let from = mean; // Kepler's equation: a planet is faster where it is nearer to its star
      for (let i = 0; i < 6; i++) from -= (from - e * Math.sin(from) - mean) / (1 - e * Math.cos(from));
      const way = Math.atan2(Math.sqrt(1 - e * e) * Math.sin(from), Math.cos(from) - e) + near;
      const far = size * Math.sqrt(1 - e * Math.cos(from));
      const x = far * Math.sin(way);
      const y = far * Math.cos(way) * FLAT;
      balls[n].setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
      balls[n].querySelector("g").setAttribute("transform", `rotate(${((Math.atan2(-y, -x) * 180) / Math.PI).toFixed(1)})`); // the lit side
      if (period !== YEAR) return;
      name.setAttribute("x", (x * (1 + (22 + 62 * k) / size)).toFixed(1)); // on the side away from the star
      name.setAttribute("y", (y * (1 + (14 + 16 * k) / (size * FLAT)) + 5 * k).toFixed(1));
    });
    const now = time % YEAR;
    told.textContent = `Day ${Math.floor(now) + 1}: ${SEASONS.find(([until]) => now < until)[1]} where Threshold lies.`;
  };
  // Time goes by as the page is scrolled: a year while this part comes and goes. Nothing moves by itself.
  const mark = document.querySelector("#planets");
  let asked = false;
  const turn = () => {
    asked = false;
    const gone = (innerHeight - mark.getBoundingClientRect().top) / (innerHeight + system.offsetHeight + parseFloat(getComputedStyle(system).marginBottom));
    place(YEAR * (1.05 + Math.min(1, Math.max(0, gone))));
  };
  const ask = () => {
    if (!asked) asked = Boolean(requestAnimationFrame(turn));
  };
  new IntersectionObserver(([seen]) => {
    if (calm.matches || !seen.isIntersecting) removeEventListener("scroll", ask);
    else {
      day.hidden = false;
      addEventListener("scroll", ask, { passive: true });
      ask();
    }
  }).observe(system);
}

// The pictures, large, one after the other.
const viewer = document.querySelector(".viewer");
const links = [...document.querySelectorAll("[data-gallery] a")];
if (viewer?.showModal && links.length) {
  const large = viewer.querySelector("img");
  const words = viewer.querySelector("figcaption");
  let at = 0;
  const show = (n) => {
    at = (n + links.length) % links.length;
    const alt = links[at].querySelector("img").alt;
    large.src = links[at].href;
    large.alt = alt;
    words.textContent = alt;
  };
  links.forEach((link, n) =>
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      show(n);
      viewer.showModal();
    }),
  );
  viewer.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button?.dataset.go) show(at + Number(button.dataset.go));
    else if (button || event.target.tagName !== "IMG") viewer.close();
  });
  viewer.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") show(at + 1);
    if (event.key === "ArrowLeft") show(at - 1);
  });
  let from = null;
  viewer.addEventListener("pointerdown", (event) => (from = event.clientX));
  viewer.addEventListener("pointerup", (event) => {
    if (from !== null && Math.abs(event.clientX - from) > 60) show(at + (event.clientX < from ? 1 : -1));
    from = null;
  });
  viewer.addEventListener("close", () => links[at].focus());
}
