// JAS.BLACK family eye menu: open/close, the Updates sign-up (jas.black/subscribe.php, then Kit from the
// browser), Ko-fi and jas.black links, and jbAfterExport(). Load after the markup.
// If the app has its own keyboard shortcuts, make its keydown handler ignore events from .jb-menu-wrap:
//   if (e.target.closest && e.target.closest('.jb-menu-wrap')) return;
(() => {
  const SLUG = 'mosh';
  const OPENED = Date.now();          // the sign-up's 3-second spam trap counts from page load
  const btn = document.getElementById('jbEyeBtn'), pop = document.getElementById('jbMenu');
  const form = document.getElementById('jbUpdForm'), mail = document.getElementById('jbUpdMail');
  const go = document.getElementById('jbUpdGo'), note = document.getElementById('jbUpdNote');
  const NOTE = note.textContent;
  const open = (on) => {
    pop.hidden = !on; btn.setAttribute('aria-expanded', on);
    if (on) { note.textContent = NOTE; note.className = 'jb-pop-note'; }
  };
  btn.addEventListener('click', (e) => { e.stopPropagation(); open(pop.hidden); });
  document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !pop.contains(e.target) && e.target !== btn && !btn.contains(e.target)) open(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) { e.stopPropagation(); open(false); btn.focus(); } }, true);
  // links close the menu
  pop.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => open(false)));
  // keep typing in the box (and Space/Enter on the eye key) from reaching the tool's keyboard shortcuts
  const wrap = btn.closest('.jb-menu-wrap');
  wrap.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
  wrap.addEventListener('keyup', (e) => e.stopPropagation());
  // Kit: once jas.black has the sign-up, the browser sends it to Kit's form the way Kit's own hosted
  // form does, which sends the double opt-in email (Kit's API adds people without it).
  async function jbKit(email, source) {
    const kf = new FormData();
    kf.append('email_address', email); kf.append('fields[source]', source); kf.append('tags[]', '26946511');
    try { const kr = await fetch('https://app.kit.com/forms/10283940/subscriptions', { method: 'POST', body: kf, headers: { Accept: 'application/json' } }); return await kr.json(); } catch { return { blocked: true }; }
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!mail.checkValidity() || !mail.value.trim()) { note.textContent = 'Please check your email address.'; note.className = 'jb-pop-note err'; return; }
    const fd = new FormData();
    fd.append('email', mail.value.trim()); fd.append('into[]', 'tools'); fd.append('from', SLUG);
    fd.append('t', String(OPENED)); fd.append('website', '');
    go.disabled = true;
    try {
      const r = await fetch('https://jas.black/subscribe.php', { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        const k = j.kit ? await jbKit(String(fd.get('email')), SLUG) : null;
        if (k && k.blocked) {
          const a = document.createElement('a'); a.href = 'https://jas-black.kit.com/list'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'confirm here';
          note.textContent = 'Nearly there: your browser blocked the list service, so please '; note.append(a, '.'); note.className = 'jb-pop-note ok'; mail.value = ''; go.disabled = false; return;
        }
        if (k && k.status === 'quarantined' && /^https:\/\/app\.kit\.com\//.test(k.url || '')) {
          const a = document.createElement('a'); a.href = k.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'confirm you’re human';
          note.textContent = 'Nearly there: '; note.append(a, ' and you’re in.'); note.className = 'jb-pop-note ok'; mail.value = ''; go.disabled = false; return;
        }
        note.textContent = 'You’re in. Thanks!'; note.className = 'jb-pop-note ok'; mail.value = '';
        setTimeout(() => open(false), 2200);
      } else { note.textContent = j.error || 'That didn’t work. Please try again in a moment.'; note.className = 'jb-pop-note err'; }
    } catch { note.textContent = 'That didn’t work. Try again, or join at jas.black.'; note.className = 'jb-pop-note err'; }
    go.disabled = false;
  });

  // The message after an export (creative tools only: things people make and post). Delete this block in utility tools.
  // Call window.jbAfterExport() once each time a recording or still has been saved.
  // Shown on the 2nd export and then every 5th (2, 7, 12, ...), for 9 s, closable.
  let tagT = 0;
  window.jbAfterExport = () => {
    let n = 0;
    try { n = (+localStorage.getItem('jb-exports') || 0) + 1; localStorage.setItem('jb-exports', n); } catch { n = 2; }
    if (n < 2 || (n - 2) % 5) return;
    let el = document.getElementById('jbTag');
    if (!el) {
      el = document.createElement('div'); el.id = 'jbTag'; el.className = 'jb-tag'; el.setAttribute('role', 'status');
      el.innerHTML = '<span>If you post it, tag <b>@jas___black</b>. I love seeing what people make, and I repost my favourites.</span><button type="button" aria-label="Close">×</button>';
      el.querySelector('button').onclick = () => { el.classList.add('out'); setTimeout(() => { el.hidden = true; }, 300); };
      document.body.appendChild(el);
    }
    el.hidden = false; el.classList.remove('out');
    clearTimeout(tagT); tagT = setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.hidden = true; }, 300); }, 9000);
  };
})();

