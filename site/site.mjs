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

const hero = document.querySelector('.dango-hero');
if (hero) setupDango(hero);

function setupDango(hero) {
 const art = hero.querySelector('.dango-art');
 const body = hero.querySelector('.dango-body');
 const face = hero.querySelector('.dango-face');
 const shadow = hero.querySelector('.dango-shadow');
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
 const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
 const spring = (stiffness, damping) => ({value: 0, velocity: 0, stiffness, damping});
 const eyeAngle = spring(215, 18);
 const eyeLift = spring(215, 18);
 const eyeAttention = spring(215, 18);
 const faceAngle = spring(90, 10.2);
 const faceLift = spring(90, 10.2);
 const faceTilt = spring(90, 10.2);
 const bodyAngle = spring(56, 7.8);
 const bodySquash = spring(56, 7.8);
 const bodyHop = spring(56, 7.8);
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
 let hopAt = -Infinity;
 let hopStrength = 0;
 let hopLaunched = true;
 let cheerAt = -Infinity;
 let frame = 0;
 let lastFrame = null;
 let inView = true;

 function stepSpring(state, target, step) {
  state.velocity += ((target - state.value) * state.stiffness - state.velocity * state.damping) * step;
  state.value += state.velocity * step;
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
  const scale = 1 + clamp(bodySquash.value, -.045, .055);
  const hop = bodyHop.value < 0 ? 3 * Math.expm1(bodyHop.value / 3) : bodyHop.value;
  const shear = clamp(bodyAngle.velocity * .2, -2.4, 2.4);
  body.setAttribute('transform', `translate(720 ${845 - hop}) rotate(${bodyAngle.value}) skewX(${shear}) scale(${scale} ${1 / scale}) translate(-720 -845)`);
  shadow.setAttribute('transform', `translate(720 856) scale(${scale - Math.max(0, hop) * .006} 1) translate(-720 -856)`);
  face.setAttribute('transform', `translate(${faceX * 30} ${-faceLift.value * 13}) rotate(${faceTilt.value} 720 526)`);
  face.style.setProperty('--cheek-scale', 1 + blush * .13);
  face.style.setProperty('--cheek-opacity', .88 + blush * .12);
  const eyeHeight = (1 + eyeAttention.value * .035) * (1 - blink * .94);
  for (const [index, [eye, glint]] of eyes.entries()) {
   const side = index === 0 ? 1 : -1;
   eye.setAttribute('transform', `translate(${eyeX * 16} ${-eyeLift.value * 9}) scale(${1 + eyeX * side * .11} ${eyeHeight})`);
   glint.setAttribute('transform', `translate(${eyeX * 10} ${-eyeLift.value * 6 - eyeAttention.value * 2})`);
   glint.setAttribute('opacity', (1 - blink) ** 2);
  }
 }

 function startHop(strength) {
  hopAt = elapsed;
  hopStrength = strength;
  hopLaunched = false;
 }

 function startBlink(at, twice = false) {
  blinkAt = at;
  doubleBlink = twice;
  nextBlink = at + random(2, 4.4);
 }

 function blinkClosure(age) {
  const closeTime = .052;
  const openTime = .104;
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
  const hopAge = elapsed - hopAt;
  const preparing = hopAge < .085;
  if (!preparing && !hopLaunched) {
   bodyHop.velocity = Math.min(bodyHop.velocity + 205 * hopStrength, 205);
   hopLaunched = true;
  }
  const breath = .0045 * Math.sin(elapsed * 1.8) + .0018 * Math.sin(elapsed * 3.4 + .5);
  const squash = preparing ? .15 * hopStrength : clamp(-bodyHop.velocity * .00042, -.044, .035);

  // Substeps keep the same spring response on fast displays and after a dropped frame.
  const steps = Math.max(1, Math.ceil(seconds * 120));
  const dt = seconds / steps;
  for (let i = 0; i < steps; i++) {
   stepSpring(eyeAngle, gaze.angle, dt);
   stepSpring(eyeLift, gaze.lift, dt);
   stepSpring(eyeAttention, attention, dt);
   stepSpring(faceAngle, eyeAngle.value, dt);
   stepSpring(faceLift, eyeLift.value, dt);
   stepSpring(faceTilt, clamp(eyeAngle.value / 72, -1, 1) * 10.5, dt);
   stepSpring(bodyAngle, Math.sin(radians(faceAngle.value)) * 3.4, dt);
   stepSpring(bodyHop, preparing ? -9 * hopStrength : 0, dt);
   stepSpring(bodySquash, breath + squash, dt);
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
  const blush = cheerAge < .52 ? Math.sin(cheerAge / .52 * Math.PI) : 0;
  paintPose(blink, blush);
  frame = requestAnimationFrame(animate);
 }

 function paintStillPose() {
  const index = controlIndex() ?? indexOf(focusedControl);
  const {angle, lift} = index === null ? {angle: 0, lift: 0} : sectorGazes[index];
  for (const [state, value] of [
   [eyeAngle, angle], [faceAngle, angle], [eyeLift, lift], [faceLift, lift],
   [eyeAttention, Number(index !== null)], [faceTilt, angle / 72 * 10.5],
   [bodyAngle, 0], [bodyHop, 0], [bodySquash, 0],
  ]) {
   state.value = value;
   state.velocity = 0;
  }
  hopAt = cheerAt = blinkAt = -Infinity;
  hopLaunched = true;
  pointerGaze = null;
  highlight(index);
  paintPose();
 }

 function syncAnimation() {
  if (motion.matches || !inView || document.hidden) {
   if (frame) cancelAnimationFrame(frame);
   frame = 0;
   lastFrame = null;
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
  const up = 526 - (event.clientY - top) * 880 / height;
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
  startHop(1);
  cheerAt = elapsed;
  startBlink(elapsed + .05);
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
