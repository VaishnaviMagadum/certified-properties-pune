/**
 * Certified Properties — Admin Dashboard Controller
 * Manages Properties, Users, Inquiries, Settings with localStorage
 */

(function () {
  /* ── Keys ── */
  const SESSION_KEY    = 'cp_active_session_v1';
  const USERS_KEY      = 'cp_registered_users_v1';
  const CUSTOM_KEY     = 'cp_custom_properties_v1';
  const INQUIRIES_KEY  = 'cp_inquiries_v1';
  const ADMIN_KEY      = 'cp_admin_credentials_v1';

  /* ── Default Admin ── */
  const DEFAULT_ADMIN = {
    email: 'admin@certifiedproperties.in',
    password: 'Admin@2026',
    name: 'Admin',
    role: 'Administrator'
  };

  /* ── Helpers ── */
  function loadJson(key, fallback) {
    try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : fallback; }
    catch { return fallback; }
  }
  function saveJson(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

  function getAdminCreds() {
    return loadJson(ADMIN_KEY, DEFAULT_ADMIN);
  }

  /* ── Auth Guard (admin-only) ── */
  function guardAdmin() {
    const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    if (!raw) { window.location.replace('index.html'); return null; }
    try {
      const session = JSON.parse(raw);
      if (session.role !== 'Administrator') {
        alert('Access restricted. Admin account required.');
        window.location.replace('home.html');
        return null;
      }
      return session;
    } catch { window.location.replace('index.html'); return null; }
  }

  const session = guardAdmin();
  if (!session) return;

  /* ── Toast ── */
  function toast(msg, type = 'success') {
    const el = document.getElementById('adminToast');
    el.textContent = msg;
    el.className = `admin-toast show ${type}`;
    clearTimeout(window.__adminToast);
    window.__adminToast = setTimeout(() => el.classList.remove('show'), 3400);
  }

  /* ── Confirm Dialog ── */
  function confirm(msg) {
    return new Promise(resolve => {
      document.getElementById('confirmMsg').textContent = msg;
      document.getElementById('confirmDialog').classList.add('open');
      const yes = document.getElementById('confirmYesBtn');
      const no  = document.getElementById('confirmNoBtn');
      function cleanup(val) {
        document.getElementById('confirmDialog').classList.remove('open');
        yes.removeEventListener('click', onYes);
        no.removeEventListener('click', onNo);
        resolve(val);
      }
      function onYes() { cleanup(true); }
      function onNo()  { cleanup(false); }
      yes.addEventListener('click', onYes);
      no.addEventListener('click', onNo);
    });
  }

  /* ── Data Accessors ── */
  function getAllProperties() {
    const custom = loadJson(CUSTOM_KEY, []);
    return [...custom, ...window.CP_DATA.properties];
  }

  function getCustomProperties() { return loadJson(CUSTOM_KEY, []); }

  function getUsers() {
    const stored = loadJson(USERS_KEY, []);
    const demo   = window.CP_AUTH.DEFAULT_DEMO_USER;
    if (!stored.some(u => u.email === demo.email)) stored.unshift(demo);
    return stored;
  }

  function getInquiries() { return loadJson(INQUIRIES_KEY, []); }

  function formatPrice(num, purpose) {
    if (purpose === 'Rent') return `₹${Number(num).toLocaleString('en-IN')}/mo`;
    if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
    return `₹${Math.round(num / 100000)} Lakh`;
  }

  /* ══════════════════════════════════════════
     SECTION NAV
  ══════════════════════════════════════════ */
  const sections   = document.querySelectorAll('.admin-section');
  const navLinks   = document.querySelectorAll('.admin-nav-link[data-section]');
  const pageTitle  = document.getElementById('adminPageTitle');
  const titles     = {
    overview: 'Overview', properties: 'Properties', projects: 'Projects',
    users: 'Users', inquiries: 'Inquiries', 'add-property': 'Add Property', settings: 'Settings'
  };

  function activateSection(name) {
    sections.forEach(s => s.classList.toggle('active', s.id === `section-${name}`));
    navLinks.forEach(l => l.classList.toggle('active', l.dataset.section === name));
    pageTitle.textContent = titles[name] || name;
    if (name === 'properties') renderProperties();
    if (name === 'projects')   renderProjects();
    if (name === 'users')      renderUsers();
    if (name === 'inquiries')  renderInquiries();
    if (name === 'overview')   renderOverview();
  }

  navLinks.forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      activateSection(link.dataset.section);
      if (window.innerWidth < 900) document.getElementById('adminSidebar').classList.remove('open');
    });
  });

  document.querySelectorAll('[data-nav-to]').forEach(btn => {
    btn.addEventListener('click', () => activateSection(btn.dataset.navTo));
  });

  /* Sidebar mobile toggle */
  document.getElementById('adminMenuToggle').addEventListener('click', () => {
    document.getElementById('adminSidebar').classList.toggle('open');
  });

  /* Logout */
  document.getElementById('adminLogoutBtn').addEventListener('click', () => {
    window.CP_AUTH.clearSession();
    window.location.href = 'index.html';
  });

  /* ══════════════════════════════════════════
     OVERVIEW
  ══════════════════════════════════════════ */
  function renderOverview() {
    const props     = getAllProperties();
    const projects  = window.CP_DATA.projects;
    const users     = getUsers();
    const inquiries = getInquiries();

    document.getElementById('statTotalProps').textContent    = props.length;
    document.getElementById('statTotalProjects').textContent = projects.length;
    document.getElementById('statTotalUsers').textContent    = users.length;
    document.getElementById('statTotalInquiries').textContent = inquiries.length;
    document.getElementById('statForSale').textContent = props.filter(p => p.purpose === 'Sale').length;
    document.getElementById('statForRent').textContent = props.filter(p => p.purpose === 'Rent').length;

    // Recent Inquiries (top 5)
    const inqBody = document.getElementById('recentInquiriesTbody');
    if (inquiries.length === 0) {
      inqBody.innerHTML = '<tr><td colspan="4" class="admin-empty">No inquiries yet.</td></tr>';
    } else {
      inqBody.innerHTML = inquiries.slice(0, 5).map(inq => `
        <tr>
          <td>${esc(inq.name || '—')}</td>
          <td>${esc(inq.subject || '—')}</td>
          <td>${esc(inq.phone || '—')}</td>
          <td><span class="admin-date">${esc(inq.date || '—')}</span></td>
        </tr>`).join('');
    }

    // Recent Properties (top 5)
    const propBody = document.getElementById('recentPropsTbody');
    propBody.innerHTML = props.slice(0, 5).map(p => `
      <tr>
        <td>${esc(p.title)}</td>
        <td>${esc(p.locality)}</td>
        <td>${esc(p.priceDisplay || formatPrice(p.priceNumeric, p.purpose))}</td>
        <td><span class="admin-badge-pill ${p.purpose === 'Sale' ? 'pill-navy' : 'pill-gold'}">${p.purpose}</span></td>
        <td>${esc(p.type)}</td>
      </tr>`).join('');
  }

  /* ══════════════════════════════════════════
     PROPERTIES TABLE
  ══════════════════════════════════════════ */
  let propFilterPurpose = '';
  let propFilterType    = '';

  function renderProperties() {
    let list = getAllProperties();
    if (propFilterPurpose) list = list.filter(p => p.purpose === propFilterPurpose);
    if (propFilterType)    list = list.filter(p => p.type === propFilterType);

    document.getElementById('propCountBadge').textContent = list.length;
    const tbody = document.getElementById('propertiesTbody');

    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="9" class="admin-empty">No properties match the filter.</td></tr>';
      return;
    }

    const customIds = getCustomProperties().map(p => String(p.id));

    tbody.innerHTML = list.map(p => {
      const isCustom = customIds.includes(String(p.id));
      return `
        <tr>
          <td class="admin-id">${esc(String(p.id))}</td>
          <td style="font-weight:600;max-width:200px;">${esc(p.title)}</td>
          <td>${esc(p.locality)}</td>
          <td>${esc(p.priceDisplay || formatPrice(p.priceNumeric, p.purpose))}</td>
          <td><span class="admin-badge-pill ${p.purpose === 'Sale' ? 'pill-navy' : 'pill-gold'}">${p.purpose}</span></td>
          <td>${esc(p.type)}</td>
          <td>${Number(p.areaSqFt).toLocaleString('en-IN')}</td>
          <td><span class="admin-badge-pill ${isCustom ? 'pill-purple' : 'pill-gray'}">${isCustom ? 'User Added' : 'Default'}</span></td>
          <td>
            <div style="display:flex;gap:6px;">
              <button class="admin-action-btn view-btn" data-prop-id="${esc(String(p.id))}" title="View">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
              ${isCustom ? `
              <button class="admin-action-btn edit-btn" data-edit-prop-id="${esc(String(p.id))}" title="Edit">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button class="admin-action-btn delete-btn" data-del-prop-id="${esc(String(p.id))}" title="Delete">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
              </button>` : ''}
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  document.getElementById('propFilterPurpose').addEventListener('change', e => {
    propFilterPurpose = e.target.value; renderProperties();
  });
  document.getElementById('propFilterType').addEventListener('change', e => {
    propFilterType = e.target.value; renderProperties();
  });

  /* Property detail modal */
  function openPropDetail(propId) {
    const prop = getAllProperties().find(p => String(p.id) === String(propId));
    if (!prop) return;
    document.getElementById('adminPropModalBody').innerHTML = `
      <img src="${esc(prop.image || '')}" alt="${esc(prop.title)}"
        style="width:100%;height:220px;object-fit:cover;border-radius:12px;margin-bottom:16px;" />
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <span class="badge badge-${prop.purpose === 'Sale' ? 'navy' : 'gold'}">For ${prop.purpose}</span>
        <span class="badge badge-emerald">${esc(prop.badge || 'Certified')}</span>
      </div>
      <h2 style="font-family:var(--font-display);font-size:1.5rem;margin-bottom:6px;">${esc(prop.title)}</h2>
      <p style="color:var(--text-secondary);margin-bottom:14px;">📍 ${esc(prop.address || prop.locality + ', Pune')}</p>
      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;background:var(--bg-muted);padding:14px;border-radius:12px;margin-bottom:16px;">
        <div><small style="color:var(--text-muted);display:block;">Price</small><strong>${esc(prop.priceDisplay || formatPrice(prop.priceNumeric, prop.purpose))}</strong></div>
        <div><small style="color:var(--text-muted);display:block;">Area</small><strong>${Number(prop.areaSqFt).toLocaleString('en-IN')} Sq.Ft</strong></div>
        <div><small style="color:var(--text-muted);display:block;">Type</small><strong>${esc(prop.type)}</strong></div>
        <div><small style="color:var(--text-muted);display:block;">Furnishing</small><strong>${esc(prop.furnishing)}</strong></div>
        ${prop.bedrooms > 0 ? `<div><small style="color:var(--text-muted);display:block;">Bedrooms</small><strong>${prop.bedrooms} BHK</strong></div>` : ''}
      </div>
      <p style="font-size:0.9rem;line-height:1.6;">${esc(prop.description || '—')}</p>`;
    document.getElementById('adminPropModal').classList.add('open');
  }

  /* Edit custom property */
  function loadEditForm(propId) {
    const list = getCustomProperties();
    const prop = list.find(p => String(p.id) === String(propId));
    if (!prop) return;
    activateSection('add-property');
    document.getElementById('addPropFormTitle').textContent = 'Edit Property';
    document.getElementById('apSubmitBtn').textContent = 'Save Changes';
    document.getElementById('apCancelEditBtn').style.display = 'inline-flex';
    document.getElementById('editPropId').value = String(prop.id);
    document.getElementById('apTitle').value = prop.title || '';
    document.getElementById('apPurpose').value = prop.purpose || '';
    document.getElementById('apType').value = prop.type || '';
    document.getElementById('apLocality').value = prop.locality || '';
    document.getElementById('apPrice').value = prop.priceNumeric || '';
    document.getElementById('apArea').value = prop.areaSqFt || '';
    document.getElementById('apBhk').value = prop.bedrooms || 0;
    document.getElementById('apFurnishing').value = prop.furnishing || 'Unfurnished';
    document.getElementById('apBadge').value = prop.badge || '';
    document.getElementById('apDesc').value = prop.description || '';
  }

  /* Delete custom property */
  async function deleteProp(propId) {
    const ok = await confirm('Delete this property? This cannot be undone.');
    if (!ok) return;
    let list = getCustomProperties().filter(p => String(p.id) !== String(propId));
    saveJson(CUSTOM_KEY, list);
    renderProperties();
    toast('Property deleted successfully.');
  }

  /* Delegated clicks on properties table */
  document.getElementById('propertiesTbody').addEventListener('click', e => {
    const viewBtn = e.target.closest('.view-btn');
    if (viewBtn) { openPropDetail(viewBtn.dataset.propId); return; }
    const editBtn = e.target.closest('.edit-btn');
    if (editBtn) { loadEditForm(editBtn.dataset.editPropId); return; }
    const delBtn = e.target.closest('.delete-btn');
    if (delBtn) { deleteProp(delBtn.dataset.delPropId); }
  });

  /* ══════════════════════════════════════════
     PROJECTS TABLE
  ══════════════════════════════════════════ */
  function renderProjects() {
    const list = window.CP_DATA.projects;
    document.getElementById('projCountBadge').textContent = list.length;
    document.getElementById('projectsTbody').innerHTML = list.map(p => `
      <tr>
        <td class="admin-id">${esc(p.id)}</td>
        <td style="font-weight:600;">${esc(p.name)}</td>
        <td>${esc(p.locality)}</td>
        <td><span class="admin-badge-pill pill-navy">${esc(p.category)}</span></td>
        <td>${esc(p.priceLabel)}</td>
        <td>${esc(p.possession)}</td>
        <td><small>${esc(p.rera)}</small></td>
        <td>${esc(p.landArea)}</td>
      </tr>`).join('');
  }

  /* ══════════════════════════════════════════
     USERS TABLE
  ══════════════════════════════════════════ */
  function renderUsers() {
    const list = getUsers();
    document.getElementById('userCountBadge').textContent = list.length;
    const tbody = document.getElementById('usersTbody');
    tbody.innerHTML = list.map((u, i) => `
      <tr>
        <td style="color:var(--text-muted);">${i + 1}</td>
        <td style="font-weight:600;">${esc(u.name)}</td>
        <td>${esc(u.email)}</td>
        <td>${esc(u.phone || '—')}</td>
        <td><span class="admin-badge-pill ${u.role === 'Administrator' ? 'pill-purple' : 'pill-gray'}">${esc(u.role || 'Member')}</span></td>
        <td>
          ${u.email !== window.CP_AUTH.DEFAULT_DEMO_USER.email && u.role !== 'Administrator'
            ? `<button class="admin-action-btn delete-btn" data-del-user="${esc(u.email)}" title="Remove user">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
               </button>`
            : '<span style="color:var(--text-muted);font-size:0.8rem;">Protected</span>'}
        </td>
      </tr>`).join('');
  }

  document.getElementById('usersTbody').addEventListener('click', async e => {
    const btn = e.target.closest('[data-del-user]');
    if (!btn) return;
    const email = btn.dataset.delUser;
    const ok = await confirm(`Remove user "${email}"? They will need to re-register.`);
    if (!ok) return;
    const list = loadJson(USERS_KEY, []).filter(u => u.email !== email);
    saveJson(USERS_KEY, list);
    renderUsers();
    document.getElementById('statTotalUsers').textContent = list.length;
    toast('User removed.');
  });

  document.getElementById('exportUsersBtn').addEventListener('click', () => {
    exportCSV(
      ['Name', 'Email', 'Phone', 'Role'],
      getUsers().map(u => [u.name, u.email, u.phone || '', u.role || 'Member']),
      'cp_users.csv'
    );
  });

  /* ══════════════════════════════════════════
     INQUIRIES TABLE
  ══════════════════════════════════════════ */
  function renderInquiries() {
    const list = getInquiries();
    document.getElementById('inquiryCountBadge').textContent = list.length;
    const tbody = document.getElementById('inquiriesTbody');
    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="admin-empty">No inquiries received yet.</td></tr>';
      return;
    }
    tbody.innerHTML = list.map((inq, i) => `
      <tr>
        <td style="color:var(--text-muted);">${i + 1}</td>
        <td style="font-weight:600;">${esc(inq.subject || '—')}</td>
        <td>${esc(inq.name || '—')}</td>
        <td>${esc(inq.phone || '—')}</td>
        <td><span class="admin-date">${esc(inq.date || '—')}</span></td>
        <td>
          <button class="admin-action-btn delete-btn" data-del-inq="${i}" title="Delete">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
          </button>
        </td>
      </tr>`).join('');
  }

  document.getElementById('inquiriesTbody').addEventListener('click', async e => {
    const btn = e.target.closest('[data-del-inq]');
    if (!btn) return;
    const idx = Number(btn.dataset.delInq);
    const ok  = await confirm('Delete this inquiry?');
    if (!ok) return;
    const list = getInquiries();
    list.splice(idx, 1);
    saveJson(INQUIRIES_KEY, list);
    renderInquiries();
    toast('Inquiry deleted.');
  });

  document.getElementById('clearInquiriesBtn').addEventListener('click', async () => {
    const ok = await confirm('Clear ALL inquiries? This cannot be undone.');
    if (!ok) return;
    saveJson(INQUIRIES_KEY, []);
    renderInquiries();
    renderOverview();
    toast('All inquiries cleared.');
  });

  document.getElementById('exportInquiriesBtn').addEventListener('click', () => {
    exportCSV(
      ['#', 'Subject', 'Name', 'Phone', 'Date'],
      getInquiries().map((inq, i) => [i + 1, inq.subject || '', inq.name || '', inq.phone || '', inq.date || '']),
      'cp_inquiries.csv'
    );
  });

  /* ══════════════════════════════════════════
     ADD / EDIT PROPERTY FORM
  ══════════════════════════════════════════ */
  const addForm = document.getElementById('adminAddPropForm');

  addForm.addEventListener('submit', e => {
    e.preventDefault();
    const title      = document.getElementById('apTitle').value.trim();
    const purpose    = document.getElementById('apPurpose').value;
    const type       = document.getElementById('apType').value;
    const locality   = document.getElementById('apLocality').value;
    const priceNum   = Number(document.getElementById('apPrice').value) || 0;
    const area       = Number(document.getElementById('apArea').value) || 0;
    const bhk        = Number(document.getElementById('apBhk').value) || 0;
    const furnishing = document.getElementById('apFurnishing').value;
    const badge      = document.getElementById('apBadge').value.trim();
    const desc       = document.getElementById('apDesc').value.trim();
    const editId     = document.getElementById('editPropId').value;

    if (!title || !purpose || !type || !locality || !priceNum || !area) {
      toast('Please fill all required fields.', 'error'); return;
    }

    const imgMap = {
      'Residential Apartment': 'assets/images/property-interior-living.jpg',
      Bungalow: 'assets/images/property-villa-bungalow.jpg',
      'Open Plot': 'assets/images/pune-na-plots.jpg',
      'Commercial Shop': 'assets/images/project-commercial.jpg',
      'Commercial Showroom': 'assets/images/project-commercial.jpg'
    };

    const propData = {
      id: editId || ('adm-' + Date.now()),
      title, purpose, type, locality,
      address: `${locality}, Pune`,
      priceNumeric: priceNum,
      priceDisplay: formatPrice(priceNum, purpose),
      bedrooms: bhk, bathrooms: bhk || 1,
      areaSqFt: area, furnishing,
      badge: badge || 'Admin Listed',
      image: imgMap[type] || 'assets/images/hero-pune-residences.jpg',
      description: desc || `${type} in ${locality}, Pune.`
    };

    let list = getCustomProperties();
    if (editId) {
      list = list.map(p => String(p.id) === editId ? propData : p);
      toast('Property updated successfully!');
    } else {
      list.unshift(propData);
      toast('Property published successfully!');
    }
    saveJson(CUSTOM_KEY, list);
    resetAddForm();
    activateSection('properties');
  });

  function resetAddForm() {
    document.getElementById('addPropFormTitle').textContent = 'Add New Property';
    document.getElementById('apSubmitBtn').textContent = 'Publish Property';
    document.getElementById('apCancelEditBtn').style.display = 'none';
    document.getElementById('editPropId').value = '';
    addForm.reset();
  }

  document.getElementById('apCancelEditBtn').addEventListener('click', resetAddForm);

  /* ══════════════════════════════════════════
     GLOBAL SEARCH
  ══════════════════════════════════════════ */
  document.getElementById('adminGlobalSearch').addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    if (!q) return;
    const matches = getAllProperties().filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.locality.toLowerCase().includes(q) ||
      p.type.toLowerCase().includes(q)
    );
    if (matches.length > 0) {
      activateSection('properties');
      propFilterPurpose = '';
      propFilterType    = '';
      document.getElementById('propFilterPurpose').value = '';
      document.getElementById('propFilterType').value    = '';
      document.getElementById('propCountBadge').textContent = matches.length;
      const customIds = getCustomProperties().map(p => String(p.id));
      document.getElementById('propertiesTbody').innerHTML = matches.map(p => {
        const isCustom = customIds.includes(String(p.id));
        return `
          <tr>
            <td class="admin-id">${esc(String(p.id))}</td>
            <td style="font-weight:600;max-width:200px;">${esc(p.title)}</td>
            <td>${esc(p.locality)}</td>
            <td>${esc(p.priceDisplay || formatPrice(p.priceNumeric, p.purpose))}</td>
            <td><span class="admin-badge-pill ${p.purpose === 'Sale' ? 'pill-navy' : 'pill-gold'}">${p.purpose}</span></td>
            <td>${esc(p.type)}</td>
            <td>${Number(p.areaSqFt).toLocaleString('en-IN')}</td>
            <td><span class="admin-badge-pill ${isCustom ? 'pill-purple' : 'pill-gray'}">${isCustom ? 'User Added' : 'Default'}</span></td>
            <td>
              <button class="admin-action-btn view-btn" data-prop-id="${esc(String(p.id))}" title="View">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </td>
          </tr>`;
      }).join('');
    }
  });

  /* ══════════════════════════════════════════
     SETTINGS
  ══════════════════════════════════════════ */
  document.getElementById('saveSettingsBtn').addEventListener('click', () => {
    const newPwd  = document.getElementById('settingNewPassword').value;
    const confPwd = document.getElementById('settingConfirmPassword').value;
    if (newPwd || confPwd) {
      if (newPwd.length < 6) { toast('Password must be at least 6 characters.', 'error'); return; }
      if (newPwd !== confPwd) { toast('Passwords do not match.', 'error'); return; }
      const creds = getAdminCreds();
      creds.password = newPwd;
      saveJson(ADMIN_KEY, creds);
      document.getElementById('settingNewPassword').value = '';
      document.getElementById('settingConfirmPassword').value = '';
    }
    toast('Settings saved!');
  });

  document.getElementById('clearCustomPropsBtn').addEventListener('click', async () => {
    const ok = await confirm('Remove all user-submitted properties?');
    if (!ok) return;
    saveJson(CUSTOM_KEY, []);
    toast('User-submitted properties cleared.');
  });

  document.getElementById('clearAllUsersBtn').addEventListener('click', async () => {
    const ok = await confirm('Reset all registered users? The demo account will remain.');
    if (!ok) return;
    saveJson(USERS_KEY, [window.CP_AUTH.DEFAULT_DEMO_USER]);
    toast('User list reset to demo account only.');
    renderUsers();
  });

  document.getElementById('exportAllDataBtn').addEventListener('click', () => {
    const payload = {
      properties: getAllProperties(),
      projects:   window.CP_DATA.projects,
      users:      getUsers(),
      inquiries:  getInquiries()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    downloadBlob(blob, 'cp_all_data.json');
    toast('Full data exported as JSON.');
  });

  /* ══════════════════════════════════════════
     MODAL CLOSE
  ══════════════════════════════════════════ */
  document.getElementById('closeAdminPropModal').addEventListener('click', () => {
    document.getElementById('adminPropModal').classList.remove('open');
  });
  document.getElementById('adminPropModal').addEventListener('click', e => {
    if (e.target === document.getElementById('adminPropModal'))
      document.getElementById('adminPropModal').classList.remove('open');
  });
  document.getElementById('confirmDialog').addEventListener('click', e => {
    if (e.target === document.getElementById('confirmDialog'))
      document.getElementById('confirmNoBtn').click();
  });

  /* ══════════════════════════════════════════
     UTILITIES
  ══════════════════════════════════════════ */
  function esc(str) {
    return String(str)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#039;');
  }

  function exportCSV(headers, rows, filename) {
    const lines = [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
    downloadBlob(new Blob([lines], { type: 'text/csv' }), filename);
    toast(`Exported ${filename}`);
  }

  function downloadBlob(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* ══════════════════════════════════════════
     INIT
  ══════════════════════════════════════════ */
  document.addEventListener('DOMContentLoaded', () => {
    // Populate topbar user
    const initials = session.name.split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0].toUpperCase()).join('');
    document.getElementById('adminAvatarBadge').textContent = initials || 'AD';
    document.getElementById('adminUserName').textContent = session.name.split(' ')[0];

    renderOverview();
  });

})();
