(function () {
  const LICENSE_KEY = 'ekasir_saas_license';
  const PRO_VIEWS = ['produk', 'member', 'shift', 'laporan', 'karyawan'];
  const LOCKED_SETTING_IDS = [
    'cfg-store-name',
    'cfg-store-tagline',
    'cfg-store-address',
    'cfg-store-phone',
    'cfg-receipt-footer',
    'cfg-qris-static',
    'cfg-bank-name',
    'cfg-bank-account-num',
    'cfg-bank-account-holder',
    'cfg-fonnte-token',
    'cfg-enable-tax',
    'cfg-enable-points',
    'cfg-enable-kasbon',
    'cfg-allow-overselling'
  ];

  function getLicense() {
    try {
      const raw = localStorage.getItem(LICENSE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.isPro ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function isPro() {
    return !!getLicense();
  }

  function verifyToken(rawToken) {
    const token = String(rawToken || '').trim().toUpperCase();
    if (!token) {
      return { valid: false, message: 'Token aktivasi tidak boleh kosong!' };
    }

    const isValidFormat =
      token.startsWith('RASH-EKASIR-PRO-') ||
      token.startsWith('RASH-PRO-') ||
      token.startsWith('RASH-APP-PRO-') ||
      token.includes('LIFETIME') ||
      token.includes('VIP');

    if (!isValidFormat) {
      return {
        valid: false,
        message: 'Token tidak valid untuk E-Kasir Pro. Pastikan format diawali RASH-EKASIR-PRO- atau RASH-PRO-.'
      };
    }

    let expiry = '31 Desember 2028';
    if (token.includes('LIFETIME') || token.includes('VIP')) {
      expiry = 'Permanen / Tanpa Batas (Lifetime)';
    } else if (token.includes('2027')) {
      expiry = '31 Desember 2027';
    }

    const data = {
      isPro: true,
      token: token,
      appCode: 'EKASIR',
      expiryDateStr: expiry,
      activatedAt: new Date().toISOString()
    };

    localStorage.setItem(LICENSE_KEY, JSON.stringify(data));
    return { valid: true, message: `E-Kasir Pro berhasil diaktifkan (${expiry})!`, data };
  }

  function openActivatorModal(featureLabel) {
    const modal = document.getElementById('modal-license-activator');
    if (!modal) return;
    const reasonEl = document.getElementById('license-modal-reason');
    if (reasonEl) {
      reasonEl.textContent = featureLabel
        ? `Fitur "${featureLabel}" hanya tersedia di versi E-Kasir Pro. Versi Basic hanya mendukung Kasir Biasa & Cetak Struk Printer.`
        : 'Masukkan token aktivasi resmi untuk membuka semua fitur E-Kasir Pro & mengubah Nama Toko.';
    }
    const errEl = document.getElementById('license-modal-error');
    if (errEl) errEl.classList.add('hidden');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function closeActivatorModal() {
    const modal = document.getElementById('modal-license-activator');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  function applyLicenseState() {
    const lic = getLicense();
    const proActive = !!(lic && lic.isPro);

    // 1. Update badge di sidebar & settings
    const sidebarBadge = document.getElementById('ekasir-tier-badge');
    if (sidebarBadge) {
      if (proActive) {
        sidebarBadge.textContent = 'PRO AKTIF';
        sidebarBadge.className = 'ml-auto px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500 text-white';
      } else {
        sidebarBadge.textContent = 'BASIC';
        sidebarBadge.className = 'ml-auto px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500 text-white';
      }
    }

    const settingsStatus = document.getElementById('settings-license-status');
    const settingsExpiry = document.getElementById('settings-license-expiry');
    const settingsBtnWrap = document.getElementById('settings-license-actions');
    if (settingsStatus && settingsExpiry && settingsBtnWrap) {
      if (proActive) {
        settingsStatus.innerHTML = '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 font-extrabold text-xs">✅ E-Kasir PRO Aktif</span>';
        settingsExpiry.textContent = `Token: ${lic.token} • Masa aktif: ${lic.expiryDateStr}`;
        settingsBtnWrap.classList.add('hidden');
      } else {
        settingsStatus.innerHTML = '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 font-extrabold text-xs">🔒 Mode BASIC (Kasir Biasa + Print Struk)</span>';
        settingsExpiry.textContent = 'Ubah Nama Toko, Stok, CRM, QRIS Dinamis, & Laporan Laba terkunci. Aktifkan Lisensi Pro untuk membuka semua fitur.';
        settingsBtnWrap.classList.remove('hidden');
      }
    }

    // 2. Tandai menu Pro di sidebar & mobile nav
    document.querySelectorAll('[data-view]').forEach((btn) => {
      const v = btn.getAttribute('data-view');
      if (!PRO_VIEWS.includes(v)) return;
      let tag = btn.querySelector('.pro-lock-tag');
      if (!proActive) {
        btn.classList.add('opacity-70');
        if (!tag && btn.classList.contains('nav-link')) {
          tag = document.createElement('span');
          tag.className = 'pro-lock-tag ml-auto text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300';
          tag.textContent = 'PRO';
          btn.appendChild(tag);
        }
      } else {
        btn.classList.remove('opacity-70');
        if (tag) tag.remove();
      }
    });

    // 3. Kunci / buka input Nama Toko & pengaturan Pro di Control Panel
    LOCKED_SETTING_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.disabled = !proActive;
      if (!proActive) {
        el.classList.add('opacity-60', 'cursor-not-allowed');
      } else {
        el.classList.remove('opacity-60', 'cursor-not-allowed');
      }
    });
  }

  function init() {
    applyLicenseState();

    // Intercept klik menu Pro sebelum app.js melakukan switchView
    document.addEventListener(
      'click',
      (e) => {
        if (isPro()) return;
        const navBtn = e.target.closest('[data-view]');
        if (navBtn) {
          const view = navBtn.getAttribute('data-view');
          if (PRO_VIEWS.includes(view)) {
            e.preventDefault();
            e.stopPropagation();
            const label = navBtn.textContent.replace(/PRO/g, '').trim() || view;
            openActivatorModal(label);
            return;
          }
        }

        // Blokir metode bayar non-tunai (QRIS Dinamis / Transfer / Kasbon) di Mode Basic
        const payBtn = e.target.closest('[data-pay-method]');
        if (payBtn) {
          const method = String(payBtn.getAttribute('data-pay-method') || '').toUpperCase();
          if (method && method !== 'CASH' && method !== 'TUNAI') {
            e.preventDefault();
            e.stopPropagation();
            openActivatorModal(`Pembayaran ${method}`);
          }
        }
      },
      true
    );

    const btnOpenModal = document.getElementById('btn-open-license-modal');
    if (btnOpenModal) btnOpenModal.addEventListener('click', () => openActivatorModal(''));

    const btnSidebarBadge = document.getElementById('ekasir-tier-badge');
    if (btnSidebarBadge) {
      btnSidebarBadge.style.cursor = 'pointer';
      btnSidebarBadge.addEventListener('click', () => openActivatorModal(''));
    }

    const btnCloseModal = document.getElementById('btn-close-license-modal');
    if (btnCloseModal) btnCloseModal.addEventListener('click', closeActivatorModal);

    const btnActivateModal = document.getElementById('btn-submit-license-modal');
    if (btnActivateModal) {
      btnActivateModal.addEventListener('click', () => {
        const input = document.getElementById('input-license-token-modal');
        const errEl = document.getElementById('license-modal-error');
        const res = verifyToken(input ? input.value : '');
        if (!res.valid) {
          if (errEl) {
            errEl.textContent = res.message;
            errEl.classList.remove('hidden');
          }
          return;
        }
        closeActivatorModal();
        applyLicenseState();
        alert(res.message);
      });
    }

    const btnActivateInline = document.getElementById('btn-activate-inline-license');
    if (btnActivateInline) {
      btnActivateInline.addEventListener('click', () => {
        const input = document.getElementById('input-license-token-inline');
        const res = verifyToken(input ? input.value : '');
        if (!res.valid) {
          alert(res.message);
          return;
        }
        applyLicenseState();
        alert(res.message);
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
