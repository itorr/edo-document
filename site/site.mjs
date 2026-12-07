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
 const body = hero.querySelector('.dango-body');
 const face = hero.querySelector('.dango-face');
 const eyes = [...face.querySelectorAll('.dango-eye')].map(eye => [eye, eye.querySelector('.dango-glint')]);
 const sectors = [...hero.querySelectorAll('.arc-sector')];
 const angles = sectors.map(sector => Number(sector.dataset.angle));
 const controls = [...sectors, ...hero.querySelectorAll('.feature-shortcuts a')];
 const popover = hero.querySelector('#feature-popover');
 const panels = [...popover.querySelectorAll('[data-feature]')];
 const announcement = popover.querySelector('[aria-live]');
 const motion = matchMedia('(prefers-reduced-motion: reduce)');

 let activeIndex = null;
 let hoveredControl = null;
 let focusedControl = null;
 let openingControl = null;
 let restoringFocus = false;
 let gazedIndex = null;
 const indexOf = control => control ? Number(control.dataset.index) : null;
 const aimedIndex = () => activeIndex ?? indexOf(hoveredControl ?? focusedControl);

 let patrolIndex = 0;
 let direction = 1;
 let patrolTime = 0;
 let currentAngle = 0;
 let velocity = 0;
 let elapsed = 0;
 let blinkAt = 3 + Math.random() * 2;
 let jumpAt = -Infinity;
 let frame = 0;
 let lastFrame = 0;
 let inView = true;

 function highlight(index) {
  if (gazedIndex === index) return;
  if (gazedIndex !== null) sectors[gazedIndex].classList.remove('is-gazed');
  if (index !== null) sectors[index].classList.add('is-gazed');
  gazedIndex = index;
 }

 function paintPose(angle, breath, jump, blink) {
  const radians = angle * Math.PI / 180;
  const x = Math.sin(radians);
  const y = -Math.cos(radians);
  const tilt = x * 4.5;
  body.setAttribute('transform', `translate(${x * 12} ${breath * 2.5 - jump * 12}) rotate(${x * 1.6} 720 760) translate(720 760) scale(${1 + breath * .005 + jump * .01} ${1 + breath * .006 + jump * .015}) translate(-720 -760)`);
  face.setAttribute('transform', `translate(${x * 42} ${y * 24 + breath * 2.5 - jump * 18}) rotate(${tilt} 720 520)`);
  for (const [index, [eye, glint]] of eyes.entries()) {
   const side = index === 0 ? 1 : -1;
   eye.setAttribute('transform', `translate(${x * 10} ${y * 7}) scale(${1 + x * side * .11} ${1 - blink * .93})`);
   glint.setAttribute('transform', `translate(${x * 7} ${y * 5})`);
  }
 }

 function animate(now) {
  const step = lastFrame ? Math.min((now - lastFrame) / 1000, .035) : 0;
  lastFrame = now;
  elapsed += step;
  const aiming = aimedIndex();
  if (aiming === null) {
   patrolTime += step;
   if (patrolTime >= 1.8) {
    if (patrolIndex + direction < 0 || patrolIndex + direction >= sectors.length) direction *= -1;
    patrolIndex += direction;
    patrolTime = 0;
   }
  }

  const targetIndex = aiming ?? patrolIndex;
  const targetAngle = angles[targetIndex];
  velocity += ((targetAngle - currentAngle) * 94 - velocity * 17) * step;
  currentAngle += velocity * step;
  highlight(Math.abs(currentAngle - targetAngle) < 8 ? targetIndex : null);

  const sinceJump = elapsed - jumpAt;
  const jump = sinceJump < .43 ? Math.sin(sinceJump / .43 * Math.PI) : 0;
  const blinkTime = elapsed - blinkAt;
  const blink = blinkTime >= 0 && blinkTime < .18 ? Math.sin(blinkTime / .18 * Math.PI) ** 2 : 0;
  if (blinkTime >= .18) blinkAt = elapsed + 3 + Math.random() * 2;
  paintPose(currentAngle, Math.sin(elapsed * 2 * Math.PI / 4.2), jump, blink);
  frame = requestAnimationFrame(animate);
 }

 function syncAnimation() {
  if (motion.matches || !inView || document.hidden) {
   if (frame) cancelAnimationFrame(frame);
   frame = 0;
   lastFrame = 0;
   if (motion.matches) {
    const index = aimedIndex();
    currentAngle = index === null ? 0 : angles[index];
    velocity = 0;
    highlight(index);
    paintPose(currentAngle, 0, 0, 0);
   }
  } else if (!frame) {
   frame = requestAnimationFrame(animate);
  }
 }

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
  jumpAt = elapsed;
  blinkAt = elapsed + .055;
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

  hoveredControl = null;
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
  observer.observe(hero.querySelector('.dango-art'));
 }
 syncAnimation();
}
