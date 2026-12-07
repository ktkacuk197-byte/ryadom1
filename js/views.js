// ==========================================================
// js/views.js — экраны и карточки (функции, возвращающие HTML)
// ==========================================================
'use strict';

/* ===================== иконки ===================== */
const IC = {
  tag:'<svg viewBox="0 0 24 24"><path d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.5" cy="8.5" r="1.2"/></svg>',
  home:'<svg viewBox="0 0 24 24"><path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9"/></svg>',
  plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  box:'<svg viewBox="0 0 24 24"><path d="M4 7l8-4 8 4-8 4-8-4z"/><path d="M4 7v10l8 4 8-4V7"/><path d="M12 11v10"/></svg>',
  user:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>'
};

/* ===================== вспомогательные шаблоны ===================== */
const market = () => S.view === 'sale' ? 'sale' : 'rent';
const tagHTML = l => kindOf(l) === 'sale' ? '<span class="tag sale">Продаётся</span>'
  : `${tagHTML(l)}`;
const dealText = d => d && d.unit !== 'item' ? `${d.qty} ${UNIT[d.unit]}` : '';
function seg(items, active, action){
  return `<div class="seg">${items.map(i => `<button type="button" class="${i.id===active?'on':''}" data-a="${action}" data-v="${i.id}">${i.label}</button>`).join('')}</div>`;
}
function priceLines(l){
  const pre = l.type === 'request' ? 'до ' : '';
  // чужие объявления «сдаю/продаю» показываем с наценкой, а автору — его собственную цену
  const buyer = l.type === 'offer' && !(S.user && l.authorId === S.user.uid);
  const p = n => fmt(buyer ? withFee(n) : n);
  if (kindOf(l) === 'sale') return l.price ? `${p(l.price)} ₽` : '<small>договоримся</small>';
  const a = [];
  if (l.priceHour) a.push(`${pre}${p(l.priceHour)} ₽<small>/час</small>`);
  if (l.priceDay) a.push(`${pre}${p(l.priceDay)} ₽<small>/день</small>`);
  if (!a.length) return l.type === 'request' ? '<small>договоримся</small>' : '🎁 <small>бесплатно</small>';
  return a.join('<br>');
}
function cardHTML(l){
  const c = catOf(l.category);
  const mine = l.authorId === S.user.uid;
  const pend = mine ? S.incoming.filter(r => r.listingId === l.id && r.status === 'pending').length : 0;
  return `<div class="card" data-a="open" data-id="${esc(l.id)}">
    <div class="tile" style="--h:${c.h}">${c.icon}</div>
    <div class="cbody">
      <div class="ct">${esc(l.title)}</div>
      ${l.description ? `<div class="cd">${esc(l.description)}</div>` : ''}
      <div class="cm">
        <span class="tag ${l.type}">${l.type==='offer'?'Сдаётся':'Ищут'}</span>
        ${l.active===false ? '<span class="tag off">Скрыто</span>' : ''}
        <span>${mine ? 'Вы' : esc(first(l.authorName))} · ${ago(l.createdAt)}</span>
        ${pend ? `<span class="tag pend">🔔 ${pend}</span>` : ''}
      </div>
    </div>
    <div class="cp">${priceLines(l)}</div>
  </div>`;
}
function openBtn(url, label){
  return url ? `<button class="btn primary sm" style="margin-top:10px;width:100%" data-a="link" data-v="${esc(url)}">${label}</button>` : '';
}

/* ===================== экраны ===================== */
function splash(){ return `<div class="splash"><div class="logo">🏘️</div></div>`; }

function viewAuth(){
  const reg = S.authTab === 'register';
  return `<div class="page center">
    <div class="hero"><div class="logo">🏘️</div><h1>${esc(APP_NAME)}</h1>
      <p class="sub" style="margin:0">Берите и сдавайте вещи у соседей по дому — без лишних покупок</p></div>
    ${seg([{id:'login',label:'Вход'},{id:'register',label:'Регистрация'}], S.authTab, 'authTab')}
    <form data-form="auth" autocomplete="on">
      ${reg ? `<div class="field"><label>Имя</label><input name="fullname" placeholder="Как к вам обращаться" value="${esc(S.authName || tgFull())}" autocomplete="name" maxlength="40" required></div>` : ''}
      <div class="field"><label>Почта</label><input name="email" type="email" inputmode="email" placeholder="you@mail.ru" value="${esc(S.authEmail)}" autocomplete="email" required></div>
      <div class="field"><label>Пароль</label><input name="password" type="password" placeholder="Минимум 6 символов" autocomplete="${reg?'new-password':'current-password'}" minlength="6" required></div>
      <button class="btn primary" type="submit">${reg ? 'Создать аккаунт' : 'Войти'}</button>
    </form>
    ${!reg ? '<button class="link" data-a="forgot">Забыли пароль?</button>' : ''}
    ${Store.mode === 'demo' ? '<div class="demo">🧪 Демо-режим: данные хранятся только в этом браузере. Чтобы соседи видели друг друга, подключите Firebase (см. README.md).</div>' : ''}
  </div>`;
}

function viewAddress(){
  const p = S.profile, a = p.address || {};
  const edit = S.addrEdit;
  return `<div class="page">
    <div class="hero" style="margin-top:8px"><div class="logo">🏠</div>
      <h1>${edit ? 'Мои данные' : 'Где вы живёте?'}</h1>
      <p class="sub" style="margin:0">Вы будете видеть объявления только из своего дома. Квартиру никому не показываем.</p></div>
    <form data-form="address" autocomplete="on">
      <div class="field"><label>Ваше имя</label><input name="fullname" value="${esc(p.name)}" maxlength="40" required></div>
      <div class="field"><label>Город</label><input name="city" value="${esc(a.city)}" placeholder="Москва" autocomplete="address-level2" required></div>
      <div class="field"><label>Улица</label><input name="street" value="${esc(a.street)}" placeholder="Ленина" autocomplete="address-line1" required></div>
      <div class="grid2">
        <div class="field"><label>Дом</label><input name="house" value="${esc(a.house)}" placeholder="12к2" required></div>
        <div class="field"><label>Квартира</label><input name="apt" value="${esc(a.apt)}" placeholder="необяз."></div>
      </div>
      <div class="hint" style="margin:-6px 2px 14px">Пишите так же, как соседи: «Ленина», «12» или «12к2». Тогда вы окажетесь в одном доме.</div>
      <div class="field"><label>Как с вами связаться</label><input name="contact" value="${esc(p.contact)}" placeholder="@username в Telegram или телефон" required>
        <div class="hint">Контакт увидит только сосед, с которым вы договорились.</div></div>
      <button class="btn primary" type="submit">${edit ? 'Сохранить' : 'Продолжить'}</button>
      ${edit ? '<button type="button" class="link" data-a="cancelAddr">Отмена</button>' : ''}
    </form>
  </div>`;
}

function filtered(){
  const q = S.q.trim().toLowerCase();
  return S.listings
    .filter(l => kindOf(l) === market() && (market() === 'sale' || l.type === S.feedType) && l.active !== false
      && (S.cat === 'all' || l.category === S.cat)
      && (!q || (l.title + ' ' + (l.description || '')).toLowerCase().includes(q)))
    .sort((a,b) => b.createdAt - a.createdAt);
}
function listHTML(){
  if (!S.loaded) return '<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
  const list = filtered();
  if (list.length) return list.map(cardHTML).join('');
  const sale = market() === 'sale', offer = sale || S.feedType === 'offer';
  return `<div class="empty"><div class="big">${sale ? '🏷️' : offer ? '📭' : '🙌'}</div>
    <b>${sale ? 'Пока ничего не продают' : offer ? 'Пока никто ничего не сдаёт' : 'Пока никто ничего не ищет'}</b>
    ${S.q || S.cat !== 'all' ? 'Попробуйте изменить поиск или категорию' : 'Станьте первым — это займёт минуту'}
    <button class="btn primary sm" data-a="goCreate" data-v="${sale ? 'sale' : S.feedType}">${sale ? 'Продать вещь' : offer ? 'Сдать вещь' : 'Попросить вещь'}</button></div>`;
}
function viewFeed(){
  const cats = [{id:'all', icon:'✨', name:'Все'}, ...CATS];
  return `<div class="page">
    <div class="top">
      <div style="min-width:0"><div class="hello">Привет, ${esc(first(S.profile.name))} 👋</div>
        <div class="addr">📍 ${esc(S.profile.addressLabel)}</div></div>
      <div class="avatar" data-a="nav" data-v="profile">${esc((S.profile.name||'?').trim().charAt(0).toUpperCase())}</div>
    </div>
    <h1 style="margin:2px 0 12px">${market() === 'sale' ? 'Продажа' : 'Аренда'}</h1>
    ${market() === 'sale' ? '' : seg([{id:'offer',label:'Сдают'},{id:'request',label:'Ищут'}], S.feedType, 'feedType')}
    <div class="search"><span>🔍</span><input id="q" placeholder="Поиск: дрель, велосипед…" value="${esc(S.q)}" autocomplete="off"></div>
    <div class="chips">${cats.map(c => `<button class="chip ${S.cat===c.id?'on':''}" data-a="cat" data-v="${c.id}">${c.icon} ${c.name}</button>`).join('')}</div>
    <div id="list">${listHTML()}</div>
  </div>`;
}

function viewCreate(){
  const sale = S.createKind === 'sale';
  const t = sale ? 'offer' : S.createType, d = S.draft || {}, v = k => esc(d[k] || '');
  const offer = t === 'offer';
  return `<div class="page">
    <h1>Новое объявление</h1>
    <p class="sub">${sale ? 'Что вы хотите продать соседям?' : offer ? 'Что вы готовы сдать соседям?' : 'Что вам нужно взять на время?'}</p>
    ${seg([{id:'rent',label:'Аренда'},{id:'sale',label:'Продажа'}], S.createKind, 'createKind')}
    ${sale ? '' : seg([{id:'offer',label:'Сдаю'},{id:'request',label:'Ищу'}], t, 'createType')}
    <form data-form="create" autocomplete="off">
      <div class="field"><label>${offer ? 'Название вещи' : 'Что нужно'}</label>
        <input name="title" maxlength="60" value="${v('title')}" placeholder="${sale ? 'Например: Велосипед Stels' : offer ? 'Например: Дрель Bosch' : 'Например: Нужна стремянка'}" required></div>
      <div class="field"><label>Категория</label>
        <div class="chips wrap">${CATS.map(c => `<button type="button" class="chip ${S.createCat===c.id?'on':''}" data-a="pickCat" data-v="${c.id}">${c.icon} ${c.name}</button>`).join('')}</div></div>
      <div class="field"><label>Описание</label>
        <textarea name="description" rows="4" maxlength="500" placeholder="${sale ? 'Состояние, возраст вещи, комплектация' : offer ? 'Состояние, комплектация, условия' : 'На какой срок и когда нужно'}">${v('description')}</textarea></div>
      ${sale ? `<div class="field"><label>Цена, ₽</label><input name="price" type="number" inputmode="numeric" min="1" value="${v('price')}" placeholder="Сколько хотите получить" required></div>` : `<div class="grid2">
        <div class="field"><label>${offer ? 'Цена за час, ₽' : 'Бюджет за час, ₽'}</label><input name="priceHour" type="number" inputmode="numeric" min="0" value="${v('priceHour')}" placeholder="—"></div>
        <div class="field"><label>${offer ? 'Цена за день, ₽' : 'Бюджет за день, ₽'}</label><input name="priceDay" type="number" inputmode="numeric" min="0" value="${v('priceDay')}" placeholder="—"></div>
      </div>
      ${offer ? `<div class="field"><label>Залог, ₽ (необязательно)</label><input name="deposit" type="number" inputmode="numeric" min="0" value="${v('deposit')}" placeholder="—">
        <div class="hint">Залог передаётся соседу из рук в руки, через приложение он не проходит. Оставьте цены пустыми, если отдаёте бесплатно.</div></div>` : ''}`}
      <button class="btn primary" type="submit">Опубликовать</button>
    </form>
  </div>`;
}

function respBox(r){
  const labels = {pending:'Ожидает ответа', accepted:'Принято', declined:'Отклонено', awaiting_payment:'Нужна оплата', paid:'Оплачено ✅', completed:'Сделка завершена'};
  const cont = r.ownerContact, url = contactUrl(cont);
  const total = r.deal ? withFee(r.deal.base) : 0;
  let h = `<div class="box ${r.status}"><b>${labels[r.status]}</b>`;
  if (r.status === 'pending') h += 'Сосед скоро ответит на ваш отклик.';
  if (r.status === 'accepted') h += `Контакт: ${esc(cont || '—')}`;
  if (r.status === 'declined') h += 'Сосед отказался. Попробуйте другое объявление.';
  if (r.status === 'awaiting_payment') h += `К оплате: ${fmt(total)} ₽${dealText(r.deal) ? ' · ' + dealText(r.deal) : ''}<br>Контакт соседа откроется после оплаты.`;
  if (r.status === 'paid') h += `Контакт: ${esc(cont || '—')}<br>Заберите вещь и нажмите «Получил(а)».`;
  if (r.status === 'completed') h += 'Спасибо! Сделка закрыта.';
  h += '</div>';
  if (r.status === 'awaiting_payment') h += `<button class="btn primary" data-a="pay" data-id="${esc(r.id)}">Оплатить ${fmt(total)} ₽</button>`;
  if (r.status === 'accepted' || r.status === 'paid') h += openBtn(url, 'Написать соседу');
  if (r.status === 'paid') h += `<button class="btn ok sm" style="width:100%;margin-top:10px" data-a="received" data-id="${esc(r.id)}">Получил(а) вещь</button>`;
  if (r.status === 'pending') h += `<button class="btn ghost sm" style="width:100%;margin-top:10px" data-a="withdraw" data-id="${esc(r.id)}">Отозвать отклик</button>`;
  return h;
}

function incomingCard(r){
  const verb = r.listingKind === 'sale' ? 'хочет купить' : r.listingType === 'offer' ? 'хочет арендовать' : 'может дать';
  const L = {pending:'Новый', accepted:'Принято', declined:'Отклонено', awaiting_payment:'Ждёт оплаты', paid:'Оплачено', completed:'Завершено'};
  const d = r.deal, cb = contactUrl(r.fromContact), mutedB = t => `<div class="muted" style="font-size:13px">${t}</div>`;
  let h = `<div class="rc"><div class="rh"><b>${esc(r.fromName)}</b> ${verb} <b>«${esc(r.listingTitle)}»</b>
    <div class="muted" style="font-size:12.5px">${ago(r.createdAt)} · <span class="st ${r.status}">${L[r.status]}</span></div></div>`;
  if (r.message) h += `<div class="msg">${esc(r.message)}</div>`;
  if (r.status === 'pending') {
    h += `<div class="row2"><button class="btn ok sm" data-a="accept" data-id="${esc(r.id)}">${r.priced ? 'Принять и запросить оплату' : 'Принять'}</button><button class="btn bad sm" data-a="decline" data-id="${esc(r.id)}">Отказать</button></div>`;
  } else if (r.status === 'accepted') {
    h += mutedB(`Контакт: <b style="color:var(--text)">${esc(r.fromContact || '—')}</b>`) + openBtn(cb, 'Написать');
  } else if (r.status === 'awaiting_payment') {
    h += mutedB(`Ждём оплату от соседа. Вы получите: <b style="color:var(--text)">${fmt(d.base)} ₽</b>${dealText(d) ? ' · ' + dealText(d) : ''}`);
  } else if (r.status === 'paid') {
    h += `<div class="box paid"><b>Оплачено — передайте вещь</b>Вам причитается ${fmt(d.base)} ₽. Выплата — после того, как сосед подтвердит получение.<br>Контакт: ${esc(r.fromContact || '—')}</div>` + openBtn(cb, 'Написать соседу');
  } else if (r.status === 'completed') {
    h += mutedB(`Сделка завершена. Вам к выплате: <b style="color:var(--text)">${fmt(d.base)} ₽</b>`);
  }
  return h + '</div>';
}
function outgoingCard(r){
  const what = r.listingKind === 'sale' ? 'Вы хотите купить' : r.listingType === 'offer' ? 'Вы хотите арендовать' : 'Вы предложили';
  return `<div class="rc"><div class="rh">${what} <b>«${esc(r.listingTitle)}»</b>
    <div class="muted" style="font-size:12.5px">Сосед: ${esc(r.ownerName)} · ${ago(r.createdAt)}</div></div>
    ${r.message ? `<div class="msg">${esc(r.message)}</div>` : ''}${respBox(r)}</div>`;
}

function viewMine(){
  const pend = S.incoming.filter(r => r.status === 'pending').length;
  const due = S.outgoing.filter(r => r.status === 'awaiting_payment').length;
  const tabs = [{id:'ads',label:'Объявления'},{id:'in',label:'Входящие' + (pend ? ` (${pend})` : '')},{id:'out',label:'Мои отклики' + (due ? ` (${due})` : '')}];
  let body = '';
  if (S.mineTab === 'ads') {
    const my = S.listings.filter(l => l.authorId === S.user.uid).sort((a,b) => b.createdAt - a.createdAt);
    body = my.length ? my.map(cardHTML).join('') :
      `<div class="empty"><div class="big">🗂️</div><b>У вас пока нет объявлений</b>Сдайте то, чем редко пользуетесь, или попросите нужную вещь<button class="btn primary sm" data-a="goCreate" data-v="offer">Создать объявление</button></div>`;
  } else if (S.mineTab === 'in') {
    const l = [...S.incoming].sort((a,b) => b.createdAt - a.createdAt);
    body = l.length ? l.map(incomingCard).join('') :
      `<div class="empty"><div class="big">📬</div><b>Откликов пока нет</b>Когда сосед откликнется на ваше объявление, оно появится здесь</div>`;
  } else {
    const l = [...S.outgoing].sort((a,b) => b.createdAt - a.createdAt);
    body = l.length ? l.map(outgoingCard).join('') :
      `<div class="empty"><div class="big">🤝</div><b>Вы ещё ни на что не откликались</b>Загляните в ленту — вдруг у соседей есть то, что вам нужно<button class="btn primary sm" data-a="nav" data-v="feed">Открыть ленту</button></div>`;
  }
  return `<div class="page"><h1>Моё</h1><p class="sub">Ваши объявления и отклики</p>${seg(tabs, S.mineTab, 'mineTab')}${body}</div>`;
}

function viewProfile(){
  const p = S.profile, a = p.address || {};
  return `<div class="page"><h1>Профиль</h1><p class="sub">&nbsp;</p>
    <div class="pcard"><div class="avatar big">${esc((p.name||'?').trim().charAt(0).toUpperCase())}</div>
      <div style="min-width:0"><b style="font-size:18px">${esc(p.name)}</b><div class="muted" style="overflow-wrap:anywhere">${esc(S.user.email)}</div></div></div>
    <div class="rows">
      <div><small>Мой дом</small><b>${esc(p.addressLabel)}</b></div>
      <div><small>Квартира</small><b>${esc(a.apt || '—')}</b></div>
      <div><small>Контакт для соседей</small><b>${esc(p.contact || '—')}</b></div>
    </div>
    <button class="btn ghost" data-a="editProfile">Изменить адрес и данные</button>
    <button class="btn bad" data-a="logout">Выйти из аккаунта</button>
    ${Store.mode === 'demo' ? '<div class="demo">🧪 Демо-режим: данные хранятся только в этом браузере. Подключите Firebase (см. README.md), чтобы приложением пользовались реальные соседи.</div>' : ''}
  </div>`;
}

function navHTML(){
  const pend = S.incoming.filter(r => r.status === 'pending').length + S.outgoing.filter(r => r.status === 'awaiting_payment').length;
  const it = (v, ic, label, extra='') => `<button class="ni ${S.view===v?'on':''}" data-a="nav" data-v="${v}">${ic}<span>${label}</span>${extra}</button>`;
  return `<div class="nav"><div class="nav-in">
    ${it('feed', IC.home, 'Аренда')}
    ${it('sale', IC.tag, 'Продажа')}
    <button class="ni add" data-a="nav" data-v="create"><span class="pl">${IC.plus}</span><span>Создать</span></button>
    ${it('mine', IC.box, 'Моё', pend ? `<i class="badge">${pend}</i>` : '')}
    ${it('profile', IC.user, 'Профиль')}
  </div></div>`;
}
