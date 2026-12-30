'use strict';
/* On every page: small-screen navigation and the order list. Needs paint.js. */

const navBtn = $('nav-toggle'), nav = $('nav');
const setNav = open => { nav.classList.toggle('open', open); navBtn.setAttribute('aria-expanded', open); };
navBtn.addEventListener('click', () => setNav(!nav.classList.contains('open')));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setNav(false); navBtn.focus(); } });
document.addEventListener('pointerdown', e => { if (!e.target.closest('.top')) setNav(false); });

document.body.insertAdjacentHTML('beforeend', `
<button class="cut" id="cart-open" type="button" aria-haspopup="dialog">Your order <span id="cart-count">0</span></button>
<dialog id="cart" aria-labelledby="cart-title">
  <div class="sheet">
    <header><h2 id="cart-title">Your order</h2><button id="cart-close" type="button">Close</button></header>
    <p id="cart-empty">Nothing here yet. <a href="index.html#order">Build a plate</a> and add it.</p>
    <ul id="cart-list"></ul>
    <button class="cut" id="checkout" type="button">Place order</button>
    <p id="cart-note" role="status"></p>
  </div>
</dialog>`);

/* order list, remembered on this device */
const cartBox = $('cart'), list = $('cart-list'), note = $('cart-note');
let cart = []; try { cart = JSON.parse(localStorage.getItem('hyb-order')) || []; } catch { /* storage blocked */ }
if (!Array.isArray(cart)) cart = [];
const cap = t => t[0].toUpperCase() + t.slice(1);
function renderCart() {
  try { localStorage.setItem('hyb-order', JSON.stringify(cart)); } catch { /* storage blocked */ }
  const n = cart.reduce((a, i) => a + i.qty, 0);
  $('cart-count').textContent = n; $('cart-empty').hidden = n > 0; $('checkout').hidden = n === 0; note.textContent = '';
  list.replaceChildren(...cart.map(it => {
    const li = document.createElement('li'), t = document.createElement('div'), b = document.createElement('strong'), m = document.createElement('span'), q = document.createElement('div');
    const name = `${cap(it.filling)} biryani`; b.textContent = name; m.textContent = `${cap(it.size)}, ${it.spice}`; t.append(b, m); q.className = 'qty';
    const btn = (txt, label, d) => { const e = document.createElement('button'); e.type = 'button'; e.textContent = txt; e.setAttribute('aria-label', `${label} ${name}, ${it.size}, ${it.spice}`);
      e.onclick = () => { const at = cart.indexOf(it); it.qty += d; if (it.qty < 1) cart.splice(at, 1); renderCart(); (list.children[at]?.querySelectorAll('button')[d > 0 ? 1 : 0] || $('cart-close')).focus(); }; return e; };
    const num = document.createElement('span'); num.textContent = it.qty; q.append(btn('−', 'One less', -1), num, btn('+', 'One more', 1)); li.append(t, q); return li;
  }));
}
function addToCart(o) {
  const same = cart.find(i => i.filling === o.filling && i.size === o.size && i.spice === o.spice);
  if (same) same.qty++; else cart.push({ ...o, qty: 1 });
  renderCart();
  if (!calm) $('cart-open').animate([{ transform: 'rotate(-7deg) scale(1.18)' }, { transform: 'rotate(1deg)' }], { duration: 380, easing: 'cubic-bezier(.2,1.4,.4,1)' });
}
$('cart-empty').querySelector('a').addEventListener('click', () => cartBox.close());
$('cart-open').addEventListener('click', () => { note.textContent = ''; cartBox.showModal(); });
$('cart-close').addEventListener('click', () => cartBox.close());
cartBox.addEventListener('click', e => { if (e.target === cartBox) cartBox.close(); });
/* TODO: connect real ordering here (WhatsApp, phone or checkout) */
$('checkout').addEventListener('click', () => { note.textContent = 'Online ordering isn’t connected yet. Your list is saved on this device.'; });
renderCart();
