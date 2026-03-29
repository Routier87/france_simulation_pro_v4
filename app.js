
const FARMS = [{"id": 1, "slug": "ferme1", "name": "La centrale agricole"}, {"id": 2, "slug": "ferme2", "name": "Thomas et Arthur"}, {"id": 3, "slug": "ferme3", "name": "Rollplay"}, {"id": 4, "slug": "ferme4", "name": "Routier"}, {"id": 5, "slug": "ferme5", "name": "Julien"}, {"id": 6, "slug": "ferme6", "name": "Oxi"}, {"id": 7, "slug": "ferme7", "name": "Champion"}, {"id": 8, "slug": "ferme8", "name": "Événement"}, {"id": 9, "slug": "ferme9", "name": "Vignoble d'hyrion"}, {"id": 10, "slug": "ferme10", "name": "La Mumu"}, {"id": 11, "slug": "ferme11", "name": "Supercat"}];
const AUTO_DELETE_MS = 60 * 60 * 1000;

function getStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) { return fallback; }
}
function setStorage(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
function cryptoRandom() { return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36); }

function seedData() {
  if (!localStorage.getItem('fs_requests')) {
    setStorage('fs_requests', [{
      id: cryptoRandom(),
      farm: 'Routier',
      title: 'Bois demandé',
      product: 'Bois',
      quantity: 200000,
      unit: 'L',
      details: 'La ferme de Routier a besoin de 200 000 L de bois = 200 t de bois.',
      createdAt: new Date().toLocaleString('fr-FR'),
      status: 'EN_ATTENTE',
      acceptedBy: '',
      acceptedAt: ''
    }]);
  }
  if (!localStorage.getItem('fs_quotes')) setStorage('fs_quotes', []);
  if (!localStorage.getItem('fs_invoices')) setStorage('fs_invoices', []);
  if (!localStorage.getItem('fs_notifications')) setStorage('fs_notifications', []);
}

function farmOptions(selected='') {
  return FARMS.map(f => `<option value="${f.name}" ${f.name === selected ? 'selected' : ''}>${f.name}</option>`).join('');
}
function countData() {
  cleanupPaidInvoices();
  return {
    farms:FARMS.length,
    requests:getStorage('fs_requests', []).length,
    quotes:getStorage('fs_quotes', []).length,
    invoices:getStorage('fs_invoices', []).length
  };
}
function formatNumber(v) { return Number(v || 0).toLocaleString('fr-FR'); }
function unitToLitres(value, unit) {
  const n = Number(value || 0);
  if (unit === 'M3') return n * 1000;
  if (unit === 'T') return n * 1000;
  if (unit === 'BOTTE') return n * 100;
  return n;
}
function litresToUnit(value, unit) {
  if (unit === 'M3') return value / 1000;
  if (unit === 'T') return value / 1000;
  if (unit === 'BOTTE') return value / 100;
  return value;
}
function convertUnits(value, fromUnit, toUnit) {
  return litresToUnit(unitToLitres(value, fromUnit), toUnit);
}
function unitsOptions(selected='L') {
  const units = [['L','Litres'],['M3','m³'],['T','Tonnes'],['BOTTE','Botte']];
  return units.map(([v, label]) => `<option value="${v}" ${v===selected?'selected':''}>${label}</option>`).join('');
}

function statusBadge(label, kind='default') {
  const colorMap = {
    accepted: '#dff7e8',
    refused: '#fee2e2',
    pending: '#eef4fb',
    paid: '#dff7e8',
    unpaid: '#fff8e7'
  };
  const textMap = {
    accepted: '#166534',
    refused: '#b91c1c',
    pending: '#173256',
    paid: '#166534',
    unpaid: '#7a5b00'
  };
  const bg = colorMap[kind] || '#eef4fb';
  const fg = textMap[kind] || '#173256';
  return `<span class="badge" style="background:${bg};color:${fg}">${label}</span>`;
}

function renderHeaderStats() {
  const target = document.getElementById('headerStats');
  if (!target) return;
  const c = countData();
  target.innerHTML = `
    <div class="stat"><div class="stat-label">Fermes</div><div class="stat-value">${c.farms}</div></div>
    <div class="stat"><div class="stat-label">Demandes</div><div class="stat-value">${c.requests}</div></div>
    <div class="stat"><div class="stat-label">Devis</div><div class="stat-value">${c.quotes}</div></div>
    <div class="stat"><div class="stat-label">Factures</div><div class="stat-value">${c.invoices}</div></div>
  `;
}

function clearAllData() {
  if (!confirm('Supprimer tous les devis, factures, demandes et notifications ?')) return;
  localStorage.removeItem('fs_requests');
  localStorage.removeItem('fs_quotes');
  localStorage.removeItem('fs_invoices');
  localStorage.removeItem('fs_notifications');
  seedData();
  location.reload();
}

function renderFarmLinks(targetId) {
  const target = document.getElementById(targetId); if (!target) return;
  target.innerHTML = FARMS.map(f => `<a class="farm-box" href="${f.slug}.html"><strong>Ferme ${f.id}</strong><div style="margin-top:8px">${f.name}</div></a>`).join('');
}

function currentFarmName() {
  const el = document.getElementById('farmName');
  return el ? el.dataset.farm : '';
}

function addNotification(targetFarm, message) {
  const notifications = getStorage('fs_notifications', []);
  notifications.push({
    id: cryptoRandom(),
    farm: targetFarm,
    message,
    createdAt: new Date().toLocaleString('fr-FR')
  });
  setStorage('fs_notifications', notifications);
}

function renderNotifications() {
  const farm = currentFarmName();
  const wrap = document.getElementById('notificationsList');
  if (!wrap || !farm) return;
  const notifications = getStorage('fs_notifications', []).filter(n => n.farm === farm).reverse();
  wrap.innerHTML = notifications.length ? notifications.map(n => `
    <div class="item">
      <strong>Notification</strong>
      <div class="muted" style="margin-top:8px">${n.message}</div>
      <div class="muted" style="margin-top:10px">Le : ${n.createdAt}</div>
    </div>
  `).join('') : '<div class="item"><strong>Aucune notification</strong><div class="muted">Aucune nouvelle info pour cette ferme.</div></div>';
}

function deleteRequest(id) {
  if (!confirm('Supprimer cette demande ?')) return;
  let requests = getStorage('fs_requests', []);
  requests = requests.filter(r => r.id !== id);
  setStorage('fs_requests', requests);
  rerenderAll();
}

function editRequest(id) {
  let requests = getStorage('fs_requests', []);
  const req = requests.find(r => r.id === id);
  if (!req) return;
  const title = prompt('Modifier le titre de la demande :', req.title);
  if (title === null) return;
  const product = prompt('Modifier le produit :', req.product);
  if (product === null) return;
  const quantity = prompt('Modifier la quantité :', req.quantity);
  if (quantity === null) return;
  const unit = prompt("Modifier l'unité (L, M3, T, BOTTE) :", req.unit);
  if (unit === null) return;
  const details = prompt('Modifier les détails :', req.details || '');
  if (details === null) return;
  req.title = title;
  req.product = product;
  req.quantity = Number(quantity || 0);
  req.unit = unit;
  req.details = details;
  setStorage('fs_requests', requests);
  rerenderAll();
}

function acceptRequest(id) {
  const accepterFarm = currentFarmName();
  if (!accepterFarm) return;
  let requests = getStorage('fs_requests', []);
  const req = requests.find(r => r.id === id);
  if (!req) return;
  if (req.farm === accepterFarm) {
    alert("Tu ne peux pas accepter ta propre demande.");
    return;
  }
  req.status = 'ACCEPTEE';
  req.acceptedBy = accepterFarm;
  req.acceptedAt = new Date().toLocaleString('fr-FR');
  setStorage('fs_requests', requests);
  addNotification(req.farm, `${accepterFarm} a accepté votre demande : ${req.product} • ${formatNumber(req.quantity)} ${req.unit}.`);
  rerenderAll();
  alert(`Demande acceptée. La ferme ${req.farm} a reçu la notification.`);
}

function cleanupPaidInvoices() {
  const invoices = getStorage('fs_invoices', []);
  const now = Date.now();
  const kept = invoices.filter(inv => {
    if (inv.status !== 'PAYE') return true;
    if (!inv.paidAtTs) return true;
    return now - inv.paidAtTs < AUTO_DELETE_MS;
  });
  if (kept.length !== invoices.length) setStorage('fs_invoices', kept);
}

function deleteQuote(id) {
  if (!confirm('Supprimer ce devis ?')) return;
  let quotes = getStorage('fs_quotes', []);
  quotes = quotes.filter(q => q.id !== id);
  setStorage('fs_quotes', quotes);
  rerenderAll();
}

function setQuoteStatus(id, status) {
  let quotes = getStorage('fs_quotes', []);
  const q = quotes.find(x => x.id === id);
  if (!q) return;
  q.status = status;
  q.updatedAt = new Date().toLocaleString('fr-FR');
  setStorage('fs_quotes', quotes);
  rerenderAll();
}

function deleteInvoice(id) {
  if (!confirm('Supprimer cette facture ?')) return;
  let invoices = getStorage('fs_invoices', []);
  invoices = invoices.filter(i => i.id !== id);
  setStorage('fs_invoices', invoices);
  rerenderAll();
}

function setInvoiceStatus(id, status) {
  let invoices = getStorage('fs_invoices', []);
  const inv = invoices.find(x => x.id === id);
  if (!inv) return;
  inv.status = status;
  inv.updatedAt = new Date().toLocaleString('fr-FR');
  if (status === 'PAYE') {
    inv.paidAtTs = Date.now();
    inv.paidAtText = new Date().toLocaleString('fr-FR');
  } else {
    inv.paidAtTs = null;
    inv.paidAtText = '';
  }
  setStorage('fs_invoices', invoices);
  rerenderAll();
}

function getInvoiceRemainingText(inv) {
  if (inv.status !== 'PAYE' || !inv.paidAtTs) return '';
  const remaining = Math.max(0, AUTO_DELETE_MS - (Date.now() - inv.paidAtTs));
  const mins = Math.ceil(remaining / 60000);
  return `Suppression automatique dans environ ${mins} min`;
}

function requestItemHTML(r, withActions=true) {
  const current = currentFarmName();
  const isOwner = current && current === r.farm;
  const canAccept = current && current !== r.farm && r.status !== 'ACCEPTEE';
  const acceptedText = r.status === 'ACCEPTEE'
    ? `<div class="muted" style="margin-top:8px"><strong>Acceptée par :</strong> ${r.acceptedBy || '-'}${r.acceptedAt ? ` • le ${r.acceptedAt}` : ''}</div>`
    : `<div class="muted" style="margin-top:8px"><strong>Statut :</strong> En attente</div>`;
  return `
    <div class="item">
      <strong>${r.title}</strong>
      <div class="meta">
        <span class="badge">Ferme : ${r.farm}</span>
        <span class="badge">Produit : ${r.product}</span>
        <span class="badge">Quantité : ${formatNumber(r.quantity)} ${r.unit}</span>
        ${r.status === 'ACCEPTEE' ? statusBadge('Acceptée', 'accepted') : statusBadge('En attente', 'pending')}
      </div>
      <div class="muted">${r.details || 'Aucun détail'}</div>
      <div class="muted" style="margin-top:10px">Créé le : ${r.createdAt || '-'}</div>
      ${acceptedText}
      ${withActions ? `<div class="small-actions">
        ${canAccept ? `<button class="btn" onclick="acceptRequest('${r.id}')">Accepter la demande</button>` : ''}
        ${isOwner ? `<button class="btn secondary" onclick="editRequest('${r.id}')">Modifier la demande</button>` : ''}
        <button class="btn danger" onclick="deleteRequest('${r.id}')">Supprimer la demande</button>
      </div>` : ''}
    </div>`;
}

function quoteItemHTML(q) {
  const status = q.status || 'EN_ATTENTE';
  const badge = status === 'ACCEPTE'
    ? statusBadge('Accepté', 'accepted')
    : status === 'REFUSE'
      ? statusBadge('Refusé', 'refused')
      : statusBadge('En attente', 'pending');
  return `
    <div class="item">
      <strong>Devis • ${q.product}</strong>
      <div class="meta">
        <span class="badge">De : ${q.fromFarm}</span>
        <span class="badge">Vers : ${q.toFarm}</span>
        <span class="badge">${formatNumber(q.quantity)} ${q.unit}</span>
        <span class="badge">${formatNumber(q.unitPrice)} € / ${q.unit}</span>
        ${badge}
      </div>
      <div>Total : <strong>${formatNumber(Number(q.quantity) * Number(q.unitPrice))} €</strong></div>
      <div class="muted" style="margin-top:8px">${q.notes || 'Aucune note'}</div>
      <div class="muted" style="margin-top:10px">Créé le : ${q.createdAt}</div>
      ${q.updatedAt ? `<div class="muted">Dernière mise à jour : ${q.updatedAt}</div>` : ''}
      <div class="small-actions">
        <button class="btn" onclick="setQuoteStatus('${q.id}','ACCEPTE')">Accepter</button>
        <button class="btn secondary" onclick="setQuoteStatus('${q.id}','REFUSE')">Refuser</button>
        <button class="btn danger" onclick="deleteQuote('${q.id}')">Supprimer</button>
      </div>
    </div>`;
}

function invoiceItemHTML(inv) {
  const status = inv.status || 'NON_PAYE';
  const badge = status === 'PAYE'
    ? statusBadge('Payé', 'paid')
    : statusBadge('Non payé', 'unpaid');
  return `
    <div class="item">
      <strong>Facture • ${inv.product}</strong>
      <div class="meta">
        <span class="badge">De : ${inv.fromFarm}</span>
        <span class="badge">Vers : ${inv.toFarm}</span>
        <span class="badge">${formatNumber(inv.quantity)} ${inv.unit}</span>
        <span class="badge">${formatNumber(inv.unitPrice)} € / ${inv.unit}</span>
        ${badge}
      </div>
      <div>Total : <strong>${formatNumber(Number(inv.quantity) * Number(inv.unitPrice))} €</strong></div>
      <div class="muted" style="margin-top:8px">${inv.notes || 'Aucune note'}</div>
      <div class="muted" style="margin-top:10px">Créé le : ${inv.createdAt}</div>
      ${inv.paidAtText ? `<div class="muted">Payé le : ${inv.paidAtText}</div>` : ''}
      ${status === 'PAYE' ? `<div class="muted">${getInvoiceRemainingText(inv)}</div>` : ''}
      <div class="small-actions">
        <button class="btn" onclick="setInvoiceStatus('${inv.id}','PAYE')">Payé</button>
        <button class="btn secondary" onclick="setInvoiceStatus('${inv.id}','NON_PAYE')">Non payé</button>
        <button class="btn danger" onclick="deleteInvoice('${inv.id}')">Supprimer</button>
      </div>
    </div>`;
}

function renderRequestsPage() {
  const target = document.getElementById('requestsList');
  if (!target) return;
  const requests = getStorage('fs_requests', []);
  target.innerHTML = requests.length ? requests.slice().reverse().map(r => requestItemHTML(r, true)).join('') :
    '<div class="item"><strong>Aucune demande</strong><div class="muted">Il n\'y a pas encore de demande enregistrée.</div></div>';
}

function renderFarmPanels() {
  cleanupPaidInvoices();
  const farm = currentFarmName();
  if (!farm) return;

  const qWrap = document.getElementById('quotesList');
  const iWrap = document.getElementById('invoicesList');
  const rWrap = document.getElementById('farmRequestsList');

  const quotes = getStorage('fs_quotes', []).filter(x => x.fromFarm === farm || x.toFarm === farm).reverse();
  const invoices = getStorage('fs_invoices', []).filter(x => x.fromFarm === farm || x.toFarm === farm).reverse();
  const requests = getStorage('fs_requests', []).reverse();

  if (qWrap) qWrap.innerHTML = quotes.length ? quotes.map(quoteItemHTML).join('') :
    '<div class="item"><strong>Aucun devis</strong><div class="muted">Cette ferme n\'a encore aucun devis.</div></div>';

  if (iWrap) iWrap.innerHTML = invoices.length ? invoices.map(invoiceItemHTML).join('') :
    '<div class="item"><strong>Aucune facture</strong><div class="muted">Cette ferme n\'a encore aucune facture.</div></div>';

  if (rWrap) rWrap.innerHTML = requests.length ? requests.map(x => requestItemHTML(x, true)).join('') :
    '<div class="item"><strong>Aucune demande</strong><div class="muted">Aucune demande visible.</div></div>';

  renderNotifications();
}

function setupFarmPage() {
  const farm = currentFarmName();
  if (!farm) return;

  const qd = document.getElementById('quoteDestination');
  const idest = document.getElementById('invoiceDestination');
  if (qd) qd.innerHTML = farmOptions(FARMS.find(f => f.name !== farm)?.name || farm);
  if (idest) idest.innerHTML = farmOptions(FARMS.find(f => f.name !== farm)?.name || farm);

  document.querySelectorAll('[data-units]').forEach(el => {
    const selected = el.getAttribute('data-selected') || 'L';
    el.innerHTML = unitsOptions(selected);
  });

  const calcBtn = document.getElementById('calcBtn');
  const convertBtn = document.getElementById('convertBtn');
  const quoteBtn = document.getElementById('quoteBtn');
  const invoiceBtn = document.getElementById('invoiceBtn');
  const requestBtn = document.getElementById('requestBtn');

  if (calcBtn) calcBtn.addEventListener('click', () => {
    const product = document.getElementById('calcProduct').value || 'Produit';
    const quantity = Number(document.getElementById('calcQuantity').value || 0);
    const unit = document.getElementById('calcUnit').value;
    const unitPrice = Number(document.getElementById('calcPrice').value || 0);
    const total = quantity * unitPrice;
    document.getElementById('calcResult').innerHTML = `<div><strong>${product}</strong></div><div style="margin-top:8px">Quantité : ${formatNumber(quantity)} ${unit}</div><div>Prix unitaire : ${formatNumber(unitPrice)} € / ${unit}</div><hr class="sep"><div style="font-size:22px;font-weight:800">Total : ${formatNumber(total)} €</div>`;
  });

  if (convertBtn) convertBtn.addEventListener('click', () => {
    const quantity = Number(document.getElementById('convertQuantity').value || 0);
    const fromUnit = document.getElementById('convertFrom').value;
    const toUnit = document.getElementById('convertTo').value;
    const result = convertUnits(quantity, fromUnit, toUnit);
    document.getElementById('convertResult').innerHTML = `<div><strong>Résultat</strong></div><div style="margin-top:8px;font-size:22px;font-weight:800">${formatNumber(result)} ${toUnit}</div><div class="muted" style="margin-top:8px">Base : 1 m³ = 1 000 L • 1 t = 1 000 L • 1 botte = 100 L.</div>`;
  });

  if (quoteBtn) quoteBtn.addEventListener('click', () => {
    const quotes = getStorage('fs_quotes', []);
    quotes.push({
      id: cryptoRandom(),
      fromFarm:farm,
      toFarm:document.getElementById('quoteDestination').value,
      product:document.getElementById('quoteProduct').value || 'Produit',
      quantity:Number(document.getElementById('quoteQuantity').value || 0),
      unit:document.getElementById('quoteUnit').value,
      unitPrice:Number(document.getElementById('quotePrice').value || 0),
      notes:document.getElementById('quoteNotes').value || '',
      status:'EN_ATTENTE',
      createdAt:new Date().toLocaleString('fr-FR')
    });
    setStorage('fs_quotes', quotes);
    rerenderAll();
    alert('Devis envoyé');
  });

  if (invoiceBtn) invoiceBtn.addEventListener('click', () => {
    const invoices = getStorage('fs_invoices', []);
    invoices.push({
      id: cryptoRandom(),
      fromFarm:farm,
      toFarm:document.getElementById('invoiceDestination').value,
      product:document.getElementById('invoiceProduct').value || 'Produit',
      quantity:Number(document.getElementById('invoiceQuantity').value || 0),
      unit:document.getElementById('invoiceUnit').value,
      unitPrice:Number(document.getElementById('invoicePrice').value || 0),
      notes:document.getElementById('invoiceNotes').value || '',
      status:'NON_PAYE',
      paidAtTs:null,
      paidAtText:'',
      createdAt:new Date().toLocaleString('fr-FR')
    });
    setStorage('fs_invoices', invoices);
    rerenderAll();
    alert('Facture envoyée');
  });

  if (requestBtn) requestBtn.addEventListener('click', () => {
    const requests = getStorage('fs_requests', []);
    requests.push({
      id: cryptoRandom(),
      farm,
      title:document.getElementById('requestTitle').value || 'Nouvelle demande',
      product:document.getElementById('requestProduct').value || 'Produit',
      quantity:Number(document.getElementById('requestQuantity').value || 0),
      unit:document.getElementById('requestUnit').value,
      details:document.getElementById('requestDetails').value || '',
      createdAt:new Date().toLocaleString('fr-FR'),
      status:'EN_ATTENTE',
      acceptedBy:'',
      acceptedAt:''
    });
    setStorage('fs_requests', requests);
    rerenderAll();
    alert('Demande ajoutée');
  });

  renderFarmPanels();
}

function rerenderAll() {
  cleanupPaidInvoices();
  renderHeaderStats();
  renderRequestsPage();
  renderFarmPanels();
}

window.addEventListener('storage', () => { rerenderAll(); });
window.addEventListener('DOMContentLoaded', () => {
  seedData();
  cleanupPaidInvoices();
  renderHeaderStats();
  renderFarmLinks('farmLinks');
  renderRequestsPage();
  setupFarmPage();
  setInterval(() => {
    cleanupPaidInvoices();
    renderHeaderStats();
    renderFarmPanels();
  }, 60000);
});
