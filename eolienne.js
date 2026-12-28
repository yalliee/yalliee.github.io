/* Éolienne : barre de défilement de la page.
   Elle suit la souris sans délai, et la page suit l'éolienne au même instant.
   Quatre points marquent l'accueil, le parcours, les projets et les engagements : un clic y mène. */
(() => {
  const nav = document.getElementById('wind-nav');
  const turbine = document.getElementById('wind-turbine');
  const rotor = document.getElementById('turbine-rotor');
  const label = document.getElementById('wind-label');
  if (!nav || !turbine || !rotor || !label) return;

  const root = document.documentElement;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const HUB = 22; // hauteur du moyeu dans le dessin : il se pose sur les points
  const DOTS = ['accueil', 'parcours', 'projets', 'engagements', 'home', 'experience', 'projects'];
  const sections = [...document.querySelectorAll('main > section[id], footer[id]')].map((el) => {
    const title = el.querySelector('h1, h2');
    const link = document.querySelector(`.site-header nav a[href="#${el.id}"]`);
    const home = root.lang === 'fr' ? 'Accueil' : 'Home';
    const name = el.matches('.hero') ? home : (link || title).textContent.trim();
    let dot = null;
    if (DOTS.includes(el.id)) {
      dot = document.createElement('div');
      dot.className = 'wind-dot';
      dot.innerHTML = '<span class="wind-label"></span>';
      dot.firstChild.textContent = name;
      nav.insertBefore(dot, turbine);
    }
    return { el, name, dot, target: 0, y: 0 };
  });

  const maxScroll = () => Math.max(root.scrollHeight - window.innerHeight, 1);
  const travel = () => Math.max(nav.clientHeight - turbine.offsetHeight, 1);

  const stops = sections.filter((s) => s.dot);

  // Place chaque point là où le moyeu arrive quand la section est en haut de l'écran
  function layout() {
    const offset = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    for (const s of stops) {
      const top = s.el.getBoundingClientRect().top + window.scrollY - offset;
      s.target = s === stops[0] ? 0 : Math.min(Math.max(top, 0), maxScroll());
      s.y = (s.target / maxScroll()) * travel() + HUB;
      s.dot.style.top = `${s.y}px`;
    }
    place();
  }

  let grab = null; // écart entre la souris et le haut de l'éolienne
  let lastY = window.scrollY;
  let angle = 0;
  let speed = 0;
  let frame = 0;

  function place() {
    const ratio = Math.min(Math.max(window.scrollY / maxScroll(), 0), 1);
    turbine.style.transform = `translateY(${ratio * travel()}px)`;
    const mark = window.scrollY + window.innerHeight * 0.4;
    let current = sections[0];
    for (const s of sections) {
      if (s.el.getBoundingClientRect().top + window.scrollY <= mark) current = s;
    }
    if (ratio > 0.995) current = sections[sections.length - 1];
    label.textContent = current.name;
    const railTop = nav.getBoundingClientRect().top;
    const greenTop = sections[sections.length - 1].el.getBoundingClientRect().top;
    for (const s of stops) {
      s.dot.classList.toggle('is-passed', s.target <= window.scrollY + 2);
      s.dot.classList.toggle('on-green', greenTop < railTop + s.y);
      // Le point caché par le moyeu laisse la main à l'éolienne
      s.dot.classList.toggle('is-under', Math.abs(s.y - ratio * travel() - HUB) < 14);
    }
    // Sur le bandeau vert du contact, l'éolienne passe en blanc
    const box = turbine.getBoundingClientRect();
    nav.classList.toggle('on-green', greenTop < box.top + box.height / 2);
  }

  function spin() {
    angle = (angle + speed) % 360;
    rotor.setAttribute('transform', `rotate(${angle.toFixed(1)} 20 22)`);
    speed *= 0.94;
    frame = speed > 0.05 ? requestAnimationFrame(spin) : 0;
  }

  function moveTo(clientY) {
    const top = clientY - nav.getBoundingClientRect().top - grab;
    const ratio = Math.min(Math.max(top / travel(), 0), 1);
    // « instant » ignore le défilement doux de la page : aucun retard sur la souris
    window.scrollTo({ top: ratio * maxScroll(), behavior: 'instant' });
    place();
  }

  window.addEventListener('scroll', () => {
    const delta = Math.abs(window.scrollY - lastY);
    lastY = window.scrollY;
    place();
    if (calm.matches) return;
    speed = Math.min(speed + delta * 0.08, 19);
    if (!frame) frame = requestAnimationFrame(spin);
  }, { passive: true });

  nav.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const stop = stops.find((s) => s.dot.contains(e.target));
    if (stop) {
      window.scrollTo({ top: stop.target, behavior: calm.matches ? 'instant' : 'smooth' });
      return;
    }
    const box = turbine.getBoundingClientRect();
    const onTurbine = e.clientY >= box.top && e.clientY <= box.bottom;
    grab = onTurbine ? e.clientY - box.top : box.height / 2;
    nav.setPointerCapture(e.pointerId);
    nav.classList.add('is-dragging');
    if (!onTurbine) moveTo(e.clientY);
  });

  nav.addEventListener('pointermove', (e) => {
    if (grab !== null) moveTo(e.clientY);
  });

  const release = () => {
    grab = null;
    nav.classList.remove('is-dragging');
  };
  nav.addEventListener('pointerup', release);
  nav.addEventListener('pointercancel', release);

  window.addEventListener('resize', layout, { passive: true });
  window.addEventListener('load', layout);
  new ResizeObserver(layout).observe(document.body);
  layout();
})();
