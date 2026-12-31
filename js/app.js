/**
 * Pengendali utama aplikasi PWA SIM-004 (Fase 1).
 */
window.SIM004_APP = (function () {
  var CFG = window.SIM004_CONFIG;
  var UI = window.SIM004_UI;
  var AUTH = window.SIM004_AUTH;
  var currentRoute = 'dashboard';
  var deferredInstallPrompt = null;

  var PHASE_MAP = {
    'log-aktivitas': 'Fase 4 (Pemeliharaan & Sistem)',
    'backup-restore': 'Fase 4 (Pemeliharaan & Sistem)'
  };

  var LAZY_MODULES = {
    'tahun-pelajaran': { src: './js/modules/tahun-pelajaran.js?v=1', global: 'SIM004_TAHUN_PELAJARAN' },
    'kelas': { src: './js/modules/kelas.js?v=1', global: 'SIM004_KELAS' },
    'siswa': { src: './js/modules/siswa.js?v=3', global: 'SIM004_SISWA' },
    'orang-tua': { src: './js/modules/orang-tua.js?v=1', global: 'SIM004_ORANG_TUA' },
    'guru': { src: './js/modules/gtk.js?v=2', global: 'SIM004_GTK' },
    'import-dapodik': { src: './js/modules/import-dapodik.js?v=2', global: 'SIM004_IMPORT_DAPODIK' },
    'ppdb': { src: './js/modules/ppdb.js?v=1', global: 'SIM004_PPDB' },
    'riwayat-pendidikan': { src: './js/modules/riwayat-pendidikan.js?v=1', global: 'SIM004_RIWAYAT_PENDIDIKAN' },
    'kenaikan-kelas': { src: './js/modules/kenaikan-kelas.js?v=1', global: 'SIM004_KENAIKAN_KELAS' },
    'mutasi': { src: './js/modules/mutasi.js?v=1', global: 'SIM004_MUTASI' },
    'kelulusan': { src: './js/modules/kelulusan.js?v=1', global: 'SIM004_KELULUSAN' },
    'alumni': { src: './js/modules/alumni.js?v=1', global: 'SIM004_ALUMNI' },
    'laporan': { src: './js/modules/laporan.js?v=1', global: 'SIM004_LAPORAN' },
    'cetak-buku-induk': { src: './js/modules/cetak-buku-induk.js?v=1', global: 'SIM004_CETAK_BUKU_INDUK' },
    'surat-masuk': { src: './js/modules/surat-masuk.js?v=1', global: 'SIM004_SURAT_MASUK' },
    'surat-keluar': { src: './js/modules/generator-surat.js?v=4', global: 'SIM004_GENERATOR_SURAT' },
    'sppd': { src: './js/modules/sppd.js?v=3', global: 'SIM004_SPPD' },
    'buku-agenda': { src: './js/modules/buku-agenda.js?v=3', global: 'SIM004_BUKU_AGENDA' },
    'master-template': { src: './js/modules/master-template.js?v=2', global: 'SIM004_MASTER_TEMPLATE' }
  };

  var BENDAHARA_ALLOWED_ROUTES = {
    'dashboard': true,
    'surat-keluar': true,
    'sppd': true,
    'buku-agenda': true
  };

  var loadedScripts = {};

  function loadModuleScript(src) {
    if (loadedScripts[src]) return loadedScripts[src];
    loadedScripts[src] = new Promise(function (resolve, reject) {
      var sc = document.createElement('script');
      sc.src = src;
      sc.async = true;
      sc.onload = function () { resolve(); };
      sc.onerror = function () {
        delete loadedScripts[src];
        reject(new Error('Gagal memuat berkas modul ' + src));
      };
      document.body.appendChild(sc);
    });
    return loadedScripts[src];
  }

  function closeUserDropdown() {
    var dropdown = document.getElementById('user-dropdown');
    var menuBtn = document.getElementById('user-menu-btn');
    if (dropdown) dropdown.hidden = true;
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  }

  function openChangePasswordModal() {
    closeUserDropdown();
    UI.closeMobileSidebar();
    var modal = document.getElementById('change-password-modal');
    var form = document.getElementById('change-pw-form');
    var errBox = document.getElementById('cp-error');
    var oldInput = document.getElementById('cp-old-password');
    if (form) form.reset();
    if (errBox) errBox.hidden = true;
    if (modal) modal.hidden = false;
    if (oldInput) oldInput.focus();
  }

  function closeChangePasswordModal() {
    var modal = document.getElementById('change-password-modal');
    var form = document.getElementById('change-pw-form');
    var errBox = document.getElementById('cp-error');
    if (modal) modal.hidden = true;
    if (form) form.reset();
    if (errBox) errBox.hidden = true;
  }

  function initOptionalLoginBackground() {
    var loginView = document.getElementById('login-view');
    if (!loginView) return;
    var candidates = ['./assets/bg-sekolah.jpg?v=2', './assets/bg-sekolah.webp'];
    var tryIndex = function (idx) {
      if (idx >= candidates.length) return;
      var probe = new Image();
      probe.onload = function () {
        var absUrl = new URL(candidates[idx], window.location.href).href;
        loginView.style.setProperty('--login-bg-url', 'url("' + absUrl + '")');
        loginView.classList.add('has-bg-image');
      };
      probe.onerror = function () {
        tryIndex(idx + 1);
      };
      probe.src = candidates[idx];
    };
    tryIndex(0);
  }

  function showLoginScreen(errorMessage) {
    UI.closeMobileSidebar();
    closeUserDropdown();
    closeChangePasswordModal();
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
    UI.closeMobileSidebar();
    closeUserDropdown();
    document.getElementById('login-view').hidden = true;
    document.getElementById('app-shell').hidden = false;

    var userLabel = document.getElementById('topbar-user-label');
    if (userLabel) {
      userLabel.textContent = user.username;
    }

    var ddName = document.getElementById('dropdown-user-name');
    if (ddName) {
      ddName.textContent = user.nama_lengkap || user.username;
    }

    var ddRole = document.getElementById('dropdown-user-role');
    if (ddRole) {
      ddRole.textContent = 'Username: ' + user.username + ' (' + user.peran + ')';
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
    if (user.peran === 'bendahara' && !BENDAHARA_ALLOWED_ROUTES[currentRoute]) {
      currentRoute = 'dashboard';
      UI.showToast('Akses dibatasi untuk peran bendahara.', 'warn');
    }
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

    if (currentRoute === 'manajemen-pengguna') {
      window.SIM004_USERS.mount(main, user, openChangePasswordModal);
      return;
    }

    if (LAZY_MODULES[currentRoute]) {
      var modDef = LAZY_MODULES[currentRoute];
      var routeSnapshot = currentRoute;
      if (window[modDef.global] && typeof window[modDef.global].mount === 'function') {
        window[modDef.global].mount(main, user, navigateTo);
        return;
      }
      main.innerHTML =
        '<div class="stack-lg">' +
        '<div class="skeleton" style="width:220px;height:32px;"></div>' +
        '<div class="card"><div class="skeleton" style="width:100%;height:180px;"></div></div>' +
        '</div>';
      loadModuleScript(modDef.src)
        .then(function () {
          if (currentRoute !== routeSnapshot) return;
          if (window[modDef.global] && typeof window[modDef.global].mount === 'function') {
            window[modDef.global].mount(main, user, navigateTo);
          } else {
            throw new Error('Modul ' + modDef.global + ' tidak terinisialisasi.');
          }
        })
        .catch(function (err) {
          if (currentRoute !== routeSnapshot) return;
          var errState = UI.renderErrorState(
            'Gagal Memuat Modul',
            err.message || 'Tidak dapat memuat skrip modul.',
            function () { navigateTo(routeSnapshot); }
          );
          main.innerHTML = errState.html;
          errState.bind(main);
        });
      return;
    }

    var phaseInfo = PHASE_MAP[currentRoute] || 'Fase berikutnya';
    main.innerHTML =
      '<div class="form-container">' +
      '<div class="empty-state">' +
      '<h3>Modul Belum Diaktifkan pada Fase 2</h3>' +
      '<p>Menu ini dijadwalkan aktif pada <strong>' + UI.escapeHtml(phaseInfo) + '</strong>.</p>' +
      '<button id="back-to-dash-btn" type="button" class="btn btn-primary">Kembali ke Dashboard</button>' +
      '</div></div>';

    var backBtn = main.querySelector('#back-to-dash-btn');
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        navigateTo('dashboard');
      });
    }
  }

  function openPwaGuideModal() {
    var modal = document.getElementById('pwa-install-modal');
    if (modal) modal.hidden = false;
  }

  function closePwaGuideModal() {
    var modal = document.getElementById('pwa-install-modal');
    if (modal) modal.hidden = true;
  }

  async function handlePwaInstallClick() {
    UI.closeMobileSidebar();
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
      UI.showToast('Aplikasi SIM-004 sudah terinstal di perangkat ini.', 'ok');
      return;
    }
    if (deferredInstallPrompt) {
      try {
        deferredInstallPrompt.prompt();
        var choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          UI.showToast('SIM-004 sedang dipasang ke perangkat Anda.', 'ok');
        }
      } catch (e) {
        openPwaGuideModal();
      } finally {
        deferredInstallPrompt = null;
      }
      return;
    }
    openPwaGuideModal();
  }

  function bindGlobalEvents() {
    UI.applyTheme(UI.getTheme());
    UI.updateConnectionStatus();
    initOptionalLoginBackground();

    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredInstallPrompt = e;
    });

    window.addEventListener('appinstalled', function () {
      deferredInstallPrompt = null;
      UI.showToast('SIM-004 berhasil dipasang sebagai aplikasi!', 'ok');
    });

    var loginPwaBtn = document.getElementById('login-pwa-install-btn');
    if (loginPwaBtn) loginPwaBtn.addEventListener('click', handlePwaInstallClick);

    var sidebarPwaBtn = document.getElementById('sidebar-pwa-install-btn');
    if (sidebarPwaBtn) sidebarPwaBtn.addEventListener('click', handlePwaInstallClick);

    var pwaModal = document.getElementById('pwa-install-modal');
    var closePwaBtn = document.getElementById('close-pwa-modal-btn');
    var okPwaBtn = document.getElementById('ok-pwa-modal-btn');
    if (closePwaBtn) closePwaBtn.addEventListener('click', closePwaGuideModal);
    if (okPwaBtn) okPwaBtn.addEventListener('click', closePwaGuideModal);
    if (pwaModal) {
      pwaModal.addEventListener('click', function (e) {
        if (e.target === pwaModal) closePwaGuideModal();
      });
    }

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

    var userMenuBtn = document.getElementById('user-menu-btn');
    var userDropdown = document.getElementById('user-dropdown');
    if (userMenuBtn && userDropdown) {
      userMenuBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var willOpen = userDropdown.hidden;
        userDropdown.hidden = !willOpen;
        userMenuBtn.setAttribute('aria-expanded', String(willOpen));
      });
    }

    document.addEventListener('click', function (e) {
      var wrap = document.getElementById('user-menu-wrap');
      if (wrap && !wrap.contains(e.target)) {
        closeUserDropdown();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        UI.closeMobileSidebar();
        closeUserDropdown();
        closeChangePasswordModal();
        closePwaGuideModal();
        document.querySelectorAll('#main-content .modal-backdrop').forEach(function (m) {
          if (!m.hidden) m.hidden = true;
        });
      }
    });

    var openCpBtn = document.getElementById('open-change-pw-btn');
    if (openCpBtn) openCpBtn.addEventListener('click', openChangePasswordModal);

    var sidebarCpBtn = document.getElementById('sidebar-change-pw-btn');
    if (sidebarCpBtn) sidebarCpBtn.addEventListener('click', openChangePasswordModal);

    var closeCpBtn = document.getElementById('close-change-pw-btn');
    var cancelCpBtn = document.getElementById('cancel-change-pw-btn');
    var cpModal = document.getElementById('change-password-modal');
    if (closeCpBtn) closeCpBtn.addEventListener('click', closeChangePasswordModal);
    if (cancelCpBtn) cancelCpBtn.addEventListener('click', closeChangePasswordModal);
    if (cpModal) {
      cpModal.addEventListener('click', function (e) {
        if (e.target === cpModal) closeChangePasswordModal();
      });
    }

    var cpForm = document.getElementById('change-pw-form');
    if (cpForm) {
      cpForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        var oldPassword = document.getElementById('cp-old-password').value;
        var newPassword = document.getElementById('cp-new-password').value;
        var confirmPassword = document.getElementById('cp-confirm-password').value;
        var errBox = document.getElementById('cp-error');
        var submitBtn = document.getElementById('submit-change-pw-btn');

        if (!oldPassword || !newPassword || !confirmPassword) {
          errBox.textContent = 'Semua kolom kata sandi wajib diisi.';
          errBox.hidden = false;
          return;
        }
        if (newPassword.length < 6) {
          errBox.textContent = 'Kata sandi baru minimal 6 karakter.';
          errBox.hidden = false;
          return;
        }
        if (newPassword !== confirmPassword) {
          errBox.textContent = 'Konfirmasi kata sandi baru tidak cocok.';
          errBox.hidden = false;
          return;
        }

        errBox.hidden = true;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Menyimpan...';

        try {
          await window.SIM004_API.post('auth.changeOwnPassword', {
            oldPassword: oldPassword,
            newPassword: newPassword
          });
          closeChangePasswordModal();
          UI.showToast('Kata sandi Anda berhasil diperbarui.', 'ok');
        } catch (err) {
          errBox.textContent = err.message || 'Gagal mengganti kata sandi.';
          errBox.hidden = false;
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Simpan Password Baru';
        }
      });
    }

    var logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        closeUserDropdown();
        AUTH.logout();
      });
    }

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
