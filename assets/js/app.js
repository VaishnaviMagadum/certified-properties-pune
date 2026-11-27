/**
 * Certified Properties (Pune) - Interactive Home Experience
 * Handles Session Guard, Filtering, Shortlist, EMI Calculator, Modals, and Property Submission
 */

(function () {
  const FAVORITES_KEY = 'cp_favorites_v1';
  const CUSTOM_PROPS_KEY = 'cp_custom_properties_v1';
  const INQUIRIES_KEY = 'cp_inquiries_v1';

  const session = window.CP_AUTH.requireAuth();
  if (!session) return;

  const data = window.CP_DATA;
  let activeProjectCategory = 'All';
  let activePropertyFilter = 'All';
  let searchFilters = {
    query: '',
    locality: '',
    type: '',
    bhk: '',
    furnishing: ''
  };
  let sortMode = 'featured';

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }

  function getFavorites() {
    const all = loadJson(FAVORITES_KEY, {});
    return new Set(all[session.email] || []);
  }

  function toggleFavorite(propId) {
    const all = loadJson(FAVORITES_KEY, {});
    const userFavs = new Set(all[session.email] || []);
    let added = false;
    if (userFavs.has(propId)) {
      userFavs.delete(propId);
    } else {
      userFavs.add(propId);
      added = true;
    }
    all[session.email] = Array.from(userFavs);
    saveJson(FAVORITES_KEY, all);
    updateSavedCounter();
    renderProperties();
    showToast(added ? 'Property added to your Saved Shortlist.' : 'Removed from Saved Shortlist.');
  }

  function getAllProperties() {
    const custom = loadJson(CUSTOM_PROPS_KEY, []);
    return [...custom, ...data.properties];
  }

  function formatINR(num) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(num);
  }

  function showToast(msg) {
    const toast = document.getElementById('toastBanner');
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(window.__cpToastTimer);
    window.__cpToastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 3200);
  }

  function updateSavedCounter() {
    const count = getFavorites().size;
    const badge = document.getElementById('savedCountBadge');
    const dropBadge = document.getElementById('dropdownSavedCount');
    if (badge) badge.textContent = count;
    if (dropBadge) dropBadge.textContent = count;
  }

  function populateUserHeader() {
    const initials = session.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('');
    document.getElementById('userAvatar').textContent = initials || 'CP';
    document.getElementById('userDisplayName').textContent = session.name.split(' ')[0];
    document.getElementById('dropdownFullName').textContent = session.name;
    document.getElementById('dropdownEmail').textContent = session.email;
    document.getElementById('welcomeUserLine').textContent = `Welcome, ${session.name} • ${session.role}`;
  }

  function populateLocalities() {
    const sel = document.getElementById('searchLocality');
    const subSel = document.getElementById('submitLocality');
    data.localities.forEach((loc) => {
      const opt1 = document.createElement('option');
      opt1.value = loc;
      opt1.textContent = loc;
      sel.appendChild(opt1);

      const opt2 = document.createElement('option');
      opt2.value = loc;
      opt2.textContent = loc;
      subSel.appendChild(opt2);
    });
  }

  const ICONS = {
    pin: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
    bed: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>`,
    bath: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-.5C4.683 3 4 3.683 4 4.5V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/><line x1="2" x2="22" y1="12" y2="12"/></svg>`,
    area: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 3H3v18h18V3z"/><path d="M9 3v18"/><path d="M3 9h18"/></svg>`,
    sofa: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3"/><path d="M2 11v5a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v2H6v-2a2 2 0 0 0-4 0Z"/></svg>`,
    calendar: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>`,
    heartFull: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`,
    heartOutline: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`
  };

  function renderProjects() {
    const grid = document.getElementById('projectsGrid');
    const list =
      activeProjectCategory === 'All'
        ? data.projects
        : data.projects.filter((p) => p.category === activeProjectCategory);

    grid.innerHTML = list
      .map(
        (proj) => `
      <article class="listing-card">
        <div class="listing-media">
          <img src="${proj.image}" alt="${proj.name} in ${proj.locality}" loading="lazy" />
          <div class="listing-top-badges">
            <span class="badge badge-navy">${proj.category}</span>
            <span class="badge badge-emerald">RERA Verified</span>
          </div>
          <div class="listing-price-tag">${proj.priceLabel}</div>
        </div>
        <div class="listing-body">
          <div class="listing-loc">${ICONS.pin} ${proj.locality} • Pune</div>
          <h3 class="listing-title">${proj.name}</h3>
          <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 12px;">
            ${proj.description}
          </p>
          <div class="listing-specs">
            <span class="spec-item">${ICONS.area} ${proj.landArea}</span>
            <span class="spec-item">${ICONS.calendar} Possession: ${proj.possession}</span>
          </div>
          <div class="listing-actions">
            <button type="button" class="btn btn-outline btn-sm" data-project-id="${proj.id}">View Details</button>
            <button type="button" class="btn btn-primary btn-sm" data-callback-subject="${proj.name}">Book Site Visit</button>
          </div>
        </div>
      </article>
    `
      )
      .join('');
  }

  function renderProperties() {
    const grid = document.getElementById('propertiesGrid');
    const favs = getFavorites();
    let list = getAllProperties();

    if (activePropertyFilter === 'Sale') {
      list = list.filter((p) => p.purpose === 'Sale');
    } else if (activePropertyFilter === 'Rent') {
      list = list.filter((p) => p.purpose === 'Rent');
    } else if (activePropertyFilter === 'Plot') {
      list = list.filter((p) => p.type.toLowerCase().includes('plot') || p.type.toLowerCase().includes('bungalow'));
    } else if (activePropertyFilter === 'Commercial') {
      list = list.filter((p) => p.type.toLowerCase().includes('commercial'));
    } else if (activePropertyFilter === 'Saved') {
      list = list.filter((p) => favs.has(p.id));
    }

    if (searchFilters.query) {
      const q = searchFilters.query.toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.locality.toLowerCase().includes(q) ||
          p.address.toLowerCase().includes(q) ||
          p.type.toLowerCase().includes(q)
      );
    }
    if (searchFilters.locality) {
      list = list.filter((p) => p.locality.toLowerCase() === searchFilters.locality.toLowerCase());
    }
    if (searchFilters.type) {
      list = list.filter((p) => p.type === searchFilters.type);
    }
    if (searchFilters.bhk) {
      const b = Number(searchFilters.bhk);
      list = list.filter((p) => (b === 4 ? p.bedrooms >= 4 : p.bedrooms === b));
    }
    if (searchFilters.furnishing) {
      list = list.filter((p) => p.furnishing === searchFilters.furnishing);
    }

    if (sortMode === 'price-asc') {
      list.sort((a, b) => a.priceNumeric - b.priceNumeric);
    } else if (sortMode === 'price-desc') {
      list.sort((a, b) => b.priceNumeric - a.priceNumeric);
    } else if (sortMode === 'area-desc') {
      list.sort((a, b) => b.areaSqFt - a.areaSqFt);
    }

    document.getElementById('propertyCountLabel').textContent = `Showing ${list.length} certified listing${list.length === 1 ? '' : 's'}`;

    if (list.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <h3 style="font-family: var(--font-display); font-size: 1.4rem; margin-bottom: 8px;">No Matching Properties Found</h3>
          <p style="color: var(--text-secondary); margin-bottom: 16px;">
            Try clearing one of your active filters or request a custom Pune property search from our advisors.
          </p>
          <button type="button" id="resetFiltersInlineBtn" class="btn btn-navy btn-sm">Reset All Filters</button>
        </div>
      `;
      const resetBtn = document.getElementById('resetFiltersInlineBtn');
      if (resetBtn) resetBtn.addEventListener('click', resetAllFilters);
      return;
    }

    grid.innerHTML = list
      .map((prop) => {
        const isFav = favs.has(prop.id);
        return `
        <article class="listing-card">
          <div class="listing-media">
            <img src="${prop.image}" alt="${prop.title}" loading="lazy" />
            <div class="listing-top-badges">
              <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                <span class="badge ${prop.purpose === 'Sale' ? 'badge-navy' : 'badge-gold'}">For ${prop.purpose}</span>
                <span class="badge badge-emerald">${prop.badge || 'Verified'}</span>
              </div>
              <button
                type="button"
                class="fav-btn ${isFav ? 'active' : ''}"
                data-fav-id="${prop.id}"
                aria-label="Save property to shortlist"
                title="Save to shortlist"
              >
                ${isFav ? ICONS.heartFull : ICONS.heartOutline}
              </button>
            </div>
            <div class="listing-price-tag">${prop.priceDisplay}</div>
          </div>
          <div class="listing-body">
            <div class="listing-loc">${ICONS.pin} ${prop.locality} • ${prop.type}</div>
            <h3 class="listing-title">${prop.title}</h3>
            <div class="listing-specs">
              ${prop.bedrooms > 0 ? `<span class="spec-item">${ICONS.bed} ${prop.bedrooms} BHK</span>` : ''}
              ${prop.bathrooms > 0 ? `<span class="spec-item">${ICONS.bath} ${prop.bathrooms} Bath</span>` : ''}
              <span class="spec-item">${ICONS.area} ${prop.areaSqFt.toLocaleString('en-IN')} Sq.Ft</span>
              <span class="spec-item">${ICONS.sofa} ${prop.furnishing}</span>
            </div>
            <div class="listing-actions">
              <button type="button" class="btn btn-outline btn-sm" data-prop-id="${prop.id}">See Details</button>
              <button type="button" class="btn btn-primary btn-sm" data-callback-subject="${prop.title}">Inquire</button>
            </div>
          </div>
        </article>
      `;
      })
      .join('');
  }

  function renderServices() {
    const container = document.getElementById('servicesGrid');
    container.innerHTML = data.services
      .map(
        (srv) => `
      <div class="service-card">
        <div class="service-num">${srv.num}</div>
        <h3>${srv.title}</h3>
        <p>${srv.description}</p>
      </div>
    `
      )
      .join('');
  }

  function resetAllFilters() {
    activePropertyFilter = 'All';
    searchFilters = { query: '', locality: '', type: '', bhk: '', furnishing: '' };
    document.getElementById('searchForm').reset();
    document.querySelectorAll('#propertyFilterChips .chip-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.filter === 'All');
    });
    renderProperties();
  }

  function openDetailModal(html) {
    const modal = document.getElementById('detailModal');
    document.getElementById('detailModalBody').innerHTML = html;
    modal.classList.add('open');
  }

  function openProjectModal(projId) {
    const proj = data.projects.find((p) => p.id === projId);
    if (!proj) return;
    openDetailModal(`
      <img src="${proj.image}" alt="${proj.name}" style="width:100%; height:260px; object-fit:cover; border-radius:14px; margin-bottom:18px;" />
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
        <span class="badge badge-navy">${proj.category} Project</span>
        <span class="badge badge-emerald">MahaRERA: ${proj.rera}</span>
        <span class="badge badge-gold">Zero Brokerage</span>
      </div>
      <h2 style="font-family:var(--font-display); font-size:1.75rem; margin-bottom:6px;">${proj.name}</h2>
      <p style="color:var(--text-secondary); margin-bottom:14px;">📍 ${proj.address}</p>
      <p style="margin-bottom:18px;">${proj.description}</p>
      <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:12px; background:var(--bg-muted); padding:14px; border-radius:12px; margin-bottom:18px;">
        <div><small style="color:var(--text-muted); display:block;">Price Range</small><strong>${proj.priceLabel}</strong></div>
        <div><small style="color:var(--text-muted); display:block;">Total Land Parcel</small><strong>${proj.landArea}</strong></div>
        <div><small style="color:var(--text-muted); display:block;">Possession</small><strong>${proj.possession}</strong></div>
      </div>
      <h4 style="margin-bottom:8px;">Project Highlights</h4>
      <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:22px;">
        ${proj.highlights.map((h) => `<span class="badge badge-gold">✓ ${h}</span>`).join('')}
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button type="button" class="btn btn-primary" onclick="window.__cpBookVisit('${proj.name.replace(/'/g, '')}')">Schedule Free Site Visit</button>
        <a href="tel:919222445513" class="btn btn-outline">Call +91 9222445513</a>
      </div>
    `);
  }

  function openPropertyModal(propId) {
    const prop = getAllProperties().find((p) => String(p.id) === String(propId));
    if (!prop) return;
    const estEmi =
      prop.purpose === 'Sale'
        ? formatINR(Math.round((prop.priceNumeric * 0.8 * (0.085 / 12)) / (1 - Math.pow(1 + 0.085 / 12, -240))))
        : null;

    openDetailModal(`
      <img src="${prop.image}" alt="${prop.title}" style="width:100%; height:260px; object-fit:cover; border-radius:14px; margin-bottom:18px;" />
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
        <span class="badge ${prop.purpose === 'Sale' ? 'badge-navy' : 'badge-gold'}">For ${prop.purpose}</span>
        <span class="badge badge-emerald">${prop.badge || 'Certified Listing'}</span>
      </div>
      <h2 style="font-family:var(--font-display); font-size:1.65rem; margin-bottom:6px;">${prop.title}</h2>
      <p style="color:var(--text-secondary); margin-bottom:14px;">📍 ${prop.address}</p>
      <p style="margin-bottom:18px;">${prop.description}</p>
      <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:10px; background:var(--bg-muted); padding:14px; border-radius:12px; margin-bottom:18px;">
        <div><small style="color:var(--text-muted); display:block;">Price</small><strong>${prop.priceDisplay}</strong></div>
        <div><small style="color:var(--text-muted); display:block;">Area</small><strong>${prop.areaSqFt.toLocaleString('en-IN')} Sq.Ft</strong></div>
        <div><small style="color:var(--text-muted); display:block;">Furnishing</small><strong>${prop.furnishing}</strong></div>
        <div><small style="color:var(--text-muted); display:block;">Config</small><strong>${prop.bedrooms > 0 ? prop.bedrooms + ' BHK' : prop.type}</strong></div>
      </div>
      ${
        estEmi
          ? `<div style="background:var(--gold-100); border:1px solid rgba(176,116,36,0.3); padding:12px 16px; border-radius:10px; margin-bottom:18px; font-size:0.9rem;">
              <strong>100% Loan Offer Available:</strong> Estimated EMI at 80% LTV (8.5% p.a., 20 yrs) ≈ <strong>${estEmi}/month</strong>
            </div>`
          : ''
      }
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button type="button" class="btn btn-primary" onclick="window.__cpBookVisit('${prop.title.replace(/'/g, '')}')">Request Callback / Visit</button>
        <button type="button" class="btn btn-outline" onclick="window.__cpToggleFav(${prop.id})">Save to Shortlist</button>
      </div>
    `);
  }

  window.__cpBookVisit = (subject) => {
    document.getElementById('detailModal').classList.remove('open');
    openCallbackModal(subject);
  };

  window.__cpToggleFav = (propId) => {
    toggleFavorite(propId);
  };

  function openCallbackModal(subject = '') {
    document.getElementById('cbPropertySubject').value = subject || 'General Pune Property Inquiry';
    document.getElementById('cbName').value = session.name;
    document.getElementById('cbEmail').value = session.email;
    document.getElementById('cbPhone').value = session.phone || '';
    document.getElementById('callbackModal').classList.add('open');
  }

  function updateEmiCalculator() {
    const amountLakhs = Number(document.getElementById('emiAmount').value);
    const rate = Number(document.getElementById('emiRate').value);
    const years = Number(document.getElementById('emiTenure').value);

    document.getElementById('emiAmountVal').textContent = `₹${amountLakhs} Lakh`;
    document.getElementById('emiRateVal').textContent = `${rate.toFixed(1)}% p.a.`;
    document.getElementById('emiTenureVal').textContent = `${years} Years`;

    const P = amountLakhs * 100000;
    const r = rate / 12 / 100;
    const n = years * 12;
    const emi = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    document.getElementById('emiMonthlyResult').textContent = formatINR(Math.round(emi)) + '/mo';
  }

  function bindEvents() {
    // Mobile Menu Toggle
    document.getElementById('mobileMenuBtn').addEventListener('click', () => {
      document.getElementById('mainNav').classList.toggle('open');
    });

    // User Dropdown
    const userMenuBtn = document.getElementById('userMenuBtn');
    const userDropdown = document.getElementById('userDropdown');
    userMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      userDropdown.classList.toggle('open');
    });
    document.addEventListener('click', () => userDropdown.classList.remove('open'));

    // Logout -> Back to index.html
    document.getElementById('logoutBtn').addEventListener('click', () => {
      window.CP_AUTH.clearSession();
      window.location.href = 'index.html';
    });

    // Saved Shortcut Buttons
    document.getElementById('savedNavBtn').addEventListener('click', () => {
      activePropertyFilter = 'Saved';
      document.querySelectorAll('#propertyFilterChips .chip-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.filter === 'Saved');
      });
      renderProperties();
      document.getElementById('propertiesSection').scrollIntoView({ behavior: 'smooth' });
    });

    document.getElementById('dropdownSavedBtn').addEventListener('click', () => {
      userDropdown.classList.remove('open');
      document.getElementById('savedNavBtn').click();
    });

    // Search Mode Tabs
    document.querySelectorAll('.search-mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.search-mode-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const mode = btn.dataset.mode;
        if (mode === 'Projects') {
          document.getElementById('projectsSection').scrollIntoView({ behavior: 'smooth' });
        } else {
          activePropertyFilter = mode;
          document.querySelectorAll('#propertyFilterChips .chip-btn').forEach((b) => {
            b.classList.toggle('active', b.dataset.filter === mode);
          });
          renderProperties();
        }
      });
    });

    // Search Form Submit
    document.getElementById('searchForm').addEventListener('submit', (e) => {
      e.preventDefault();
      searchFilters = {
        query: document.getElementById('searchKeyword').value.trim(),
        locality: document.getElementById('searchLocality').value,
        type: document.getElementById('searchType').value,
        bhk: document.getElementById('searchBhk').value,
        furnishing: document.getElementById('searchFurnishing').value
      };
      renderProperties();
      document.getElementById('propertiesSection').scrollIntoView({ behavior: 'smooth' });
    });

    // Category Quick Cards
    document.querySelectorAll('.category-card').forEach((card) => {
      card.addEventListener('click', () => {
        const filterVal = card.dataset.catFilter;
        activePropertyFilter = filterVal;
        document.querySelectorAll('#propertyFilterChips .chip-btn').forEach((b) => {
          b.classList.toggle('active', b.dataset.filter === filterVal);
        });
        renderProperties();
        document.getElementById('propertiesSection').scrollIntoView({ behavior: 'smooth' });
      });
    });

    // Quick Pune Locality Corridor Pills
    document.querySelectorAll('[data-quick-locality]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const loc = btn.dataset.quickLocality;
        searchFilters.locality = loc;
        document.getElementById('searchLocality').value = loc;
        activePropertyFilter = 'All';
        document.querySelectorAll('#propertyFilterChips .chip-btn').forEach((b) => {
          b.classList.toggle('active', b.dataset.filter === 'All');
        });
        renderProperties();
        showToast(`Filtered certified Pune properties in ${loc}`);
        document.getElementById('propertiesSection').scrollIntoView({ behavior: 'smooth' });
      });
    });

    // Project Category Chips
    document.querySelectorAll('#projectFilterChips .chip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#projectFilterChips .chip-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeProjectCategory = btn.dataset.projCat;
        renderProjects();
      });
    });

    // Property Filter Chips
    document.querySelectorAll('#propertyFilterChips .chip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#propertyFilterChips .chip-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activePropertyFilter = btn.dataset.filter;
        renderProperties();
      });
    });

    // Property Sort
    document.getElementById('propertySort').addEventListener('change', (e) => {
      sortMode = e.target.value;
      renderProperties();
    });

    // Delegated Card Actions (Projects & Properties)
    document.addEventListener('click', (e) => {
      const projBtn = e.target.closest('[data-project-id]');
      if (projBtn) {
        openProjectModal(projBtn.dataset.projectId);
        return;
      }
      const propBtn = e.target.closest('[data-prop-id]');
      if (propBtn) {
        openPropertyModal(propBtn.dataset.propId);
        return;
      }
      const favBtn = e.target.closest('[data-fav-id]');
      if (favBtn) {
        const rawId = favBtn.dataset.favId;
        const parsed = /^\d+$/.test(rawId) ? Number(rawId) : rawId;
        toggleFavorite(parsed);
        return;
      }
      const cbBtn = e.target.closest('[data-callback-subject]');
      if (cbBtn) {
        openCallbackModal(cbBtn.dataset.callbackSubject);
      }
    });

    // EMI Sliders
    ['emiAmount', 'emiRate', 'emiTenure'].forEach((id) => {
      document.getElementById(id).addEventListener('input', updateEmiCalculator);
    });

    // Submit Property Modal
    const submitModal = document.getElementById('submitPropertyModal');
    document.getElementById('openSubmitPropBtn').addEventListener('click', () => {
      submitModal.classList.add('open');
    });
    document.getElementById('closeSubmitPropBtn').addEventListener('click', () => {
      submitModal.classList.remove('open');
    });
    document.getElementById('submitPropertyForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const purpose = document.getElementById('submitPurpose').value;
      const type = document.getElementById('submitType').value;
      const locality = document.getElementById('submitLocality').value;
      const title = document.getElementById('submitTitle').value.trim();
      const priceNum = Number(document.getElementById('submitPrice').value) || 4500000;
      const area = Number(document.getElementById('submitArea').value) || 950;
      const bhk = Number(document.getElementById('submitBhk').value) || 0;
      const furnishing = document.getElementById('submitFurnishing').value;

      const priceDisplay =
        purpose === 'Rent'
          ? `₹${priceNum.toLocaleString('en-IN')}/mo`
          : priceNum >= 10000000
          ? `₹${(priceNum / 10000000).toFixed(2)} Cr`
          : `₹${Math.round(priceNum / 100000)} Lakh`;

      const imgMap = {
        'Residential Apartment': 'assets/images/property-interior-living.jpg',
        Bungalow: 'assets/images/property-villa-bungalow.jpg',
        'Open Plot': 'assets/images/property-villa-bungalow.jpg',
        'Commercial Shop': 'assets/images/project-commercial.jpg',
        'Commercial Showroom': 'assets/images/project-commercial.jpg'
      };

      const newProp = {
        id: 'usrprop-' + Date.now(),
        title,
        purpose,
        type,
        locality,
        address: `${locality}, Pune`,
        priceNumeric: priceNum,
        priceDisplay,
        bedrooms: bhk,
        bathrooms: bhk || 1,
        areaSqFt: area,
        furnishing,
        badge: 'Owner Listed',
        image: imgMap[type] || 'assets/images/hero-pune-residences.jpg',
        description: `Newly submitted ${type.toLowerCase()} in ${locality}, Pune by ${session.name}.`
      };

      const existing = loadJson(CUSTOM_PROPS_KEY, []);
      existing.unshift(newProp);
      saveJson(CUSTOM_PROPS_KEY, existing);
      submitModal.classList.remove('open');
      e.target.reset();
      activePropertyFilter = 'All';
      renderProperties();
      showToast('Your property has been published to the Certified Properties catalog!');
      document.getElementById('propertiesSection').scrollIntoView({ behavior: 'smooth' });
    });

    // Callback Modal
    document.getElementById('openHeroVisitBtn').addEventListener('click', () => openCallbackModal('Free Guided Pune Site Visit'));
    document.getElementById('openLoanHelpBtn').addEventListener('click', () => openCallbackModal('100% Home Loan & CIBIL Assistance'));
    document.getElementById('closeCallbackBtn').addEventListener('click', () => {
      document.getElementById('callbackModal').classList.remove('open');
    });
    document.getElementById('callbackForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const inquiries = loadJson(INQUIRIES_KEY, []);
      inquiries.unshift({
        subject: document.getElementById('cbPropertySubject').value,
        name: document.getElementById('cbName').value,
        phone: document.getElementById('cbPhone').value,
        date: new Date().toLocaleString('en-IN')
      });
      saveJson(INQUIRIES_KEY, inquiries);
      document.getElementById('callbackModal').classList.remove('open');
      showToast('Callback confirmed! Our Pune advisor will reach out within 15 minutes.');
    });

    // Contact Section Form
    document.getElementById('contactForm').addEventListener('submit', (e) => {
      e.preventDefault();
      e.target.reset();
      showToast('Message received by Certified Properties Lohegaon office!');
    });

    // Newsletter Form
    document.getElementById('newsletterForm').addEventListener('submit', (e) => {
      e.preventDefault();
      e.target.reset();
      showToast('Subscribed to new Pune RERA project alerts!');
    });

    // Close Modals on Backdrop / Close Button
    document.getElementById('closeDetailBtn').addEventListener('click', () => {
      document.getElementById('detailModal').classList.remove('open');
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.remove('open');
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    populateUserHeader();
    populateLocalities();
    updateSavedCounter();
    renderProjects();
    renderProperties();
    renderServices();
    updateEmiCalculator();
    bindEvents();
  });
})();
