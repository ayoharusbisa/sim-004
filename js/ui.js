/**
 * Utilitas Antarmuka Notion (DESIGN.md #6) & Filter Kualitas (antislop.md).
 */
window.SIM004_UI = (function () {
  var CFG = window.SIM004_CONFIG;

  // 23 Menu dalam 5 Kelompok Lipat sesuai PRD Bagian 2.1
  var MENU_GROUPS = [
    {
      id: 'utama',
      label: 'Utama',
      items: [
        { id: 'dashboard', label: 'Dashboard' }
      ]
    },
    {
      id: 'bisd',
      label: 'Buku Induk & Kesiswaan',
      items: [
        { id: 'siswa', label: 'Data Induk Siswa' },
        { id: 'ppdb', label: 'Penerimaan Siswa Baru' },
        { id: 'orang-tua', label: 'Orang Tua / Wali' },
        { id: 'guru', label: 'Guru' },
        { id: 'kelas', label: 'Kelas' },
        { id: 'tahun-pelajaran', label: 'Tahun Pelajaran' },
        { id: 'riwayat-pendidikan', label: 'Riwayat Pendidikan' },
        { id: 'kenaikan-kelas', label: 'Kenaikan Kelas' },
        { id: 'mutasi', label: 'Mutasi' },
        { id: 'kelulusan', label: 'Kelulusan' },
        { id: 'alumni', label: 'Alumni' }
      ]
    },
    {
      id: 'persuratan',
      label: 'Persuratan & AI',
      items: [
        { id: 'surat-masuk', label: 'Surat Masuk & Analisis AI' },
        { id: 'surat-keluar', label: 'Generator Surat Keluar' },
        { id: 'buku-agenda', label: 'Buku Agenda & Arsip Lama' },
        { id: 'master-template', label: 'Master Template & Gaya Bahasa' }
      ]
    },
    {
      id: 'laporan',
      label: 'Data & Laporan',
      items: [
        { id: 'import-dapodik', label: 'Import Dapodik' },
        { id: 'laporan', label: 'Laporan' },
        { id: 'cetak-buku-induk', label: 'Cetak Buku Induk' }
      ]
    },
    {
      id: 'sistem',
      label: 'Sistem & Pengaturan',
      items: [
        { id: 'pengaturan', label: 'Pengaturan Sekolah', roles: ['kepsek'] },
        { id: 'manajemen-pengguna', label: 'Manajemen Pengguna', roles: ['kepsek'] },
        { id: 'log-aktivitas', label: 'Log Aktivitas' },
        { id: 'backup-restore', label: 'Backup & Restore', roles: ['kepsek'] }
      ]
    }
  ];

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    var next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(CFG.STORAGE_KEYS.THEME, next);
    } catch (e) {}

    var moon = document.getElementById('theme-icon-moon');
    var sun = document.getElementById('theme-icon-sun');
    if (moon && sun) {
      moon.hidden = next === 'dark';
      sun.hidden = next !== 'dark';
    }
  }

  function toggleTheme() {
    applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
  }

  function getCollapsedGroups() {
    try {
      var raw = localStorage.getItem(CFG.STORAGE_KEYS.SIDEBAR_GROUPS);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function setCollapsedGroup(groupId, isCollapsed) {
    try {
      var state = getCollapsedGroups();
      state[groupId] = isCollapsed;
      localStorage.setItem(CFG.STORAGE_KEYS.SIDEBAR_GROUPS, JSON.stringify(state));
    } catch (e) {}
  }

  function renderSidebar(userRole, activeRoute, onSelectRoute) {
    var nav = document.getElementById('sidebar-nav');
    if (!nav) return;

    var collapsed = getCollapsedGroups();
    var html = '';

    MENU_GROUPS.forEach(function (group) {
      var visibleItems = group.items.filter(function (item) {
        return !item.roles || item.roles.indexOf(userRole) !== -1;
      });
      if (visibleItems.length === 0) return;

      var isCollapsed = Boolean(collapsed[group.id]);
      html += '<div class="nav-group' + (isCollapsed ? ' is-collapsed' : '') + '" data-group-id="' + escapeHtml(group.id) + '">';
      html += '<button type="button" class="nav-group-toggle" aria-expanded="' + (!isCollapsed) + '">';
      html += '<span>' + escapeHtml(group.label) + '</span>';
      html += '<svg class="nav-group-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
      html += '</button>';
      html += '<div class="nav-group-items">';

      visibleItems.forEach(function (item) {
        var activeClass = item.id === activeRoute ? ' is-active' : '';
        html += '<button type="button" class="nav-item' + activeClass + '" data-route="' + escapeHtml(item.id) + '">';
        html += '<span>' + escapeHtml(item.label) + '</span>';
        html += '</button>';
      });

      html += '</div></div>';
    });

    nav.innerHTML = html;

    nav.querySelectorAll('.nav-group-toggle').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var groupEl = btn.closest('.nav-group');
        var groupId = groupEl.getAttribute('data-group-id');
        var nowCollapsed = !groupEl.classList.contains('is-collapsed');
        groupEl.classList.toggle('is-collapsed', nowCollapsed);
        btn.setAttribute('aria-expanded', String(!nowCollapsed));
        setCollapsedGroup(groupId, nowCollapsed);
      });
    });

    nav.querySelectorAll('.nav-item[data-route]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var route = btn.getAttribute('data-route');
        closeMobileSidebar();
        if (typeof onSelectRoute === 'function') {
          onSelectRoute(route);
        }
      });
    });
  }

  function setActiveRouteInSidebar(routeId) {
    var nav = document.getElementById('sidebar-nav');
    if (!nav) return;
    var label = 'Dashboard';
    nav.querySelectorAll('.nav-item[data-route]').forEach(function (btn) {
      var isMatch = btn.getAttribute('data-route') === routeId;
      btn.classList.toggle('is-active', isMatch);
      if (isMatch) {
        label = btn.textContent.trim();
      }
    });
    var breadcrumb = document.getElementById('topbar-breadcrumb');
    if (breadcrumb) breadcrumb.textContent = label;
  }

  function openMobileSidebar() {
    var sidebar = document.getElementById('app-sidebar');
    var backdrop = document.getElementById('sidebar-backdrop');
    var openBtn = document.getElementById('sidebar-open-btn');
    if (sidebar) sidebar.classList.add('is-open');
    if (backdrop) backdrop.hidden = false;
    if (openBtn) openBtn.setAttribute('aria-expanded', 'true');
  }

  function closeMobileSidebar() {
    var sidebar = document.getElementById('app-sidebar');
    var backdrop = document.getElementById('sidebar-backdrop');
    var openBtn = document.getElementById('sidebar-open-btn');
    if (sidebar) sidebar.classList.remove('is-open');
    if (backdrop) backdrop.hidden = true;
    if (openBtn) openBtn.setAttribute('aria-expanded', 'false');
  }

  function updateConnectionStatus() {
    var online = navigator.onLine;
    var pill = document.getElementById('connection-pill');
    var label = document.getElementById('connection-label');
    var banner = document.getElementById('offline-banner');

    if (pill && label) {
      pill.classList.toggle('status-ok', online);
      pill.classList.toggle('status-warn', !online);
      label.textContent = online ? 'Online' : 'Offline';
    }
    if (banner) {
      banner.hidden = online;
    }
  }

  function showToast(message, type) {
    var container = document.getElementById('toast-container');
    if (!container) return;

    var variant = type || 'ok';
    var toast = document.createElement('div');
    toast.className = 'toast toast-' + variant;
    toast.setAttribute('role', 'status');

    var msgSpan = document.createElement('span');
    msgSpan.textContent = message;

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn btn-ghost btn-sm';
    closeBtn.setAttribute('aria-label', 'Tutup notifikasi');
    closeBtn.textContent = 'Tutup';
    closeBtn.addEventListener('click', function () {
      toast.remove();
    });

    toast.appendChild(msgSpan);
    toast.appendChild(closeBtn);
    container.appendChild(toast);

    if (variant !== 'danger') {
      setTimeout(function () {
        if (toast.parentNode) toast.remove();
      }, 4200);
    }
  }

  function renderErrorState(title, message, onRetry) {
    var id = 'retry-' + Date.now();
    var html =
      '<div class="empty-state" role="alert">' +
      '<h3>' + escapeHtml(title) + '</h3>' +
      '<p>' + escapeHtml(message) + '</p>' +
      (onRetry ? '<button id="' + id + '" type="button" class="btn btn-secondary">Muat Ulang Data</button>' : '') +
      '</div>';
    return {
      html: html,
      bind: function (rootEl) {
        if (onRetry && rootEl) {
          var btn = rootEl.querySelector('#' + id);
          if (btn) btn.addEventListener('click', onRetry);
        }
      }
    };
  }

  return {
    MENU_GROUPS: MENU_GROUPS,
    escapeHtml: escapeHtml,
    getTheme: getTheme,
    applyTheme: applyTheme,
    toggleTheme: toggleTheme,
    renderSidebar: renderSidebar,
    setActiveRouteInSidebar: setActiveRouteInSidebar,
    openMobileSidebar: openMobileSidebar,
    closeMobileSidebar: closeMobileSidebar,
    updateConnectionStatus: updateConnectionStatus,
    showToast: showToast,
    renderErrorState: renderErrorState
  };
})();
