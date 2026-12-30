/**
 * Pengendali utama aplikasi PWA SIM-004 (Fase 1).
 */
window.SIM004_APP = (function () {
  var CFG = window.SIM004_CONFIG;
  var UI = window.SIM004_UI;
  var AUTH = window.SIM004_AUTH;
  var currentRoute = 'dashboard';

  var PHASE_MAP = {
    'siswa': 'Fase 2 (Modul Buku Induk Siswa Digital)',
    'ppdb': 'Fase 2 (Modul Buku Induk Siswa Digital)',
    'orang-tua': 'Fase 2 (Modul Buku Induk Siswa Digital)',
    'guru': 'Fase 2 (Modul Buku Induk Siswa Digital)',
    'kelas': 'Fase 2 (Modul Buku Induk Siswa Digital)',
    'tahun-pelajaran': 'Fase 2 (Modul Buku Induk Siswa Digital)',
    'riwayat-pendidikan': 'Fase 2 (Modul Buku Induk Siswa Digital)',
    'kenaikan-kelas': 'Fase 2 (Modul Buku Induk Siswa Digital)',
    'mutasi': 'Fase 2 (Modul Buku Induk Siswa Digital)',
    'kelulusan': 'Fase 2 (Modul Buku Induk Siswa Digital)',
    'alumni': 'Fase 2 (Modul Buku Induk Siswa Digital)',
    'import-dapodik': 'Fase 2 (Modul Buku Induk Siswa Digital)',
    'laporan': 'Fase 2 (Modul Buku Induk Siswa Digital)',
    'cetak-buku-induk': 'Fase 2 (Modul Buku Induk Siswa Digital)',
    'surat-masuk': 'Fase 3 (Modul Persuratan & Gemini AI)',
    'surat-keluar': 'Fase 3 (Modul Persuratan & Gemini AI)',
    'buku-agenda': 'Fase 3 (Modul Persuratan & Gemini AI)',
    'master-template': 'Fase 3 (Modul Persuratan & Gemini AI)',
    'manajemen-pengguna': 'Fase 4 (Pemeliharaan & Sistem)',
    'log-aktivitas': 'Fase 4 (Pemeliharaan & Sistem)',
    'backup-restore': 'Fase 4 (Pemeliharaan & Sistem)'
  };

  function showLoginScreen(errorMessage) {
    document.getElementById('app-shell').hidden = true;
    document.getElementById('login-view').hidden = false;

    var errBox = document.getElementById('login-error');
    if (errBox) {
      if (errorMessage) {
        errBox.textContent = errorMessage;
        errBox.hidden = false;
      } else {
        errBox.hidden = true;
      }
    }
  }

  function showAppShell(user) {
    document.getElementById('login-view').hidden = true;
    document.getElementById('app-shell').hidden = false;

    var userLabel = document.getElementById('topbar-user-label');
    if (userLabel) {
      userLabel.textContent = user.username + ' (' + user.peran + ')';
    }

    var pubCfg = AUTH.getPublicConfig();
    var schoolName = (pubCfg && pubCfg.nama_sekolah) || CFG.SCHOOL_DEFAULT;
    var schoolEl = document.getElementById('sidebar-school-name');
    if (schoolEl) schoolEl.textContent = schoolName;

    UI.renderSidebar(user.peran, currentRoute, navigateTo);
    navigateTo(currentRoute);
  }

  function navigateTo(routeId) {
    var user = AUTH.getUser();
    if (!user) {
      showLoginScreen();
      return;
    }

    currentRoute = routeId || 'dashboard';
    UI.setActiveRouteInSidebar(currentRoute);

    var main = document.getElementById('main-content');
    if (!main) return;

    if (currentRoute === 'dashboard') {
      window.SIM004_DASHBOARD.mount(main, user, navigateTo);
      return;
    }

    if (currentRoute === 'pengaturan') {
      window.SIM004_SETTINGS.mount(main, user);
      return;
    }

    var phaseInfo = PHASE_MAP[currentRoute] || 'Fase berikutnya';
    main.innerHTML =
      '<div class="form-container">' +
      '<div class="empty-state">' +
      '<h3>Modul Belum Diaktifkan pada Fase 1</h3>' +
      '<p>Menu ini dijadwalkan aktif pada <strong>' + UI.escapeHtml(phaseInfo) + '</strong>. Saat ini Anda dapat menguji Login, Dashboard, dan Pengaturan Sekolah.</p>' +
      '<button id="back-to-dash-btn" type="button" class="btn btn-primary">Kembali ke Dashboard</button>' +
      '</div></div>';

    var backBtn = main.querySelector('#back-to-dash-btn');
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        navigateTo('dashboard');
      });
    }
  }

  function bindGlobalEvents() {
    UI.applyTheme(UI.getTheme());
    UI.updateConnectionStatus();

    window.addEventListener('online', UI.updateConnectionStatus);
    window.addEventListener('offline', UI.updateConnectionStatus);

    var themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) themeBtn.addEventListener('click', UI.toggleTheme);

    var loginThemeBtn = document.getElementById('login-theme-toggle');
    if (loginThemeBtn) loginThemeBtn.addEventListener('click', UI.toggleTheme);

    var openSidebarBtn = document.getElementById('sidebar-open-btn');
    if (openSidebarBtn) openSidebarBtn.addEventListener('click', UI.openMobileSidebar);

    var closeSidebarBtn = document.getElementById('sidebar-close-btn');
    if (closeSidebarBtn) closeSidebarBtn.addEventListener('click', UI.closeMobileSidebar);

    var backdrop = document.getElementById('sidebar-backdrop');
    if (backdrop) backdrop.addEventListener('click', UI.closeMobileSidebar);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        UI.closeMobileSidebar();
      }
    });

    var logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) logoutBtn.addEventListener('click', AUTH.logout);

    var syncBtn = document.getElementById('sync-queue-btn');
    if (syncBtn) {
      syncBtn.addEventListener('click', function () {
        UI.showToast('Tidak ada antrean offline yang menunggu sinkronisasi.', 'ok');
      });
    }

    // Custom API URL helper di layar login
    var customApiInput = document.getElementById('custom-api-url');
    if (customApiInput) {
      try {
        customApiInput.value = localStorage.getItem(CFG.STORAGE_KEYS.CUSTOM_API_URL) || '';
      } catch (e) {}
    }

    var saveApiBtn = document.getElementById('save-custom-api-btn');
    if (saveApiBtn && customApiInput) {
      saveApiBtn.addEventListener('click', function () {
        var val = String(customApiInput.value || '').trim();
        if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(val)) {
          UI.showToast('URL harus berawalan https://script.google.com/ dan diakhiri /exec.', 'danger');
          return;
        }
        localStorage.setItem(CFG.STORAGE_KEYS.CUSTOM_API_URL, val);
        UI.showToast('URL Web App Apps Script disimpan di perangkat ini.', 'ok');
      });
    }

    var resetApiBtn = document.getElementById('reset-custom-api-btn');
    if (resetApiBtn && customApiInput) {
      resetApiBtn.addEventListener('click', function () {
        localStorage.removeItem(CFG.STORAGE_KEYS.CUSTOM_API_URL);
        customApiInput.value = '';
        UI.showToast('URL API dikembalikan ke frontend/js/config.js.', 'ok');
      });
    }

    // Form Login
    var loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        var submitBtn = document.getElementById('login-submit-btn');
        var errBox = document.getElementById('login-error');
        var username = document.getElementById('login-username').value.trim();
        var password = document.getElementById('login-password').value;
        var remember = document.getElementById('login-remember').checked;

        if (!username || !password) {
          errBox.textContent = 'Username dan kata sandi wajib diisi.';
          errBox.hidden = false;
          return;
        }

        errBox.hidden = true;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Memeriksa Akun...';

        try {
          var res = await AUTH.login(username, password, remember);
          document.getElementById('login-password').value = '';
          currentRoute = 'dashboard';
          showAppShell(res.user);
        } catch (err) {
          errBox.textContent = err.message || 'Gagal masuk ke server.';
          errBox.hidden = false;
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Masuk ke SIM-004';
        }
      });
    }
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(function () {
        // Abaikan jika dijalankan di protokol file://
      });
    }
  }

  async function boot() {
    bindGlobalEvents();
    registerServiceWorker();

    try {
      var user = await AUTH.verifySession();
      if (user) {
        showAppShell(user);
      } else {
        showLoginScreen();
      }
    } catch (err) {
      showLoginScreen(err.message || '');
    }
  }

  document.addEventListener('DOMContentLoaded', boot);

  return {
    showLoginScreen: showLoginScreen,
    showAppShell: showAppShell,
    navigateTo: navigateTo
  };
})();
