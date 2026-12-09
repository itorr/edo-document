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

function buildBuyBuddyPath({centerX, baseTopY, halfW, groundY, leanX, liftY, squash, jiggle}) {
 const airborne = clamp(-liftY / 32, 0, 1);
 const apexX = centerX + leanX * 1.15 + jiggle * 9;
 const apexY = baseTopY + liftY + squash * 28;
 const topSpread = halfW * 0.58 + squash * 15;
 const apexSlope = (leanX * 0.12) / Math.max(topSpread, 1);
 const bottomY = groundY + liftY;

 function side(dir) {
  const load = (leanX / 28) * dir;
  const extraLoad = Math.max(0, load);
  const relief = Math.min(0, load);
  const wobble = jiggle * dir;
  const bulge = squash * 21 + extraLoad * 8 + relief * 4 + wobble * 8;
  const cheekX = centerX + leanX * 0.44 + dir * (halfW + bulge);
  const cheekY = clamp(baseTopY + (groundY - baseTopY) * 0.62 + liftY + squash * 16 + load * 5, baseTopY + 56 + liftY, bottomY - 26);
  const footSpan = halfW * (0.7 + squash * 0.16 - airborne * 0.08) + extraLoad * 6 + relief * 3;
  const footX = centerX + leanX * 0.14 + dir * footSpan;
  const cheekToBottom = Math.max(18, bottomY - cheekY);
  const topOffset = dir * topSpread + leanX * 0.18;
  return {
   cheekX, cheekY, footX,
   topX: apexX + topOffset,
   topY: apexY + topOffset * apexSlope,
   shoulderY: baseTopY + (groundY - baseTopY) * 0.27 + liftY + squash * 14 + load * 4,
   lowerHandleY: cheekY + cheekToBottom * 0.68,
   footHandleX: footX + dir * (cheekToBottom * 0.44 + squash * 6),
  };
 }

 const r = side(1);
 const l = side(-1);
 const bottomDip = airborne * 7.5 + squash * 1.5;
 const bottomMidX = centerX + leanX * 0.12;
 const d = `M ${apexX.toFixed(2)} ${apexY.toFixed(2)}
  C ${r.topX.toFixed(2)} ${r.topY.toFixed(2)} ${r.cheekX.toFixed(2)} ${r.shoulderY.toFixed(2)} ${r.cheekX.toFixed(2)} ${r.cheekY.toFixed(2)}
  C ${r.cheekX.toFixed(2)} ${r.lowerHandleY.toFixed(2)} ${r.footHandleX.toFixed(2)} ${bottomY.toFixed(2)} ${r.footX.toFixed(2)} ${bottomY.toFixed(2)}
  Q ${bottomMidX.toFixed(2)} ${(bottomY + bottomDip).toFixed(2)} ${l.footX.toFixed(2)} ${bottomY.toFixed(2)}
  C ${l.footHandleX.toFixed(2)} ${bottomY.toFixed(2)} ${l.cheekX.toFixed(2)} ${l.lowerHandleY.toFixed(2)} ${l.cheekX.toFixed(2)} ${l.cheekY.toFixed(2)}
  C ${l.cheekX.toFixed(2)} ${l.shoulderY.toFixed(2)} ${l.topX.toFixed(2)} ${l.topY.toFixed(2)} ${apexX.toFixed(2)} ${apexY.toFixed(2)} Z`;
 return {d, apexX, apexY, bottomWidth: Math.abs(r.cheekX - l.cheekX)};
}

function setupBuyBuddies(buySheet) {
 const nodes = [...document.querySelectorAll('[data-buy-buddy]')];
 if (!nodes.length) return null;
 const motion = matchMedia('(prefers-reduced-motion: reduce)');
 const svgNS = 'http://www.w3.org/2000/svg';
 const random = (min, max) => min + Math.random() * (max - min);
 const spring = (stiffness, damping, initial = 0) => ({value: initial, velocity: 0, stiffness, damping});
 const stepSpring = (state, target, dt) => {
  const acc = (target - state.value) * state.stiffness - state.velocity * state.damping;
  state.velocity += acc * dt;
  state.value += state.velocity * dt;
  return acc;
 };

 const blinkClosure = age => {
  const closeTime = 0.044;
  const openTime = 0.082;
  if (age < 0 || age >= closeTime + openTime) return 0;
  if (age < closeTime) return 1 - (1 - age / closeTime) ** 2;
  return (1 - (age - closeTime) / openTime) ** 2;
 };

 const configs = {
  left: {
   inward: 1,
   centerX: 164,
   baseTopY: 114,
   halfW: 96,
   groundY: 268,
   glossX: 132,
   glossY: 146,
   glossRot: -18,
   facePivotX: 170,
   facePivotY: 188,
   breathSpeed: 2.15,
   breathPhase: 0,
   baseLean: 13.5,
  },
  right: {
   inward: -1,
   centerX: 156,
   baseTopY: 124,
   halfW: 100,
   groundY: 268,
   glossX: 188,
   glossY: 154,
   glossRot: 17,
   facePivotX: 150,
   facePivotY: 193,
   breathSpeed: 1.78,
   breathPhase: 1.7,
   baseLean: -14.5,
  },
 };

 let elapsed = 0;
 let lastFrame = null;
 let frame = 0;
 let eager = false;
 let nextEagerPop = 0.6;
 let pointerPos = null;
 let pointerUntil = 0;
 let focusTargetEl = null;
 let focusUntil = 0;

 const buddies = nodes.map(el => {
  const side = el.dataset.buyBuddy === 'right' ? 'right' : 'left';
  const cfg = configs[side];
  const svg = el.querySelector('.buy-buddy-svg');
  const shape = el.querySelector('.buddy-shape');
  const shadow = el.querySelector('.buddy-shadow');
  const gloss = el.querySelector('.buddy-gloss');
  const face = el.querySelector('.buddy-face');
  const eyesOpen = el.querySelector('.buddy-eyes-open');
  const eyesHappy = el.querySelector('.buddy-eyes-happy');
  const mouth = el.querySelector('.buddy-mouth');
  const pops = el.querySelector('.buddy-pops');
  const eyes = [...el.querySelectorAll('.buddy-eye')].map(eye => [eye, eye.querySelector('.buddy-glint')]);

  return {
   side, el, cfg, svg, shape, shadow, gloss, face, eyesOpen, eyesHappy, mouth, pops, eyes,
   eyeX: spring(165, 16, cfg.inward * 0.55),
   eyeY: spring(165, 16, 0.04),
   leanX: spring(56, 6.8, cfg.baseLean),
   tilt: spring(72, 8.2, cfg.inward * 5.2),
   squash: spring(135, 7.6, 0),
   jiggle: spring(155, 6.2, 0),
   jumpY: 0,
   jumpV: 0,
   pendingHop: null,
   queuedBounces: 0,
   press: null,
   combo: 0,
   lastPokeAt: -10,
   happyUntil: -1,
   confusedUntil: -1,
   peerLookUntil: -1,
   blinkAt: -10,
   doubleBlink: false,
   nextBlink: random(1.2, 3.6),
   nextIdle: random(1.8, 3.8),
   idleLean: 0,
   idleTilt: 0,
   idleEyeY: 0,
  };
 });

 function spawnPop(buddy, count = 2, kindBias = '') {
  if (motion.matches || !buddy.pops) return;
  for (let i = 0; i < count; i++) {
   const isHeart = kindBias === 'heart' || (kindBias !== 'star' && Math.random() < 0.56);
   const g = document.createElementNS(svgNS, 'g');
   const x = buddy.cfg.centerX + buddy.cfg.inward * random(6, 54) + random(-24, 24);
   const y = buddy.cfg.baseTopY + buddy.jumpY + random(-14, 14);
   g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
   const path = document.createElementNS(svgNS, 'path');
   path.classList.add('buddy-pop', isHeart ? 'buddy-pop-heart' : (Math.random() < 0.5 ? 'buddy-pop-star' : 'buddy-pop-spark'));
   if (isHeart) {
    path.setAttribute('d', 'M 0 5 C -2 1 -9 -1 -9 -6 A 4.8 4.8 0 0 1 0 -8.2 A 4.8 4.8 0 0 1 9 -6 C 9 -1 2 1 0 5 Z');
   } else {
    path.setAttribute('d', 'M 0 -9 L 2.2 -2.4 L 8.8 0 L 2.2 2.4 L 0 9 L -2.2 2.4 L -8.8 0 L -2.2 -2.4 Z');
   }
   path.style.setProperty('--pop-dx', `${(buddy.cfg.inward * random(8, 34) + random(-18, 18)).toFixed(1)}px`);
   path.style.setProperty('--pop-dy', `${random(-78, -48).toFixed(1)}px`);
   path.style.setProperty('--pop-dur', `${Math.round(random(680, 920))}ms`);
   path.style.setProperty('--pop-rot0', `${Math.round(random(-22, 12))}deg`);
   path.style.setProperty('--pop-rot1', `${Math.round(random(-12, 16))}deg`);
   path.style.setProperty('--pop-rot2', `${Math.round(random(-20, 26))}deg`);
   g.append(path);
   buddy.pops.append(g);
   window.setTimeout(() => g.remove(), 980);
  }
 }

 function triggerBounce(buddy, strength = 1, {happy = 0.85, pops = 2, delay = 0.06, jiggleKick = 0} = {}) {
  if (motion.matches) return;
  buddy.pendingHop = {
   at: elapsed + delay,
   strength: clamp(strength, 0.25, 1.35),
   jiggleKick: jiggleKick || (Math.random() < 0.5 ? -1 : 1) * (0.45 + strength * 0.45),
  };
  if (happy > 0) buddy.happyUntil = Math.max(buddy.happyUntil, elapsed + happy);
  if (pops > 0) spawnPop(buddy, pops);
 }

 function pokeBuddy(buddy, bias = 0) {
  if (motion.matches) return;
  if (elapsed - buddy.lastPokeAt < 2.2) buddy.combo = Math.min(buddy.combo + 1, 5);
  else buddy.combo = 1;
  buddy.lastPokeAt = elapsed;
  const power = Math.min(0.88 + buddy.combo * 0.11, 1.28);
  buddy.queuedBounces = buddy.combo >= 2 ? 1 : 0;
  triggerBounce(buddy, power, {
   happy: 1.05 + buddy.combo * 0.14,
   pops: buddy.combo >= 2 ? 4 : 3,
   delay: 0.04,
   jiggleKick: (bias || buddy.cfg.inward * 0.4) * 1.35,
  });
  // 让另一只团子扭头好奇看过来并跟着开心蹦一下
  for (const other of buddies) {
   if (other === buddy) continue;
   other.peerLookUntil = elapsed + 1.35;
   triggerBounce(other, 0.42 + (buddy.combo >= 3 ? 0.35 : 0), {
    happy: buddy.combo >= 3 ? 0.9 : 0.45,
    pops: buddy.combo >= 3 ? 2 : 1,
    delay: 0.14,
   });
  }
 }

 function gazeFromClientPoint(buddy, clientX, clientY) {
  const rect = buddy.svg.getBoundingClientRect();
  if (!rect.width || !rect.height) return {x: buddy.cfg.inward * 0.55, y: 0};
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.58;
  const dx = (clientX - cx) / 260;
  const dy = (clientY - cy) / 240;
  return {x: clamp(dx, -0.95, 0.95), y: clamp(dy, -0.75, 0.72)};
 }

 function resolveGaze(buddy, now) {
  const {inward} = buddy.cfg;
  if (elapsed < buddy.peerLookUntil) {
   return {x: inward * 0.92, y: -0.05};
  }
  if (focusTargetEl && now < focusUntil && document.body.contains(focusTargetEl)) {
   const r = focusTargetEl.getBoundingClientRect();
   if (r.width && r.height) return gazeFromClientPoint(buddy, r.left + r.width * 0.5, r.top + r.height * 0.5);
  }
  if (pointerPos && now < pointerUntil) {
   const g = gazeFromClientPoint(buddy, pointerPos.x, pointerPos.y);
   return {
    x: clamp(g.x * 0.78 + inward * 0.22, -0.92, 0.92),
    y: clamp(g.y * 0.72, -0.65, 0.62),
   };
  }
  // 默认温柔地朝中间购买卡片方向看
  const sheetRect = buySheet.getBoundingClientRect();
  if (sheetRect.width && sheetRect.height) {
   const targetY = buddy.side === 'left' ? sheetRect.top + sheetRect.height * 0.36 : sheetRect.top + sheetRect.height * 0.68;
   const g = gazeFromClientPoint(buddy, sheetRect.left + sheetRect.width * 0.5, targetY);
   return {
    x: clamp(g.x * 0.72 + inward * 0.25, -0.88, 0.88),
    y: clamp(g.y * 0.55 + buddy.idleEyeY, -0.52, 0.55),
   };
  }
  return {x: inward * 0.6, y: buddy.idleEyeY};
 }

 function paintBuddy(buddy, blink, blush, happyMode) {
  const {cfg} = buddy;
  const leanX = clamp(buddy.leanX.value, -26, 26);
  const squash = clamp(buddy.squash.value, -0.26, 0.38);
  const jiggle = clamp(buddy.jiggle.value, -1.2, 1.2);
  const liftY = clamp(buddy.jumpY, -68, 4);
  const {d, apexX, apexY, bottomWidth} = buildBuyBuddyPath({
   centerX: cfg.centerX,
   baseTopY: cfg.baseTopY,
   halfW: cfg.halfW,
   groundY: cfg.groundY,
   leanX,
   liftY,
   squash,
   jiggle,
  });

  buddy.shape.setAttribute('d', d);

  const airborne = clamp(-liftY / 56, 0, 1);
  buddy.shadow.setAttribute('cx', (cfg.centerX + leanX * 0.24).toFixed(1));
  buddy.shadow.setAttribute('rx', clamp(bottomWidth * 0.52 * (1 - airborne * 0.34), 46, 114).toFixed(1));
  buddy.shadow.setAttribute('ry', clamp(14.5 * (1 - airborne * 0.44) + squash * 4, 6.5, 19).toFixed(1));
  buddy.shadow.setAttribute('opacity', clamp(0.95 - airborne * 0.56 + squash * 0.2, 0.24, 1).toFixed(2));

  const glossDx = (apexX - cfg.centerX) * 0.72;
  const glossDy = (apexY - cfg.baseTopY) * 0.78;
  buddy.gloss.setAttribute('transform', `translate(${glossDx.toFixed(2)} ${glossDy.toFixed(2)}) rotate(${(cfg.glossRot + leanX * 0.22).toFixed(1)} ${cfg.glossX} ${cfg.glossY})`);

  const faceDx = leanX * 0.72 + buddy.eyeX.value * 9.5 + jiggle * 4.5;
  const faceDy = liftY * 0.96 + squash * 16 + buddy.eyeY.value * 6.5;
  const tiltDeg = clamp(buddy.tilt.value + jiggle * 3.8, -16, 16);
  buddy.face.setAttribute('transform', `translate(${faceDx.toFixed(2)} ${faceDy.toFixed(2)}) rotate(${tiltDeg.toFixed(2)} ${cfg.facePivotX} ${cfg.facePivotY})`);
  buddy.face.style.setProperty('--cheek-scale', (1 + blush * 0.24).toFixed(3));
  buddy.face.style.setProperty('--cheek-opacity', clamp(0.84 + blush * 0.16, 0.75, 1).toFixed(2));

  buddy.eyesOpen.setAttribute('opacity', happyMode ? '0' : '1');
  buddy.eyesHappy.setAttribute('opacity', happyMode ? '1' : '0');
  const mouthOpacity = happyMode ? 0.92 : (eager ? 0.62 : 0);
  buddy.mouth.setAttribute('opacity', mouthOpacity.toFixed(2));

  if (!happyMode) {
   const eyeScaleY = (1 + (eager ? 0.08 : 0)) * (1 - blink * 0.94);
   const glintOpacity = blink > 0.6 ? clamp(1 - (blink - 0.6) / 0.25, 0, 1) : 1;
   for (const [idx, [eye, glint]] of buddy.eyes.entries()) {
    const persp = idx === 0 ? 1 : -1;
    const scaleX = 1 + buddy.eyeX.value * persp * 0.08;
    eye.setAttribute('transform', `translate(${(buddy.eyeX.value * 8.5).toFixed(2)} ${(buddy.eyeY.value * 5.8).toFixed(2)}) scale(${scaleX.toFixed(3)} ${eyeScaleY.toFixed(3)})`);
    glint.setAttribute('transform', `translate(${(buddy.eyeX.value * 3.2).toFixed(2)} ${(buddy.eyeY.value * 2.4).toFixed(2)})`);
    glint.setAttribute('opacity', glintOpacity.toFixed(2));
   }
  }
 }

 function stepBuddy(buddy, gaze, seconds) {
  const {cfg} = buddy;
  const steps = Math.max(1, Math.ceil(seconds * 120));
  const dt = seconds / steps;

  for (let i = 0; i < steps; i++) {
   const t = elapsed - seconds + (i + 1) * dt;

   if (buddy.pendingHop && t >= buddy.pendingHop.at && !buddy.press) {
    const s = buddy.pendingHop.strength;
    buddy.jumpV = -(235 + s * 175);
    buddy.squash.velocity -= 3.6 + s * 3.2;
    buddy.jiggle.velocity += buddy.pendingHop.jiggleKick * 4.5;
    buddy.pendingHop = null;
   }

   // 腾空重力与落地 duang~ 回弹
   if (buddy.jumpY < 0 || buddy.jumpV < 0) {
    buddy.jumpV += 1480 * dt;
    buddy.jumpY += buddy.jumpV * dt;
    if (buddy.jumpY >= 0) {
     const impact = clamp(buddy.jumpV / 340, 0.2, 1.35);
     buddy.jumpY = 0;
     buddy.jumpV = 0;
     buddy.squash.velocity += 2.6 + impact * 4.8;
     buddy.jiggle.velocity += (cfg.inward * 1.4 + (Math.random() - 0.5) * 2.2) * impact * 3.4;
     if (buddy.queuedBounces > 0) {
      buddy.queuedBounces--;
      buddy.pendingHop = {at: t + 0.06, strength: 0.62, jiggleKick: -cfg.inward * 0.8};
     }
    }
   }

   const eagerWave = eager ? Math.sin(t * 7.2 + cfg.breathPhase) : 0;
   const breath = Math.sin(t * cfg.breathSpeed + cfg.breathPhase);
   const breath2 = Math.sin(t * (cfg.breathSpeed * 1.85) + cfg.breathPhase + 0.9);
   const confusedTilt = elapsed < buddy.confusedUntil ? -cfg.inward * 10.5 : 0;
   const pressCompression = buddy.press ? 1 : (buddy.pendingHop ? 0.58 * buddy.pendingHop.strength : 0);

   stepSpring(buddy.eyeX, gaze.x, dt);
   stepSpring(buddy.eyeY, gaze.y, dt);

   const targetLean = cfg.baseLean + gaze.x * 7.5 + buddy.idleLean + (buddy.press?.bias ?? 0) * 10 + eagerWave * 4.8;
   const leanAcc = stepSpring(buddy.leanX, targetLean, dt);
   const targetTilt = cfg.inward * 4.2 + gaze.x * 4.8 + buddy.idleTilt + confusedTilt + eagerWave * 3.6 + (buddy.press?.bias ?? 0) * 6;
   stepSpring(buddy.tilt, targetTilt, dt);

   const airStretch = buddy.jumpY < -2 ? clamp(-0.14 - Math.abs(buddy.jumpV) * 0.00028, -0.24, -0.04) : 0;
   const targetSquash = pressCompression * 0.3 + airStretch + breath * 0.032 + breath2 * 0.012 + (eager ? Math.abs(eagerWave) * 0.045 : 0);
   stepSpring(buddy.squash, clamp(targetSquash, -0.25, 0.36), dt);
   stepSpring(buddy.jiggle, clamp(-leanAcc / 1400, -1, 1), dt);
  }

  // 自然待机动作：偶尔歪头凑近看卡片，或自己开心地小蹦一下
  if (elapsed >= buddy.nextIdle && !buddy.press) {
   const roll = Math.random();
   if (eager && roll < 0.65) {
    triggerBounce(buddy, 0.42, {happy: 0, pops: 1, delay: 0.02});
   } else if (roll < 0.34) {
    buddy.idleLean = cfg.inward * random(4, 9);
    buddy.idleTilt = cfg.inward * random(2, 5.5);
    buddy.idleEyeY = random(-0.16, 0.14);
   } else if (roll < 0.58) {
    buddy.idleLean = random(-4, 4);
    buddy.idleTilt = random(-5, 5);
    buddy.idleEyeY = random(-0.08, 0.1);
   } else if (roll < 0.78) {
    triggerBounce(buddy, random(0.32, 0.52), {happy: 0.5, pops: Math.random() < 0.45 ? 1 : 0, delay: 0.05});
   } else {
    buddy.idleLean = 0;
    buddy.idleTilt = 0;
    buddy.idleEyeY = 0;
   }
   buddy.nextIdle = elapsed + (eager ? random(1.1, 2.2) : random(2.1, 4.2));
  }

  if (elapsed >= buddy.nextBlink) {
   buddy.blinkAt = elapsed;
   buddy.doubleBlink = Math.random() < 0.28;
   buddy.nextBlink = elapsed + random(2.1, 4.6);
  }
 }

 function animate(now) {
  const step = lastFrame === null ? 0 : Math.min((now - lastFrame) / 1000, 0.04);
  lastFrame = now;
  elapsed += step;

  if (eager && elapsed >= nextEagerPop) {
   const pick = buddies[Math.floor(Math.random() * buddies.length)];
   spawnPop(pick, 1);
   nextEagerPop = elapsed + random(0.85, 1.45);
  }

  for (const buddy of buddies) {
   const gaze = resolveGaze(buddy, now);
   stepBuddy(buddy, gaze, step);
   const blinkAge = elapsed - buddy.blinkAt;
   const blink = Math.max(blinkClosure(blinkAge), buddy.doubleBlink ? blinkClosure(blinkAge - 0.16) : 0);
   const happyMode = !!buddy.press || elapsed < buddy.happyUntil;
   const blush = Math.max(buddy.press ? 1 : 0, happyMode ? 0.85 : 0, eager ? 0.68 : 0);
   paintBuddy(buddy, blink, blush, happyMode);
  }
  frame = requestAnimationFrame(animate);
 }

 function paintStill() {
  for (const buddy of buddies) {
   buddy.leanX.value = buddy.cfg.baseLean;
   buddy.tilt.value = buddy.cfg.inward * 4.5;
   buddy.eyeX.value = buddy.cfg.inward * 0.55;
   buddy.eyeY.value = 0.04;
   buddy.squash.value = 0;
   buddy.jiggle.value = 0;
   buddy.jumpY = 0;
   paintBuddy(buddy, 0, eager ? 0.6 : 0.1, false);
  }
 }

 function syncAnimation() {
  if (motion.matches || document.hidden) {
   if (frame) cancelAnimationFrame(frame);
   frame = 0;
   lastFrame = null;
   if (motion.matches) paintStill();
  } else if (!frame) {
   frame = requestAnimationFrame(animate);
  }
 }

 for (const buddy of buddies) {
  buddy.el.addEventListener('pointerdown', event => {
   if (motion.matches || !event.isPrimary || event.button !== 0) return;
   const rect = buddy.svg.getBoundingClientRect();
   const relX = rect.width ? ((event.clientX - rect.left) / rect.width - 0.5) * 2 : 0;
   buddy.press = {pointerId: event.pointerId, bias: clamp(relX, -1, 1)};
   buddy.pendingHop = null;
   buddy.queuedBounces = 0;
   buddy.happyUntil = Math.max(buddy.happyUntil, elapsed + 0.5);
  });
  buddy.el.addEventListener('keydown', event => {
   if (event.key !== 'Enter' && event.key !== ' ') return;
   event.preventDefault();
   pokeBuddy(buddy, 0);
  });
 }

 document.addEventListener('pointerup', event => {
  for (const buddy of buddies) {
   if (buddy.press?.pointerId !== event.pointerId) continue;
   const bias = buddy.press.bias;
   buddy.press = null;
   pokeBuddy(buddy, bias);
  }
 });
 document.addEventListener('pointercancel', event => {
  for (const buddy of buddies) {
   if (buddy.press?.pointerId === event.pointerId) buddy.press = null;
  }
 });
 window.addEventListener('blur', () => {
  for (const buddy of buddies) buddy.press = null;
 });
 document.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' || motion.matches) return;
  pointerPos = {x: event.clientX, y: event.clientY};
  pointerUntil = performance.now() + 2200;
 });
 document.addEventListener('visibilitychange', syncAnimation);
 motion.addEventListener('change', syncAnimation);

 // 监听表单聚焦：两只团子凑过来一起盯着你当前填写的栏位
 buySheet.addEventListener('focusin', event => {
  const target = event.target.closest('input, button');
  if (!target) return;
  focusTargetEl = target;
  focusUntil = performance.now() + 6000;
 });
 buySheet.addEventListener('focusout', () => {
  focusUntil = performance.now() + 450;
 });

 syncAnimation();

 return {
  setEager(flag) {
   eager = !!flag;
   for (const buddy of buddies) buddy.el.classList.toggle('is-eager', eager);
   if (eager && !motion.matches) {
    nextEagerPop = elapsed + 0.28;
    for (const [idx, buddy] of buddies.entries()) {
     triggerBounce(buddy, 0.44, {happy: 0, pops: 1, delay: idx * 0.09});
    }
   }
  },
  react(type, targetEl = null) {
   if (targetEl) {
    focusTargetEl = targetEl;
    focusUntil = performance.now() + 4000;
   }
   if (type === 'nod') {
    for (const [idx, buddy] of buddies.entries()) {
     triggerBounce(buddy, 0.36, {happy: 0.5, pops: idx === 0 ? 1 : 0, delay: idx * 0.08});
    }
   } else if (type === 'cheer') {
    for (const [idx, buddy] of buddies.entries()) {
     buddy.queuedBounces = 1;
     triggerBounce(buddy, 1.05, {happy: 1.35, pops: 4, delay: idx * 0.09});
    }
   } else if (type === 'remind') {
    for (const buddy of buddies) {
     buddy.confusedUntil = elapsed + 1.2;
     buddy.jiggle.velocity += -buddy.cfg.inward * 3.8;
    }
   }
  },
 };
}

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
 const buddies = setupBuyBuddies(root);

 if (submitBtn && buddies) {
  submitBtn.addEventListener('pointerenter', () => buddies.setEager(true));
  submitBtn.addEventListener('pointerleave', () => buddies.setEager(false));
  submitBtn.addEventListener('focus', () => buddies.setEager(true));
  submitBtn.addEventListener('blur', () => buddies.setEager(false));
 }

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
  buddies?.react('nod', input);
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
   buddies?.react('remind', emailInput);
   return;
  }
  setStatus('邮箱格式已确认；官网支付与查单接口接入后，点击此处即可查询已购记录或改绑平台。', 'accent');
  buddies?.react('nod', emailInput);
 });

 couponBtn?.addEventListener('click', () => {
  const code = couponInput?.value.trim() || '';
  if (!code) {
   setStatus('请先输入优惠码再点击应用。');
   couponInput?.focus();
   buddies?.react('remind', couponInput);
   return;
  }
  setStatus('官网支付接口接入后将自动校验优惠码并更新实付金额。', 'accent');
  buddies?.react('nod', couponInput);
 });

 submitBtn?.addEventListener('click', () => {
  const email = emailInput?.value.trim() || '';
  const rows = [...list.querySelectorAll('[data-binding-platform]')];
  const emptyNick = rows.find(row => !(row.querySelector('.binding-nick')?.value.trim()));
  if (!email || !emailInput.checkValidity()) {
   setStatus('请先填写有效的邮箱地址。', 'accent');
   emailInput?.focus();
   buddies?.react('remind', emailInput);
   return;
  }
  if (!rows.length) {
   setStatus('请至少选择一个直播平台并填写昵称。', 'accent');
   buddies?.react('remind', root.querySelector('[data-buy-platforms]'));
   return;
  }
  if (emptyNick) {
   const nickInput = emptyNick.querySelector('.binding-nick');
   setStatus(`请填写「${emptyNick.dataset.bindingPlatform}」的昵称。`, 'accent');
   nickInput?.focus();
   buddies?.react('remind', nickInput);
   return;
  }
  setStatus('信息填写完整；官网支付接口尚未正式接入，接入后将直接拉起收银台并等待付款确认。', 'accent');
  buddies?.react('cheer', submitBtn);
 });
}
