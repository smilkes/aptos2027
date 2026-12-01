'use strict';
window.__aptosScriptLoaded = true;
const $ = (id) => document.getElementById(id);
const storageKey = 'aptos2027-v2-seen';
const readChecked = () => { try { return new Set(JSON.parse(localStorage.getItem(storageKey) || '[]')); } catch { return new Set(); } };
let checked = readChecked();
let dataset = null;
const money = n => typeof n === 'number' ? '$' + new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(n) : 'Por confirmar';
const htmlSafe = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const base64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
function persistChecked(){ try { localStorage.setItem(storageKey, JSON.stringify([...checked])); } catch {} }
function refreshCount(){ $('count-checked').textContent = checked.size; }
async function unlock(password){
  const response = await fetch('listings.enc.json?edition=20261201-stage1b', { cache:'no-store' });
  if(!response.ok) throw new Error('No se pudo cargar la lista. Revisa tu conexión.');
  const data = await response.json();
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name:'PBKDF2', salt:base64(data.salt), iterations:data.iterations, hash:'SHA-256' }, base, { name:'AES-GCM', length:256 }, false, ['decrypt']);
  const clear = await crypto.subtle.decrypt({ name:'AES-GCM', iv:base64(data.iv), additionalData:new TextEncoder().encode(data.aad) }, key, base64(data.ciphertext));
  return JSON.parse(new TextDecoder().decode(clear));
}
$('unlock-form').addEventListener('submit', async e => {
  e.preventDefault();
  const button = $('unlock-button');
  const error = $('unlock-error');
  error.textContent = '';
  button.disabled = true;
  button.textContent = 'Abriendo…';
  try {
    if(!crypto?.subtle) throw new Error('Abre el sitio en su dirección https://');
    dataset = await unlock($('password').value);
    $('password').value = '';
    $('unlock-view').hidden = true;
    $('app-view').hidden = false;
    init();
  } catch (err) {
    error.textContent = err.message.startsWith('No se pudo') ? err.message : 'No se pudo abrir. Revisa la clave e inténtalo de nuevo.';
  } finally {
    button.disabled = false;
    button.textContent = 'Entrar ↗';
  }
});
const isEasy = listing => /1\.er piso|1\.er|2\.º piso|2\.º|primer piso|segundo piso|ascensor/i.test(listing.features) && !/sin ascensor/i.test(listing.features) && !/3\.er piso|4\.º piso/i.test(listing.features);
function card(x, featured = false){
  const el = document.createElement('article');
  el.className = 'apartment-card' + (featured ? ' featured' : '');
  el.id = (featured ? 'featured-' : 'all-') + x.id;
  const phone = x.phone?.replace(/[^0-9+]/g,'');
  const adminLine = x.admin === 0 ? 'Administración incluida' : x.admin != null ? `Administración ${money(x.admin)} · Total ${money(x.total)}` : 'Administración por confirmar';
  const image = x.image ? `<img src="${htmlSafe(x.image)}" alt="Foto del apartamento en ${htmlSafe(x.neighborhood)}" loading="lazy">` : `<span>foto del anuncio</span>`;
  el.innerHTML = `
    <div class="card-image">${image}</div>
    <div class="card-neighborhood">${htmlSafe(x.neighborhood)}</div>
    <div class="card-price">${money(x.rent)}</div>
    <div class="card-meta">${htmlSafe(x.features)}</div>
    <div class="card-agency">${htmlSafe(x.agency)}</div>
    <div class="card-actions">
      <a class="btn btn-orange" href="${htmlSafe(x.url)}" target="_blank" rel="noopener noreferrer">Ver anuncio ↗</a>
      ${phone ? `<a class="call-main" href="tel:${phone}">☎ ${htmlSafe(x.phone)}</a>` : `<div class="contact-unknown">Sin teléfono verificado</div>`}
    </div>
    <p class="card-note">${htmlSafe(adminLine)}</p>
    <label class="checkline"><input type="checkbox" data-checked-id="${htmlSafe(x.id)}" ${checked.has(x.id) ? 'checked' : ''}>Ya lo miré</label>
    <div class="card-small">Ref. ${htmlSafe(x.id)}</div>`;
  return el;
}
function wireChecks(container){
  container.querySelectorAll('[data-checked-id]').forEach(box => box.addEventListener('change', () => {
    const id = box.dataset.checkedId;
    if(box.checked) checked.add(id); else checked.delete(id);
    persistChecked();
    document.querySelectorAll(`[data-checked-id="${id}"]`).forEach(b => { b.checked = checked.has(id); });
    refreshCount();
    if($('unchecked-only').checked) renderNeighborhoods();
  }));
}
function init(){
  $('count-listings').textContent = dataset.listings.length;
  $('count-neighborhoods').textContent = new Set(dataset.listings.map(x => x.neighborhood)).size;
  $('last-update').textContent = 'Anuncios consultados: ' + dataset.edition;
  refreshCount();
  const feature = $('featured');
  const featuredItems = dataset.listings.filter(x => x.priority).sort((a,b) => a.rent - b.rent).slice(0,4);
  featuredItems.forEach(x => feature.append(card(x, true)));
  wireChecks(feature);
  const filter = $('neighborhood-filter');
  [...new Set(dataset.listings.map(x => x.neighborhood))].sort((a,b) => a.localeCompare(b,'es')).forEach(n => { const o = document.createElement('option'); o.value = n; o.textContent = n; filter.append(o); });
  ['search','neighborhood-filter','easy-access','unchecked-only'].forEach(id => $(id).addEventListener(id === 'search' ? 'input' : 'change', renderNeighborhoods));
  $('reset-filters').addEventListener('click', () => { $('search').value=''; filter.value=''; $('easy-access').checked=false; $('unchecked-only').checked=false; renderNeighborhoods(); });
  renderNeighborhoods();
}
function renderNeighborhoods(){
  const search = $('search').value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const selected = $('neighborhood-filter').value;
  const visible = dataset.listings.filter(x => {
    const haystack = (x.neighborhood + ' ' + x.agency + ' ' + x.features).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    return (!search || haystack.includes(search)) && (!selected || selected === x.neighborhood) && (!$('easy-access').checked || isEasy(x)) && (!$('unchecked-only').checked || !checked.has(x.id));
  });
  $('results-summary').textContent = `${visible.length} apartamento${visible.length === 1 ? '' : 's'} para consultar`;
  const target = $('neighborhood-list');
  target.replaceChildren();
  if(!visible.length){ target.innerHTML = '<p class="empty-state">No hay apartamentos con estos filtros. Prueba otra búsqueda.</p>'; return; }
  const order = dataset.neighborhoods.map(n => n.name);
  for(const name of order){
    const items = visible.filter(x => x.neighborhood === name);
    if(!items.length) continue;
    const info = dataset.neighborhoods.find(n => n.name === name);
    const section = document.createElement('section');
    section.className = 'neighborhood';
    section.id = 'barrio-' + name.toLowerCase().replace(/[^a-z]/g,'-');
    section.innerHTML = `<div class="neighborhood-head"><h3>${htmlSafe(name)}</h3><span class="count-chip">${items.length} opción${items.length===1?'':'es'}</span></div><p class="neighborhood-description">${htmlSafe(info.description)}</p>`;
    const tools = document.createElement('div');
    tools.className = 'neighborhood-tools';
    const directions = document.createElement('a');
    directions.textContent = '↗ Ver ruta al centro';
    directions.target = '_blank';
    directions.rel = 'noopener noreferrer';
    directions.href = 'https://www.google.com/maps/dir/?api=1&origin=' + encodeURIComponent(name + ', Bogotá, Colombia') + '&destination=' + encodeURIComponent(info.destination) + '&travelmode=transit';
    tools.append(directions);
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = '✳ Ver mapa del barrio';
    details.append(summary);
    details.addEventListener('toggle', () => {
      if(details.open && !details.querySelector('iframe')){
        const iframe = document.createElement('iframe');
        iframe.src = info.map;
        iframe.loading = 'lazy';
        iframe.title = 'Mapa aproximado de ' + name;
        iframe.referrerPolicy = 'no-referrer-when-downgrade';
        details.append(iframe);
      }
    });
    tools.append(details);
    section.append(tools);
    const grid = document.createElement('div');
    grid.className = 'card-grid';
    items.sort((a,b) => a.rent - b.rent).forEach(x => grid.append(card(x)));
    section.append(grid);
    target.append(section);
    wireChecks(grid);
  }
}
