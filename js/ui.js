// ==========================================================
// js/ui.js — отрисовка, переходы между экранами, нижняя шторка
// ==========================================================
'use strict';

/* ===================== рендер ===================== */
function render(){
  const v = S.view;
  const map = {boot:splash, auth:viewAuth, address:viewAddress, feed:viewFeed, sale:viewFeed, create:viewCreate, mine:viewMine, profile:viewProfile};
  $('#app').innerHTML = (map[v] || splash)();
  renderNav();
}
function renderNav(){
  const show = ['feed','sale','mine','create','profile'].includes(S.view);
  $('#nav').innerHTML = show ? navHTML() : '';
}
function go(view){
  S.view = view;
  closeSheet(true);
  render();
  window.scrollTo(0,0);
}
function refresh(){
  if (S.view === 'feed' || S.view === 'sale') { const l = $('#list'); if (l) l.innerHTML = listHTML(); renderNav(); }
  else if (S.view === 'mine') { render(); }
  else renderNav();
  if (S.sheet && S.sheet.mode === 'detail') {
    const l = S.listings.find(x => x.id === S.sheet.id);
    const b = $('#sheet-body');
    if (!l) closeSheet(); else if (b) b.innerHTML = listingSheetHTML(l);
  }
}

/* ===================== bottom sheet ===================== */
function openSheet(html, state){
  const r = $('#sheet-root');
  r.innerHTML = `<div class="overlay" data-a="closeSheet"></div><div class="sheet" role="dialog"><div class="grab"></div><div id="sheet-body">${html}</div></div>`;
  S.sheet = state;
  document.body.classList.add('noscroll');
  requestAnimationFrame(() => requestAnimationFrame(() => r.classList.add('open')));
  tgBack(true);
}
function closeSheet(instant){
  if (!S.sheet && !$('#sheet-root').innerHTML) return;
  const r = $('#sheet-root');
  r.classList.remove('open');
  S.sheet = null;
  document.body.classList.remove('noscroll');
  tgBack(false);
  if (instant === true) r.innerHTML = '';
  else setTimeout(() => { if (!S.sheet) r.innerHTML = ''; }, 300);
}

function listingSheetHTML(l){
  const c = catOf(l.category);
  const mine = l.authorId === S.user.uid;
  const out = S.outgoing.find(r => r.listingId === l.id);
  let act = '';
  if (mine) {
    const pend = S.incoming.filter(r => r.listingId === l.id && r.status === 'pending').length;
    act = (pend ? `<button class="btn primary" data-a="toIncoming">Посмотреть отклики (${pend})</button>` : '') +
      `<div class="row2"><button class="btn ghost" data-a="toggleActive" data-id="${esc(l.id)}">${l.active === false ? 'Опубликовать' : 'Скрыть'}</button>
       <button class="btn bad" data-a="delListing" data-id="${esc(l.id)}">Удалить</button></div>`;
  } else if (out) {
    act = respBox(out);
  } else {
    act = `<button class="btn primary" data-a="respondForm" data-id="${esc(l.id)}">${kindOf(l) === 'sale' ? 'Хочу купить' : l.type === 'offer' ? 'Хочу арендовать' : 'Могу дать'}</button>`;
  }
  return `<div class="shead"><div class="tile" style="--h:${c.h}">${c.icon}</div>
      <div style="min-width:0">${tagHTML(l)}${l.active===false ? ' <span class="tag off">Скрыто</span>' : ''}<h2>${esc(l.title)}</h2></div></div>
    ${l.description ? `<p class="desc">${esc(l.description)}</p>` : ''}
    <div class="info">
      <div><span>${l.type === 'offer' ? 'Цена' : 'Бюджет'}</span><b>${priceLines(l)}</b></div>
      ${l.deposit ? `<div><span>Залог</span><b>${fmt(l.deposit)} ₽</b></div>` : ''}
      <div><span>Категория</span><b>${c.name}</b></div>
      <div><span>Сосед</span><b>${mine ? 'Вы' : esc(l.authorName)}</b></div>
      <div><span>Опубликовано</span><b>${ago(l.createdAt)}</b></div>
    </div>${act}`;
}
function dealFormHTML(r, l){
  const sale = kindOf(l) === 'sale', c = catOf(l.category);
  const opts = [l.priceHour && ['hour','час',l.priceHour], l.priceDay && ['day','день',l.priceDay]].filter(Boolean);
  return `<div class="shead"><div class="tile" style="--h:${c.h}">${c.icon}</div><div style="min-width:0"><h2>${sale ? 'Продажа' : 'Аренда'}: ${esc(l.title)}</h2></div></div>
    <form data-form="deal" data-id="${esc(r.id)}">
      ${sale ? `<div class="box accepted"><b>Вы получите ${fmt(l.price)} ₽</b>Сосед увидит кнопку оплаты. Контакты откроются после оплаты.</div>` :
      `<div class="field"><label>Срок аренды</label><div class="grid2">
        <select name="unit">${opts.map(o => `<option value="${o[0]}">за ${o[1]} · ${fmt(o[2])} ₽</option>`).join('')}</select>
        <input name="qty" type="number" inputmode="numeric" min="1" max="90" value="1" required></div>
        <div class="hint">Сколько часов или дней сосед берёт вещь. Вы получите цену из объявления × срок.</div></div>`}
      <button class="btn primary" type="submit">Принять и запросить оплату</button>
      <button class="btn ghost" type="button" data-a="closeSheet">Отмена</button>
    </form>`;
}
function showListing(id){
  const l = S.listings.find(x => x.id === id);
  if (!l) return;
  hap();
  openSheet(listingSheetHTML(l), {mode:'detail', id});
}
function respondFormHTML(l){
  const offer = l.type === 'offer';
  return `<div class="shead"><div class="tile" style="--h:${catOf(l.category).h}">${catOf(l.category).icon}</div><div style="min-width:0"><h2>${kindOf(l) === 'sale' ? 'Купить' : offer ? 'Арендовать' : 'Предложить'}: ${esc(l.title)}</h2></div></div>
    <form data-form="respond" data-id="${esc(l.id)}">
      <div class="field"><label>Сообщение соседу</label>
        <textarea name="message" rows="4" maxlength="400" placeholder="${offer ? 'Когда и на какой срок нужно, когда удобно забрать' : 'Что можете дать, на какой срок, на каких условиях'}"></textarea></div>
      <div class="field"><label>Ваш контакт</label><input name="contact" value="${esc(S.profile.contact)}" required>
        <div class="hint">${isPriced(l) ? 'Сосед увидит его после оплаты.' : 'Сосед увидит его после того, как примет отклик.'}</div></div>
      <button class="btn primary" type="submit">Отправить отклик</button>
      <button class="btn ghost" type="button" data-a="backDetail" data-id="${esc(l.id)}">Назад</button>
    </form>`;
}
