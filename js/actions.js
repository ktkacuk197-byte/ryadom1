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
  nav(el, v){ hap(); if (v === 'create' && S.view !== 'create') S.createKind = S.view === 'sale' ? 'sale' : 'rent'; go(v); },
  goCreate(el, v){ S.createKind = v === 'sale' ? 'sale' : 'rent'; S.createType = v === 'request' ? 'request' : 'offer'; go('create'); },
  createKind(el, v){ saveDraft(); S.createKind = v; render(); },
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
  async pay(el, v, id){
    if (Store.mode !== 'demo' && !inTG) return toast('Оплата работает внутри Telegram — откройте приложение через бота', 'err');
    busy(el, true);
    try {
      const url = await Store.requestPayment(id, S.user.uid);
      if (url === 'demo') return toast('Демо-оплата…');
      tg.openInvoice(url, st => {
        busy(el, false);
        if (st === 'paid') { hapOk(); toast('Оплачено! Контакт соседа открыт'); }
        else if (st === 'failed') toast('Оплата не прошла', 'err');
      });
    } catch(e){ toast(errText(e), 'err'); busy(el, false); }
  },
  async received(el, v, id){
    if (!await ask('Вы получили вещь? После этого продавцу будет выплачена оплата.')) return;
    try { await Store.updateResponse(id, {status:'completed'}); hapOk(); toast('Сделка завершена'); }
    catch(e){ toast(errText(e), 'err'); }
  },
  async accept(el, v, id){
    const r = S.incoming.find(x => x.id === id);
    if (r && r.priced) {
      const l = S.listings.find(x => x.id === r.listingId);
      if (!l) return toast('Объявление не найдено', 'err');
      return openSheet(dealFormHTML(r, l), {mode:'deal', id});
    }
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
    if (!await ask('Выйти из аккаунта?')) return;
    try { await Store.signOut(); } catch(e){ toast(errText(e), 'err'); }
  },
  async forgot(){
    const e = ($('input[name=email]') || {}).value;
    if (!e || !e.trim()) return toast('Введите почту в поле выше', 'err');
    try { await Store.resetPassword(e.trim()); toast('Письмо для сброса пароля отправлено'); }
    catch(err){ toast(errText(err), 'err'); }
  }
};

const FORMS = {
  async deal(f){
    const r = S.incoming.find(x => x.id === f.dataset.id);
    const l = r && S.listings.find(x => x.id === r.listingId);
    if (!l) return toast('Объявление не найдено', 'err');
    const d = Object.fromEntries(new FormData(f)), sale = kindOf(l) === 'sale';
    const unit = sale ? 'item' : d.unit, qty = sale ? 1 : Math.min(90, num(d.qty) || 1);
    const rate = sale ? l.price : unit === 'hour' ? l.priceHour : l.priceDay;
    if (!rate) return toast('В объявлении не указана цена', 'err');
    const btn = f.querySelector('button[type=submit]'); busy(btn, true);
    try {
      await Store.updateResponse(r.id, {status:'awaiting_payment', ownerContact:S.profile.contact || '', deal:{unit, qty, base:rate * qty}});
      hapOk(); closeSheet(); toast('Готово — сосед увидит кнопку оплаты');
    } catch(e){ toast(errText(e), 'err'); busy(btn, false); }
  },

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
    const city = clean(d.city), street = clean(d.street), house = clean(d.house), name = clean(d.fullname);
    const contact = normContact(d.contact);
    const key = addrKey(city, street, house);
    if (!name || !nCity(city) || !nStreet(street) || !nHouse(house)) return toast('Заполните город, улицу и дом', 'err');
    if (!contact) return toast('Укажите, как с вами связаться', 'err');
    const btn = f.querySelector('button[type=submit]'); busy(btn, true);
    const patch = {
      name, contact, addressKey:key,
      addressLabel: `${city}, ${street}, д. ${house}`,
      address:{city, street, house, apt:clean(d.apt)}
    };
    try {
      await Store.saveProfile(S.user.uid, patch);
      S.profile = {...S.profile, ...patch};
      const wasEdit = S.addrEdit; S.addrEdit = false;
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
    const sale = S.createKind === 'sale';
    const type = sale ? 'offer' : S.createType;
    if (sale && !num(d.price)) return toast('Укажите цену', 'err');
    const l = {
      kind: sale ? 'sale' : 'rent', type, title,
      description: String(d.description || '').trim(),
      category: S.createCat,
      price: sale ? num(d.price) : null,
      priceHour: sale ? null : num(d.priceHour), priceDay: sale ? null : num(d.priceDay),
      deposit: !sale && type === 'offer' ? num(d.deposit) : null,
      active: true,
      authorId: S.user.uid, authorName: S.profile.name,
      addressKey: S.profile.addressKey,
      createdAt: Date.now()
    };
    const btn = f.querySelector('button[type=submit]'); busy(btn, true);
    try {
      await Store.addListing(l);
      S.draft = {}; S.feedType = type; S.cat = 'all'; S.q = '';
      hapOk();
      go(sale ? 'sale' : 'feed');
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
        listingId:l.id, listingTitle:l.title, listingType:l.type, listingKind:kindOf(l), priced:isPriced(l),
        ownerId:l.authorId, ownerName:l.authorName,
        fromId:S.user.uid, fromName:S.profile.name, fromContact:contact,
        message:String(d.message || '').trim(), status:'pending', ownerContact:null, createdAt:Date.now()
      });
      hapOk(); closeSheet(); toast('Отклик отправлен! Ждите ответа соседа');
    } catch(e){ toast(errText(e), 'err'); busy(btn, false); }
  }
};
