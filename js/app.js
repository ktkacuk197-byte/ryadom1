// ==========================================================
// js/app.js — события, авторизация, подписка на данные, запуск
// ==========================================================
'use strict';

/* ===================== события ===================== */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el) return;
  const fn = ACT[el.dataset.a];
  if (fn) fn(el, el.dataset.v, el.dataset.id, e);
});
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]');
  if (!f) return;
  e.preventDefault();
  const fn = FORMS[f.dataset.form];
  if (fn) fn(f);
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') { S.q = e.target.value; const l = $('#list'); if (l) l.innerHTML = listHTML(); }
});
document.addEventListener('change', async e => {
  if (e.target.id !== 'photoInput') return;
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  S.photoBusy = true;
  try { S.createPhoto = await compressImage(file); }
  catch(err){ toast(errText(err), 'err'); }
  S.photoBusy = false;
  const box = $('#photoBox'); if (box) box.innerHTML = photoFieldHTML();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.sheet) closeSheet(); });

/* ===================== данные и авторизация ===================== */
function stopData(){ S.unsubs.forEach(u => { try { u(); } catch(e){} }); S.unsubs = []; }
function startData(){
  stopData();
  S.listings = []; S.incoming = []; S.outgoing = []; S.loaded = false;
  // без адреса (гость) объявления не загружаем
  if (S.profile.addressKey) S.unsubs.push(Store.subscribeListings(S.profile.addressKey, list => { S.listings = list; S.loaded = true; refresh(); }));
  else S.loaded = true;
  S.unsubs.push(Store.subscribeResponses(S.user.uid, r => { S.incoming = r.incoming; S.outgoing = r.outgoing; refresh(); }));
}

async function onAuth(user){
  stopData();
  closeSheet(true);
  if (!user) {
    S.user = null; S.profile = null; S.pendingName = '';
    S.view = 'auth'; S.authTab = 'login';
    S.draft = {}; S.createPhoto = null;
    render(); return;
  }
  S.user = user;
  try {
    let p = await Store.getProfile(user.uid);
    if (!p) {
      p = {
        name: S.pendingName || user.displayName || tgFull() || (user.email || '').split('@')[0] || 'Гость',
        email: user.email, contact: tgContact(), addressKey: null, createdAt: Date.now()
      };
      await Store.saveProfile(user.uid, p);
    }
    S.profile = p;
    if (!p.addressKey && !user.isGuest) { S.addrEdit = false; S.view = 'address'; render(); return; }
    startData();
    S.view = 'feed'; render();
  } catch(e){
    console.error(e);
    toast(errText(e), 'err');
    S.view = 'auth'; render();
  }
}

/* ===================== старт ===================== */
render();
try { Store.init(onAuth); }
catch(e){
  console.error('Firebase init failed, switching to demo', e);
  Store = Local; Store.init(onAuth);
}
