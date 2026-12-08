const themes=['pink','purple','blue','green'];
const themeInputs=[...document.querySelectorAll('input[name="theme"]')];
const applyTheme=value=>{
 if(!themes.includes(value))return;
 document.documentElement.dataset.theme=value;
 for(const input of themeInputs)input.checked=input.value===value;
};
try{applyTheme(localStorage.getItem('avatar-site-theme')||'pink')}catch{applyTheme('pink')}
for(const input of themeInputs)input.addEventListener('change',()=>{
 if(!input.checked)return;
 applyTheme(input.value);
 try{localStorage.setItem('avatar-site-theme',input.value)}catch{}
});
const search=document.querySelector('#search');
if(search){
 const results=document.querySelector('#results');let data;
 search.addEventListener('input',async()=>{
  const q=search.value.trim();results.replaceChildren();results.hidden=!q;if(!q)return;
  try{data??=await fetch('/assets/search.json').then(r=>{if(!r.ok)throw Error('search');return r.json()});
   if(search.value.trim()!==q)return;
   const matches=data.filter(p=>(p.title+' '+p.text).toLowerCase().includes(q.toLowerCase()));
   for(const page of matches){const a=document.createElement('a');a.href=page.url;a.textContent=page.title;results.append(a)}
   if(!matches.length){const p=document.createElement('p');p.textContent='没有找到，试试其他关键词';results.append(p)}
  }catch{results.textContent='搜索暂时不可用，请使用下方章节目录'}
 });
}

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
const groundY = 880;
const hopPreparation = .15;
const hero = document.querySelector('.dango-hero');
if (hero) setupDango(hero);

function buildDangoPath({crownX, crownY, weight, squash, jiggle}) {
 const apexX = 720 + crownX * 1.05;
 const apexY = 418 + crownY * 1.15;
 const topSpread = 194 + squash * 46;
 const apexSlope = weight * 6.5 / topSpread;

 function buildSide(direction) {
  const load = weight * direction;
  const extraLoad = Math.max(0, load);
  const relief = Math.min(0, load);
  const wobble = jiggle * direction;
  const bulge = squash * 48 + extraLoad * 26 + relief * 12 + wobble * 12;
  const drop = squash * 52 + load * 24;
  const cheekX = 720 + crownX * .4 + direction * (378 + bulge);
  const cheekY = clamp(724 + drop, 672, 782);
  const waistX = 720 + crownX * .14 + direction * (336 + squash * 62 + extraLoad * 32 + relief * 16 - wobble * 5);
  const waistY = clamp(862 + squash * 10 + load * 5, 844, 873);
  const fillet = clamp(14 + squash * 28 + extraLoad * 14 + relief * 6, 8, 38);
  const footX = waistX + direction * fillet;
  const cheekToWaist = waistY - cheekY;
  const topOffset = direction * topSpread + weight * 14;
  return {
   cheekX, cheekY, waistX, waistY, fillet, footX, load,
   topX: apexX + topOffset,
   topY: apexY + topOffset * apexSlope,
   shoulderY: 556 + crownY * .48 + drop * .62,
   cheekHandleY: cheekY + cheekToWaist * .56,
   waistHandleY: waistY - cheekToWaist * .28,
   filletHandleY: waistY + (groundY - waistY) * .65,
   footHandleX: footX - direction * fillet * .52,
  };
 }

 const r = buildSide(1);
 const l = buildSide(-1);
 // The handles share a tangent at each join. The feet meet the floor horizontally.
 const d = `M ${apexX} ${apexY}
  C ${r.topX} ${r.topY} ${r.cheekX} ${r.shoulderY} ${r.cheekX} ${r.cheekY}
  C ${r.cheekX} ${r.cheekHandleY} ${r.waistX} ${r.waistHandleY} ${r.waistX} ${r.waistY}
  C ${r.waistX} ${r.filletHandleY} ${r.footHandleX} ${groundY} ${r.footX} ${groundY}
  L ${r.footX + 24} ${groundY} L ${r.footX + 24} ${groundY + 24}
  L ${l.footX - 24} ${groundY + 24} L ${l.footX - 24} ${groundY} L ${l.footX} ${groundY}
  C ${l.footHandleX} ${groundY} ${l.waistX} ${l.filletHandleY} ${l.waistX} ${l.waistY}
  C ${l.waistX} ${l.waistHandleY} ${l.cheekX} ${l.cheekHandleY} ${l.cheekX} ${l.cheekY}
  C ${l.cheekX} ${l.shoulderY} ${l.topX} ${l.topY} ${apexX} ${apexY} Z`;
 return {d, l, r};
}

function setupDango(hero) {
 const art = hero.querySelector('.dango-art');
 const body = hero.querySelector('.dango-shape');
 const leftContact = hero.querySelector('.dango-contact-left');
 const rightContact = hero.querySelector('.dango-contact-right');
 const face = hero.querySelector('.dango-face');
 const eyes = [...face.querySelectorAll('.dango-eye')].map(eye => [eye, eye.querySelector('.dango-glint')]);
 const sectors = [...hero.querySelectorAll('.arc-sector')];
 const angles = sectors.map(sector => Number(sector.dataset.angle));
 const controls = [...sectors, ...hero.querySelectorAll('.feature-shortcuts a')];
 const popover = hero.querySelector('#feature-popover');
 const panels = [...popover.querySelectorAll('[data-feature]')];
 const announcement = popover.querySelector('[aria-live]');
 const motion = matchMedia('(prefers-reduced-motion: reduce)');
 const radians = degrees => degrees * Math.PI / 180;
 const random = (min, max) => min + Math.random() * (max - min);
 const spring = (stiffness, damping) => ({value: 0, velocity: 0, stiffness, damping});
 const eyeAngle = spring(215, 18);
 const eyeLift = spring(215, 18);
 const eyeAttention = spring(215, 18);
 const faceAngle = spring(90, 10.2);
 const faceLift = spring(90, 10.2);
 const faceTilt = spring(90, 10.2);
 const crownXSpring = spring(52, 6.4);
 const crownYSpring = spring(88, 7.4);
 const weightSpring = spring(68, 8.2);
 const squashSpring = spring(110, 7.2);
 const jiggleSpring = spring(115, 6.2);
 const sectorGazes = angles.map(angle => ({angle, lift: .42 + .55 * Math.cos(radians(angle))}));

 let activeIndex = null;
 let hoveredControl = null;
 let focusedControl = null;
 let openingControl = null;
 let restoringFocus = false;
 let gazedIndex = null;
 let pointerGaze = null;
 let pointerUntil = 0;
 const indexOf = control => control ? Number(control.dataset.index) : null;
 const controlIndex = () => activeIndex ?? indexOf(hoveredControl);

 let idleTime = 0;
 let idleAngle = 0;
 let nextGlance = .68;
 let lookBack = null;
 let microAngle = 0;
 let nextMicroGlance = .25;
 let wasAiming = false;
 let elapsed = 0;
 let blinkAt = -Infinity;
 let nextBlink = random(2, 4.4);
 let doubleBlink = false;
 let hop = null;
 let press = null;
 let cheerAt = -Infinity;
 let frame = 0;
 let lastFrame = null;
 let inView = true;

 function stepSpring(state, target, step) {
  const acceleration = (target - state.value) * state.stiffness - state.velocity * state.damping;
  state.velocity += acceleration * step;
  state.value += state.velocity * step;
  return acceleration;
 }

 function highlight(index) {
  if (gazedIndex === index) return;
  if (gazedIndex !== null) sectors[gazedIndex].classList.remove('is-gazed');
  if (index !== null) sectors[index].classList.add('is-gazed');
  gazedIndex = index;
 }

 function paintPose(blink = 0, blush = 0) {
  const eyeX = Math.sin(radians(eyeAngle.value));
  const faceX = Math.sin(radians(faceAngle.value));
  const crownX = clamp(crownXSpring.value, -38, 38);
  const crownY = clamp(crownYSpring.value, -36, 42);
  const weight = clamp(weightSpring.value, -1, 1);
  const squash = clamp(squashSpring.value, -.24, .36);
  const jiggle = clamp(jiggleSpring.value, -1, 1);
  const {d, l, r} = buildDangoPath({crownX, crownY, weight, squash, jiggle});
  body.setAttribute('d', d);
  paintContact(leftContact, l, 1, squash);
  paintContact(rightContact, r, -1, squash);
  face.setAttribute('transform', `translate(${faceX * 30 + crownX * .72} ${-faceLift.value * 13 + crownY * .68}) rotate(${faceTilt.value} 720 560)`);
  face.style.setProperty('--cheek-scale', 1 + blush * .13);
  face.style.setProperty('--cheek-opacity', .88 + blush * .12);
  const eyeHeight = (1 + eyeAttention.value * .045) * (1 - blink * .94);
  const glintOpacity = blink > .65 ? clamp(1 - (blink - .65) / .25, 0, 1) : 1;
  for (const [index, [eye, glint]] of eyes.entries()) {
   const side = index === 0 ? 1 : -1;
   eye.setAttribute('transform', `translate(${eyeX * 16} ${-eyeLift.value * 9}) scale(${1 + eyeX * side * .11} ${eyeHeight})`);
   glint.setAttribute('transform', `translate(${eyeX * 10} ${-eyeLift.value * 6 - eyeAttention.value * 2})`);
   glint.setAttribute('opacity', glintOpacity);
  }
 }

 function paintContact(ellipse, side, inward, squash) {
  const spread = side.fillet - 14;
  ellipse.setAttribute('cx', side.waistX + inward * clamp(20 + spread * .2, 14, 28));
  ellipse.setAttribute('rx', clamp(52 + spread * .75 + squash * 18, 38, 76));
  ellipse.setAttribute('ry', clamp(7 + squash * 2.5 + side.load * .9, 5.2, 9));
  ellipse.setAttribute('opacity', clamp(.13 + squash * .18 + side.load * .085, .05, .26));
 }

 function startHop(strength, delay = hopPreparation) {
  if (press || motion.matches) return;
  hop = {launchAt: elapsed + delay, strength, launched: false};
 }

 function startBlink(at, twice = false) {
  blinkAt = at;
  doubleBlink = twice;
  nextBlink = at + random(2, 4.4);
 }

 function blinkClosure(age) {
  const closeTime = .042;
  const openTime = .078;
  if (age < 0 || age >= closeTime + openTime) return 0;
  if (age < closeTime) return 1 - (1 - age / closeTime) ** 2;
  return (1 - (age - closeTime) / openTime) ** 2;
 }

 function idleGaze(step) {
  idleTime += step;
  if (wasAiming) {
   idleAngle = clamp(eyeAngle.value, -70, 70);
   nextGlance = idleTime + random(.24, .42);
   lookBack = null;
   microAngle = 0;
  }
  if (idleTime >= nextGlance) {
   let dwell = random(.85, 1.9);
   const choice = Math.random();
   const inward = -Math.sign(idleAngle);
   const eitherSide = Math.random() < .5 ? -1 : 1;
   if (lookBack !== null) {
    idleAngle = lookBack;
    lookBack = null;
   } else if (choice < .58) {
    const direction = Math.abs(idleAngle) > 15 ? inward : eitherSide;
    const sweep = random(50, Math.min(102, 70 - direction * idleAngle));
    idleAngle += direction * sweep;
    if (sweep > 65 && Math.random() < .7) startHop(.48);
   } else {
    const direction = Math.abs(idleAngle) > 45 ? inward : eitherSide;
    if (choice < .82) {
     lookBack = clamp(idleAngle + random(-2.5, 2.5), -70, 70);
     dwell = .45;
    }
    idleAngle = clamp(idleAngle + direction * random(10, 25), -70, 70);
   }
   nextGlance = idleTime + dwell;
  }
  if (idleTime >= nextMicroGlance) {
   microAngle = random(-2.5, 2.5);
   nextMicroGlance = idleTime + random(.18, .41);
  }
  return {
   angle: clamp(idleAngle + microAngle, -70, 70),
   lift: .50 + .34 * Math.cos(radians(idleAngle)) + microAngle * .012,
  };
 }

 function advancePose(gaze, attention, seconds) {
  // Substeps keep the same spring response on fast displays and after a dropped frame.
  const steps = Math.max(1, Math.ceil(seconds * 120));
  const dt = seconds / steps;
  for (let i = 0; i < steps; i++) {
   const time = elapsed - seconds + (i + 1) * dt;
   if (hop && !hop.launched && time >= hop.launchAt) {
    crownYSpring.velocity = clamp(crownYSpring.velocity * .35 - (145 + 430 * hop.strength), -550, 0);
    squashSpring.velocity = clamp(squashSpring.velocity * .4 - 2.7 * hop.strength, -4, 0);
    hop.launched = true;
   }

   stepSpring(eyeAngle, gaze.angle, dt);
   stepSpring(eyeLift, gaze.lift, dt);
   stepSpring(eyeAttention, attention, dt);
   stepSpring(faceAngle, eyeAngle.value, dt);
   stepSpring(faceLift, eyeLift.value, dt);
   stepSpring(faceTilt, clamp(eyeAngle.value / 72, -1, 1) * 10.5, dt);

   const pressBias = press?.bias ?? 0;
   const crownAcceleration = stepSpring(crownXSpring, Math.sin(radians(gaze.angle)) * 30 + pressBias * 9, dt);
   const sweep = clamp(Math.abs(crownXSpring.velocity) / 140, 0, 1);
   const weight = crownXSpring.value / 46 + crownXSpring.velocity / 355 + crownAcceleration / 3800 + pressBias * .32;
   stepSpring(weightSpring, clamp(weight, -1, 1), dt);
   stepSpring(jiggleSpring, clamp(-crownAcceleration / 1350 + crownXSpring.velocity / 360, -1, 1), dt);

   const breath = 2.8 * Math.sin(time * 1.8) + 1.1 * Math.sin(time * 3.4 + .5);
   const compression = press ? 1 : hop && !hop.launched ? hop.strength : 0;
   const previousY = crownYSpring.value;
   stepSpring(crownYSpring, 41 * compression + breath + sweep * 7, dt);
   const verticalMomentum = clamp(crownYSpring.velocity * .00072, -.18, .105);
   const squash = .19 * compression + crownYSpring.value * .0062 + verticalMomentum + sweep * .036;
   stepSpring(squashSpring, clamp(squash, -.24, .36), dt);

   if (hop?.launched && previousY < 0 && crownYSpring.value >= 0) {
    if (crownYSpring.velocity > 45) {
     // The crown crosses its resting plane as the load returns to the feet.
     const impact = clamp((crownYSpring.velocity - 45) / 125, 0, 1);
     crownYSpring.velocity += 12 + impact * 30;
     squashSpring.velocity += 1.1 + impact * 2.5;
     jiggleSpring.velocity += weightSpring.value * (1 + impact * 2);
    }
    hop = null;
   } else if (hop?.launched && time > hop.launchAt + .9) {
    hop = null;
   }
  }
 }

 function animate(now) {
  const step = lastFrame === null ? 0 : Math.min((now - lastFrame) / 1000, .04);
  lastFrame = now;
  elapsed += step;
  const pointer = now < pointerUntil ? pointerGaze : null;
  const index = controlIndex() ?? (pointer ? null : indexOf(focusedControl));
  const aimed = index === null ? pointer : sectorGazes[index];
  const gaze = aimed ?? idleGaze(step);
  wasAiming = aimed !== null;
  advancePose(gaze, index === null ? 0 : 1, step);
  const seen = angles.findIndex(angle => Math.abs(eyeAngle.value - angle) < 11);
  highlight(seen === -1 ? null : seen);

  if (elapsed >= nextBlink) startBlink(elapsed, Math.random() < .28);
  const blinkAge = elapsed - blinkAt;
  const blink = Math.max(blinkClosure(blinkAge), doubleBlink ? blinkClosure(blinkAge - .16) : 0);
  const cheerAge = elapsed - cheerAt;
  const blush = Math.max(press ? .75 : 0, cheerAge < .52 ? Math.sin(cheerAge / .52 * Math.PI) : 0);
  paintPose(blink, blush);
  frame = requestAnimationFrame(animate);
 }

 function paintStillPose() {
  const index = controlIndex() ?? indexOf(focusedControl);
  const {angle, lift} = index === null ? {angle: 0, lift: 0} : sectorGazes[index];
  for (const [state, value] of [
   [eyeAngle, angle], [faceAngle, angle], [eyeLift, lift], [faceLift, lift],
   [eyeAttention, Number(index !== null)], [faceTilt, angle / 72 * 10.5],
   [crownXSpring, 0], [crownYSpring, 0], [weightSpring, 0], [squashSpring, 0], [jiggleSpring, 0],
  ]) {
   state.value = value;
   state.velocity = 0;
  }
  cheerAt = blinkAt = -Infinity;
  hop = press = null;
  pointerGaze = null;
  highlight(index);
  paintPose();
 }

 function syncAnimation() {
  hero.classList.toggle('is-pokeable', !motion.matches);
  if (motion.matches || !inView || document.hidden) {
   if (frame) cancelAnimationFrame(frame);
   frame = 0;
   lastFrame = null;
   press = null;
   if (motion.matches) paintStillPose();
  } else if (!frame) {
   frame = requestAnimationFrame(animate);
  }
 }

 hero.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' || motion.matches) return;
  const {left, top, width, height} = art.getBoundingClientRect();
  if (!width || !height) return;
  const x = (event.clientX - left) * 1440 / width - 720;
  const up = 560 - (event.clientY - top) * 880 / height;
  pointerGaze = {
   angle: clamp(Math.atan2(x, Math.hypot(85, Math.max(0, up))) / radians(1), -75, 75),
   lift: clamp(up / 270, -.65, 1),
  };
  pointerUntil = performance.now() + 1600;
 });
 hero.addEventListener('pointerleave', () => {
  pointerGaze = null;
  hoveredControl = null;
  syncAnimation();
 });

 body.addEventListener('pointerdown', event => {
  if (motion.matches || activeIndex !== null || press || !event.isPrimary || event.button !== 0) return;
  const {left, width} = art.getBoundingClientRect();
  if (!width) return;
  const x = (event.clientX - left) * 1440 / width - 720;
  press = {pointerId: event.pointerId, at: elapsed, bias: clamp(x / 350, -1, 1)};
  hop = null;
  cheerAt = elapsed;
 });
 document.addEventListener('pointerup', event => {
  if (press?.pointerId !== event.pointerId) return;
  const remainingPreparation = Math.max(0, hopPreparation - (elapsed - press.at));
  press = null;
  startHop(.9, remainingPreparation);
  cheerAt = elapsed;
 });
 document.addEventListener('pointercancel', event => {
  if (press?.pointerId === event.pointerId) press = null;
 });
 window.addEventListener('blur', () => { press = null; });

 function show(index, focusHeading = false) {
  const alreadyOpen = activeIndex !== null;
  const previousPanel = panels[activeIndex];
  const focusWasInPanel = previousPanel?.contains(document.activeElement);
  activeIndex = index;
  const panel = panels[index];
  for (const [position, item] of panels.entries()) item.hidden = position !== index;
  for (const control of controls) control.setAttribute('aria-expanded', String(indexOf(control) === index));
  for (const [position, sector] of sectors.entries()) sector.classList.toggle('is-active', position === index);
  popover.hidden = false;
  hero.classList.add('is-open');
  press = null;
  startHop(1);
  cheerAt = elapsed;
  blinkAt = -Infinity;
  nextBlink = Math.max(nextBlink, elapsed + 1.4);
  syncAnimation();

  const heading = panel.querySelector('h2');
  if (focusHeading || focusWasInPanel) {
   announcement.textContent = '';
   heading.focus();
  } else if (alreadyOpen) {
   announcement.textContent = heading.textContent;
  }
 }

 function close(restoreFocus) {
  if (activeIndex === null) return;
  panels[activeIndex].hidden = true;
  sectors[activeIndex].classList.remove('is-active');
  activeIndex = null;
  popover.hidden = true;
  hero.classList.remove('is-open');
  announcement.textContent = '';
  for (const control of controls) control.setAttribute('aria-expanded', 'false');

  focusedControl = null;
  if (restoreFocus && openingControl) {
   const control = openingControl.getClientRects().length ? openingControl : sectors[indexOf(openingControl)];
   restoringFocus = true;
   control.focus({preventScroll: true});
   restoringFocus = false;
  }
  openingControl = null;
  syncAnimation();
 }

 function activate(control, fromKeyboard) {
  const index = indexOf(control);
  if (index === activeIndex) {
   close(false);
  } else {
   openingControl = control;
   show(index, fromKeyboard);
  }
 }

 for (const control of controls) {
  control.setAttribute('role', 'button');
  control.setAttribute('tabindex', '0');
  control.setAttribute('aria-controls', popover.id);
  control.setAttribute('aria-expanded', 'false');
  control.addEventListener('click', event => {
   if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
   event.preventDefault();
   activate(control, event.detail === 0);
  });
  control.addEventListener('pointerenter', event => {
   if (event.pointerType === 'touch') return;
   hoveredControl = control;
   syncAnimation();
  });
  control.addEventListener('pointerleave', () => {
   if (hoveredControl === control) hoveredControl = null;
   syncAnimation();
  });
  control.addEventListener('focus', () => {
   if (restoringFocus) return;
   focusedControl = control;
   if (control.matches(':focus-visible')) pointerGaze = null;
   syncAnimation();
  });
  control.addEventListener('blur', () => {
   if (focusedControl === control) focusedControl = null;
   syncAnimation();
  });
  control.addEventListener('keydown', event => {
   if (event.key !== ' ' && event.key !== 'Enter') return;
   event.preventDefault();
   if (!event.repeat) activate(control, true);
  });
 }

 const shift = step => show((activeIndex + step + sectors.length) % sectors.length);
 popover.querySelector('.feature-close').addEventListener('click', () => close(true));
 for (const button of popover.querySelectorAll('[data-step]')) {
  button.addEventListener('click', () => shift(Number(button.dataset.step)));
 }
 document.addEventListener('click', event => {
  if (popover.contains(event.target) || event.target.closest('.arc-sector, .feature-shortcuts a')) return;
  close(popover.contains(document.activeElement));
 });
 document.addEventListener('keydown', event => {
  if (activeIndex === null) return;
  if (event.key === 'Escape') {
   event.preventDefault();
   close(true);
  } else if (hero.contains(event.target) && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
   event.preventDefault();
   shift(event.key === 'ArrowLeft' ? -1 : 1);
  }
 });
 motion.addEventListener('change', syncAnimation);
 document.addEventListener('visibilitychange', syncAnimation);
 if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
   inView = entry.isIntersecting;
   syncAnimation();
  });
  observer.observe(art);
 }
 syncAnimation();
}

const showcase = document.querySelector('#showcase');
if (showcase) setupShowcase(showcase);

function setupShowcase(section) {
 const tabs = [...section.querySelectorAll('[data-sc-tab]')];
 const panels = [...section.querySelectorAll('[data-sc-panel]')];
 if (!tabs.length || !panels.length) return;

 const selectTab = (index, moveFocus = false) => {
  tabs.forEach((tab, i) => {
   const active = i === index;
   tab.setAttribute('aria-selected', String(active));
   tab.tabIndex = active ? 0 : -1;
   if (active && moveFocus) tab.focus();
  });
  panels.forEach((panel, i) => {
   panel.hidden = i !== index;
  });
 };

 tabs.forEach((tab, index) => {
  tab.tabIndex = index === 0 ? 0 : -1;
  tab.addEventListener('click', () => selectTab(index));
  tab.addEventListener('keydown', event => {
   if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
   event.preventDefault();
   const next = (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
   selectTab(next, true);
  });
 });

 for (const panel of panels) {
  const shotBtns = [...panel.querySelectorAll('[data-shot]')];
  const cards = [...panel.querySelectorAll('[data-shot-card]')];
  const caption = panel.querySelector('.deck-caption');
  const count = cards.length;
  if (!count) continue;
  let activeShot = 0;

  const setShot = nextIndex => {
   activeShot = (nextIndex + count) % count;
   shotBtns.forEach((btn, i) => {
    const active = i === activeShot;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
   });
   cards.forEach((card, i) => {
    let pos = 'hidden';
    if (i === activeShot) pos = 'active';
    else if (count === 2) pos = 'next';
    else if (i === (activeShot + 1) % count) pos = 'next';
    else if (i === (activeShot - 1 + count) % count) pos = 'prev';
    card.dataset.pos = pos;
   });
   if (caption && count > 1) {
    const label = shotBtns[activeShot]?.querySelector('strong')?.textContent || '';
    caption.textContent = `${activeShot + 1} / ${count} · ${label}`;
   }
  };

  shotBtns.forEach((btn, i) => btn.addEventListener('click', () => setShot(i)));
  cards.forEach((card, i) => card.addEventListener('click', () => {
   if (i !== activeShot) setShot(i);
  }));
  for (const nav of panel.querySelectorAll('[data-deck-step]')) {
   nav.addEventListener('click', () => setShot(activeShot + Number(nav.dataset.deckStep)));
  }
  setShot(0);
 }
}

const buyRoot = document.querySelector('[data-buy-root]');
if (buyRoot) setupBuyPage(buyRoot);

function setupBuyPage(root) {
 const pills = [...root.querySelectorAll('[data-platform]')];
 const list = root.querySelector('[data-buy-bindings]');
 const emailInput = root.querySelector('[data-buy-email]');
 const emailBtn = root.querySelector('[data-buy-email-confirm]');
 const couponInput = root.querySelector('[data-buy-coupon]');
 const couponBtn = root.querySelector('[data-buy-coupon-apply]');
 const submitBtn = root.querySelector('[data-buy-submit]');
 const statusEl = root.querySelector('[data-buy-status]');
 if (!pills.length || !list) return;

 const setStatus = (text, tone = '') => {
  if (!statusEl) return;
  statusEl.textContent = text;
  if (tone) statusEl.dataset.tone = tone;
  else delete statusEl.dataset.tone;
 };

 const syncEmpty = () => {
  const hasRows = !!list.querySelector('[data-binding-platform]');
  const empty = list.querySelector('.binding-empty');
  if (!hasRows && !empty) {
   const p = document.createElement('p');
   p.className = 'binding-empty';
   p.textContent = '请先在上方点击选择至少一个直播平台';
   list.append(p);
  } else if (hasRows && empty) {
   empty.remove();
  }
 };

 const syncPill = (name, selected) => {
  const pill = pills.find(el => el.dataset.platform === name);
  if (!pill) return;
  pill.classList.toggle('is-selected', selected);
  pill.setAttribute('aria-pressed', String(selected));
 };

 const addRow = name => {
  if (list.querySelector(`[data-binding-platform="${CSS.escape(name)}"]`)) return;
  const row = document.createElement('div');
  row.className = 'binding-row';
  row.dataset.bindingPlatform = name;

  const label = document.createElement('span');
  label.className = 'binding-platform';
  label.textContent = name;

  const input = document.createElement('input');
  input.className = 'binding-nick';
  input.type = 'text';
  input.placeholder = '填写该平台昵称';
  input.setAttribute('aria-label', `${name} 昵称`);

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'binding-remove';
  remove.dataset.removePlatform = name;
  remove.textContent = '移除';

  row.append(label, input, remove);
  list.append(row);
  syncPill(name, true);
  syncEmpty();
  input.focus();
 };

 const removeRow = name => {
  const row = list.querySelector(`[data-binding-platform="${CSS.escape(name)}"]`);
  if (row) row.remove();
  syncPill(name, false);
  syncEmpty();
 };

 for (const pill of pills) {
  pill.addEventListener('click', () => {
   const name = pill.dataset.platform;
   if (pill.classList.contains('is-selected')) removeRow(name);
   else addRow(name);
  });
 }

 list.addEventListener('click', event => {
  const btn = event.target.closest('[data-remove-platform]');
  if (!btn) return;
  removeRow(btn.dataset.removePlatform);
 });

 emailBtn?.addEventListener('click', () => {
  const value = emailInput?.value.trim() || '';
  if (!value || !emailInput.checkValidity()) {
   setStatus('请先填写有效的邮箱地址。', 'accent');
   emailInput?.focus();
   return;
  }
  setStatus('邮箱格式已确认；官网支付与查单接口接入后，点击此处即可查询已购记录或改绑平台。', 'accent');
 });

 couponBtn?.addEventListener('click', () => {
  const code = couponInput?.value.trim() || '';
  if (!code) {
   setStatus('请先输入优惠码再点击应用。');
   couponInput?.focus();
   return;
  }
  setStatus('官网支付接口接入后将自动校验优惠码并更新实付金额。', 'accent');
 });

 submitBtn?.addEventListener('click', () => {
  const email = emailInput?.value.trim() || '';
  const rows = [...list.querySelectorAll('[data-binding-platform]')];
  const emptyNick = rows.find(row => !(row.querySelector('.binding-nick')?.value.trim()));
  if (!email || !emailInput.checkValidity()) {
   setStatus('请先填写有效的邮箱地址。', 'accent');
   emailInput?.focus();
   return;
  }
  if (!rows.length) {
   setStatus('请至少选择一个直播平台并填写昵称。', 'accent');
   return;
  }
  if (emptyNick) {
   setStatus(`请填写「${emptyNick.dataset.bindingPlatform}」的昵称。`, 'accent');
   emptyNick.querySelector('.binding-nick')?.focus();
   return;
  }
  setStatus('信息填写完整；官网支付接口尚未正式接入，接入后将直接拉起收银台并等待付款确认。', 'accent');
 });
}
