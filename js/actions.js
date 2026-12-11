// ==========================================================
// js/actions.js — обработчики кликов (ACT) и отправки форм (FORMS)
// ==========================================================
'use strict';

/* ===================== действия ===================== */
function busy(btn, on){ if (btn) btn.disabled = on; }
function saveAuthDraft(){
  const f = $('form[data-form=auth]'); if (!f) return;
  const d = Object.fromEntries(new FormData(f));
  S.authEmail = d.email || ''; if (d.fullname != null) S.authName = d.fullname;
}
function saveDraft(){
  const f = $('form[data-form=create]'); if (!f) return;
  S.draft = Object.fromEntries(new FormData(f));
}

const ACT = {
  nav(el, v){ hap(); go(v); },
  goCreate(el, v){ S.createType = v || 'offer'; go('create'); },
  authTab(el, v){ saveAuthDraft(); S.authTab = v; render(); },
  feedType(el, v){ S.feedType = v; render(); },
  cat(el, v){ S.cat = v; hap(); render(); },
  mineTab(el, v){ S.mineTab = v; render(); },
  createType(el, v){ saveDraft(); S.createType = v; render(); },
  pickCat(el, v){ S.createCat = v; hap(); el.parentElement.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === el)); },
  open(el, v, id){ showListing(id); },
  closeSheet(){ closeSheet(); },
  toIncoming(){ S.mineTab = 'in'; go('mine'); },
  backDetail(el, v, id){ const l = S.listings.find(x => x.id === id); if (l) { S.sheet = {mode:'detail', id}; $('#sheet-body').innerHTML = listingSheetHTML(l); } },
  respondForm(el, v, id){
    const l = S.listings.find(x => x.id === id); if (!l) return;
    S.sheet = {mode:'respond', id};
    $('#sheet-body').innerHTML = respondFormHTML(l);
  },
  link(el, url){
    if (/^https:\/\/t\.me\//.test(url) && inTG) { try { tg.openTelegramLink(url); return; } catch(e){} }
    if (/^tel:/.test(url)) { location.href = url; return; }
    window.open(url, '_blank');
  },
  async toggleActive(el, v, id){
    const l = S.listings.find(x => x.id === id); if (!l) return;
    try { await Store.updateListing(id, {active: l.active === false}); toast(l.active === false ? 'Объявление снова опубликовано' : 'Объявление скрыто'); }
    catch(e){ toast(errText(e), 'err'); }
  },
  async delListing(el, v, id){
    if (!await ask('Удалить объявление?')) return;
    try { await Store.deleteListing(id); closeSheet(); toast('Объявление удалено'); } catch(e){ toast(errText(e), 'err'); }
  },
  async accept(el, v, id){
    if (!S.profile.contact) { toast('Сначала укажите контакт в профиле', 'err'); ACT.editProfile(); return; }
    try { await Store.updateResponse(id, {status:'accepted', ownerContact:S.profile.contact || ''}); hapOk(); toast('Отклик принят — контакты открыты'); }
    catch(e){ toast(errText(e), 'err'); }
  },
  async decline(el, v, id){
    try { await Store.updateResponse(id, {status:'declined'}); toast('Отклик отклонён'); } catch(e){ toast(errText(e), 'err'); }
  },
  async withdraw(el, v, id){
    if (!await ask('Отозвать отклик?')) return;
    try { await Store.deleteResponse(id); toast('Отклик отозван'); } catch(e){ toast(errText(e), 'err'); }
  },
  editProfile(){ S.addrEdit = true; go('address'); },
  cancelAddr(){ S.addrEdit = false; go('profile'); },
  async logout(){
    if (!await ask(S.user.isGuest ? 'Выйти из гостевого аккаунта? Вернуться в него будет нельзя, а ваши объявления останутся — лучше сначала удалите их.' : 'Выйти из аккаунта?')) return;
    try { await Store.signOut(); } catch(e){ toast(errText(e), 'err'); }
  },
  async guest(el){
    busy(el, true);
    try { await Store.signInGuest(); }
    catch(e){
      const off = e && e.code === 'auth/operation-not-allowed';
      toast(errText(off ? {code:'auth/admin-restricted-operation'} : e), 'err'); busy(el, false);
    }
  },
  removePhoto(){ S.createPhoto = null; $('#photoBox').innerHTML = photoFieldHTML(); },
  async forgot(){
    const e = ($('input[name=email]') || {}).value;
    if (!e || !e.trim()) return toast('Введите почту в поле выше', 'err');
    try { await Store.resetPassword(e.trim()); toast('Письмо для сброса пароля отправлено'); }
    catch(err){ toast(errText(err), 'err'); }
  }
};

const FORMS = {
  async auth(f){
    const d = Object.fromEntries(new FormData(f));
    const email = clean(d.email), pass = d.password || '';
    const btn = f.querySelector('button[type=submit]');
    busy(btn, true);
    try {
      if (S.authTab === 'register') {
        const name = clean(d.fullname);
        if (!name) throw {code:'app/name'};
        if (pass.length < 6) throw {code:'auth/weak-password'};
        S.pendingName = name;
        await Store.signUp(email, pass, name);
      } else {
        await Store.signIn(email, pass);
      }
    } catch(e){ toast(errText(e), 'err'); busy(btn, false); }
  },

  async address(f){
    const d = Object.fromEntries(new FormData(f));
    const guest = !!S.user.isGuest;
    const city = clean(d.city), street = clean(d.street), house = clean(d.house);
    const name = clean(d.fullname) || (guest ? S.profile.name : '');
    const contact = normContact(d.contact);
    const key = addrKey(city, street, house);
    if (!name || !nCity(city) || !nStreet(street) || !nHouse(house)) return toast('Заполните город, улицу и дом', 'err');
    if (!contact && !guest) return toast('Укажите, как с вами связаться', 'err');
    const btn = f.querySelector('button[type=submit]'); busy(btn, true);
    const patch = {
      name, contact, addressKey:key,
      addressLabel: `${city}, ${street}, д. ${house}`,
      address:{city, street, house, apt:clean(d.apt)}
    };
    const hadAddress = !!S.profile.addressKey;
    try {
      await Store.saveProfile(S.user.uid, patch);
      S.profile = {...S.profile, ...patch};
      // гость, впервые указавший адрес, сразу попадает в ленту
      const wasEdit = S.addrEdit && hadAddress; S.addrEdit = false;
      startData();
      hapOk();
      go(wasEdit ? 'profile' : 'feed');
      toast('Готово! Вы в доме: ' + patch.addressLabel);
    } catch(e){ toast(errText(e), 'err'); busy(btn, false); }
  },

  async create(f){
    const d = Object.fromEntries(new FormData(f));
    const title = clean(d.title);
    if (!title) return toast('Введите название', 'err');
    if (!S.profile.addressKey) return toast('Сначала укажите адрес в профиле', 'err');
    if (S.photoBusy) return toast('Фото ещё обрабатывается, секунду', 'err');
    const type = S.createType;
    const l = {
      type, title,
      description: String(d.description || '').trim(),
      category: S.createCat,
      priceHour: num(d.priceHour), priceDay: num(d.priceDay),
      deposit: type === 'offer' ? num(d.deposit) : null,
      active: true,
      authorId: S.user.uid, authorName: S.profile.name,
      addressKey: S.profile.addressKey,
      createdAt: Date.now()
    };
    if (S.createPhoto) l.photo = S.createPhoto;
    const btn = f.querySelector('button[type=submit]'); busy(btn, true);
    try {
      await Store.addListing(l);
      S.draft = {}; S.createPhoto = null; S.feedType = type; S.cat = 'all'; S.q = '';
      hapOk();
      go('feed');
      toast('Опубликовано! Его видят соседи по дому');
    } catch(e){ toast(errText(e), 'err'); busy(btn, false); }
  },

  async respond(f){
    const d = Object.fromEntries(new FormData(f));
    const l = S.listings.find(x => x.id === f.dataset.id); if (!l) return;
    const contact = normContact(d.contact);
    if (!contact) return toast('Укажите контакт', 'err');
    const btn = f.querySelector('button[type=submit]'); busy(btn, true);
    try {
      await Store.addResponse({
        listingId:l.id, listingTitle:l.title, listingType:l.type,
        ownerId:l.authorId, ownerName:l.authorName,
        fromId:S.user.uid, fromName:S.profile.name, fromContact:contact,
        message:String(d.message || '').trim(), status:'pending', ownerContact:null, createdAt:Date.now()
      });
      hapOk(); closeSheet(); toast('Отклик отправлен! Ждите ответа соседа');
    } catch(e){ toast(errText(e), 'err'); busy(btn, false); }
  }
};
