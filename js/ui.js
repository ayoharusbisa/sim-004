/**
 * Utilitas Antarmuka Notion (DESIGN.md #6) & Filter Kualitas (antislop.md).
 */
window.SIM004_UI = (function () {
  var CFG = window.SIM004_CONFIG;

  // 4 Kelompok Lipat (Dashboard berdiri tunggal di paling atas tanpa grup "Utama")
  // Least-privilege RBAC: peran bendahara hanya melihat Persuratan (Surat Bank, SPPD Digital, Buku Agenda Keluar)
  var MENU_GROUPS = [
    {
      id: 'bisd',
      label: 'Buku Induk & Kesiswaan',
      items: [
        { id: 'siswa', label: 'Data Induk Siswa', roles: ['kepsek', 'tu'] },
        { id: 'ppdb', label: 'Penerimaan Siswa Baru', roles: ['kepsek', 'tu'] },
        { id: 'orang-tua', label: 'Orang Tua / Wali', roles: ['kepsek', 'tu'] },
        { id: 'guru', label: 'Guru', roles: ['kepsek', 'tu'] },
        { id: 'kelas', label: 'Kelas', roles: ['kepsek', 'tu'] },
        { id: 'tahun-pelajaran', label: 'Tahun Pelajaran', roles: ['kepsek', 'tu'] },
        { id: 'riwayat-pendidikan', label: 'Riwayat Pendidikan', roles: ['kepsek', 'tu'] },
        { id: 'kenaikan-kelas', label: 'Kenaikan Kelas', roles: ['kepsek', 'tu'] },
        { id: 'mutasi', label: 'Mutasi', roles: ['kepsek', 'tu'] },
        { id: 'kelulusan', label: 'Kelulusan', roles: ['kepsek', 'tu'] },
        { id: 'alumni', label: 'Alumni', roles: ['kepsek', 'tu'] }
      ]
    },
    {
      id: 'persuratan',
      label: 'Persuratan & AI',
      items: [
        { id: 'surat-masuk', label: 'Surat Masuk & Analisis AI', roles: ['kepsek', 'tu'] },
        { id: 'surat-keluar', label: 'Generator Surat Keluar', roles: ['kepsek', 'tu', 'bendahara'] },
        { id: 'sppd', label: 'SPPD Digital', roles: ['kepsek', 'tu', 'bendahara'] },
        { id: 'buku-agenda', label: 'Buku Agenda & Arsip Lama', roles: ['kepsek', 'tu', 'bendahara'] },
        { id: 'master-template', label: 'Master Template & Gaya Bahasa', roles: ['kepsek', 'tu'] }
      ]
    },
    {
      id: 'laporan',
      label: 'Data & Laporan',
      items: [
        { id: 'import-dapodik', label: 'Import Dapodik', roles: ['kepsek', 'tu'] },
        { id: 'laporan', label: 'Laporan', roles: ['kepsek', 'tu'] },
        { id: 'cetak-buku-induk', label: 'Cetak Buku Induk', roles: ['kepsek', 'tu'] }
      ]
    },
    {
      id: 'sistem',
      label: 'Sistem & Pengaturan',
      items: [
        { id: 'pengaturan', label: 'Pengaturan Sekolah', roles: ['kepsek'] },
        { id: 'manajemen-pengguna', label: 'Manajemen Pengguna', roles: ['kepsek'] },
        { id: 'log-aktivitas', label: 'Log Aktivitas', roles: ['kepsek', 'tu'] },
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

    var dashActive = activeRoute === 'dashboard' ? ' is-active' : '';
    var html =
      '<button type="button" class="nav-item nav-dashboard-btn' + dashActive + '" data-route="dashboard">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
      '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>' +
      '<rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>' +
      '</svg>' +
      '<span>Dashboard</span>' +
      '</button>';

    MENU_GROUPS.forEach(function (group) {
      var visibleItems = group.items.filter(function (item) {
        return !item.roles || item.roles.indexOf(userRole) !== -1;
      });
      if (visibleItems.length === 0) return;

      // Wajib tertutup (collapsed) secara default saat aplikasi baru dibuka/login
      var hasActiveChild = visibleItems.some(function (it) { return it.id === activeRoute; });
      var isCollapsed = !hasActiveChild;

      html += '<div class="nav-group nav-group--' + escapeHtml(group.id) + (isCollapsed ? ' is-collapsed' : '') + '" data-group-id="' + escapeHtml(group.id) + '">';
      html += '<button type="button" class="nav-group-toggle" aria-expanded="' + (!isCollapsed) + '">';
      html += '<span>' + escapeHtml(group.label) + '</span>';
      html += '<svg class="nav-group-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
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
        var nowCollapsed = !groupEl.classList.contains('is-collapsed');
        groupEl.classList.toggle('is-collapsed', nowCollapsed);
        btn.setAttribute('aria-expanded', String(!nowCollapsed));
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

  var SHEETJS_CDN_URLS = [
    'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
  ];

  var MAMMOTH_CDN_URLS = [
    'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js',
    'https://unpkg.com/mammoth@1.8.0/mammoth.browser.min.js'
  ];

  function loadMammoth() {
    if (window.mammoth) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var tryNext = function (idx) {
        if (idx >= MAMMOTH_CDN_URLS.length) {
          reject(new Error('Pustaka pembaca Word (.docx) tidak dapat dimuat karena sedang offline atau CDN diblokir. Gunakan file PDF / Foto atau sambungkan internet.'));
          return;
        }
        var sc = document.createElement('script');
        sc.src = MAMMOTH_CDN_URLS[idx];
        sc.async = true;
        sc.onload = function () { if (window.mammoth) resolve(); else tryNext(idx + 1); };
        sc.onerror = function () { tryNext(idx + 1); };
        document.head.appendChild(sc);
      };
      tryNext(0);
    });
  }

  /**
   * Mempersiapkan file undangan (PDF, Foto JPG/PNG, atau Word .docx) untuk endpoint AI backend.
   * - PDF / Foto: membaca base64
   * - Word (.docx): mengekstrak teks bersih di browser menggunakan mammoth.browser.min.js
   */
  async function prepareInvitationFileForAi(file) {
    if (!file) throw new Error('Pilih file undangan terlebih dahulu.');
    var name = String(file.name || '').toLowerCase();
    var mime = String(file.type || '').toLowerCase();
    var isDocx = /\.docx$/.test(name) || mime.indexOf('wordprocessingml.document') !== -1;
    var isOldDoc = /\.doc$/.test(name) && !isDocx;

    if (isOldDoc) {
      throw new Error('Format Word lama (.doc) belum didukung langsung. Simpan ulang sebagai .docx atau PDF lalu coba lagi.');
    }

    if (file.size > 6 * 1024 * 1024) {
      throw new Error('Ukuran file maksimal 6 MB.');
    }

    if (isDocx) {
      if (!navigator.onLine && !window.mammoth) {
        throw new Error('Sedang offline: pustaka mammoth.js untuk membaca file Word (.docx) tidak tersedia. Gunakan file PDF / Foto atau hubungkan internet.');
      }
      await loadMammoth();
      var buf = await file.arrayBuffer();
      var extracted = await window.mammoth.extractRawText({ arrayBuffer: buf });
      var cleanText = String((extracted && extracted.value) || '').trim();
      if (!cleanText) {
        throw new Error('Tidak ditemukan teks yang dapat dibaca di dalam file Word (.docx).');
      }
      return { kind: 'docx', fileName: file.name, textContent: cleanText };
    }

    var dataUrl = await new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || '')); };
      reader.onerror = function () { reject(new Error('Gagal membaca file undangan.')); };
      reader.readAsDataURL(file);
    });

    return {
      kind: 'binary',
      fileName: file.name,
      mimeType: mime || (/\.pdf$/.test(name) ? 'application/pdf' : 'image/jpeg'),
      fileBase64: dataUrl
    };
  }

  function loadSheetJs() {
    if (window.XLSX) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var tryNext = function (idx) {
        if (idx >= SHEETJS_CDN_URLS.length) {
          reject(new Error('Gagal memuat pustaka SheetJS dari CDN. Periksa koneksi internet Anda.'));
          return;
        }
        var sc = document.createElement('script');
        sc.src = SHEETJS_CDN_URLS[idx];
        sc.async = true;
        sc.onload = function () { if (window.XLSX) resolve(); else tryNext(idx + 1); };
        sc.onerror = function () { tryNext(idx + 1); };
        document.head.appendChild(sc);
      };
      tryNext(0);
    });
  }

  async function downloadExcelRows(sheetName, fileName, headers, rowsArray) {
    await loadSheetJs();
    var aoa = [headers].concat(rowsArray || []);
    var ws = window.XLSX.utils.aoa_to_sheet(aoa);
    var wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, sheetName);
    window.XLSX.writeFile(wb, fileName);
  }

  var EXCEL_SCHEMAS = {
    siswa: {
      sheetName: 'Master_Siswa',
      headers: [
        'nis', 'nisn', 'nik', 'nama_lengkap', 'jk', 'tempat_lahir', 'tanggal_lahir',
        'agama', 'alamat', 'no_hp', 'kelas_nama', 'status', 'asal_sekolah', 'tanggal_diterima',
        'ayah_nama', 'ayah_nik', 'ayah_tahun_lahir', 'ayah_pendidikan', 'ayah_pekerjaan', 'ayah_penghasilan',
        'ibu_nama', 'ibu_nik', 'ibu_tahun_lahir', 'ibu_pendidikan', 'ibu_pekerjaan', 'ibu_penghasilan',
        'wali_nama', 'wali_nik', 'wali_tahun_lahir', 'wali_pendidikan', 'wali_pekerjaan', 'wali_penghasilan'
      ],
      sampleRow: [
        '2026001', '0123456789', '1207010101130001', 'Contoh Nama Siswa', 'L', 'Silagalaga', '2013-01-15',
        'Islam', 'Jl. Pendidikan No. 1 Silagalaga', '081234567890', 'VII-A', 'Aktif', 'SDN 001 Silagalaga', '2026-07-14',
        'Contoh Nama Ayah', '', '1980', 'SMA', 'Petani', '2000000',
        'Contoh Nama Ibu', '', '1983', 'SMA', 'Ibu Rumah Tangga', '0',
        '', '', '', '', '', ''
      ]
    },
    gtk: {
      sheetName: 'Master_GTK',
      headers: [
        'nama_lengkap', 'nip', 'nuptk', 'nik', 'jk', 'tempat_lahir', 'tanggal_lahir',
        'status_kepegawaian', 'jenis_ptk', 'mapel_ampu', 'pangkat_golongan', 'tmt_pangkat',
        'mkg_tahun', 'mkg_bulan', 'gaji_pokok_terakhir', 'tmt_kgb_terakhir',
        'jabatan_tugas_tambahan', 'tugas_tambahan_2', 'beban_jam_mengajar',
        'kualifikasi_pendidikan', 'jurusan', 'status_serdik', 'no_hp', 'email'
      ],
      sampleRow: [
        'Contoh Guru, S.Pd', '198501012010011001', '1234567890123456', '1207010101850001', 'L', 'Medan', '1985-01-01',
        'PNS', 'Guru Mapel', 'Matematika', 'Penata / III-c', '2022-04-01',
        '12', '4', '3500000', '2024-04-01',
        'Wali Kelas VII-A', 'Pembina OSIS', '24',
        'S1', 'Pendidikan Matematika', 'Sudah PPG', '081234567891', 'contoh.guru@guru.smp.belajar.id'
      ]
    }
  };

  return {
    MENU_GROUPS: MENU_GROUPS,
    EXCEL_SCHEMAS: EXCEL_SCHEMAS,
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
    renderErrorState: renderErrorState,
    loadSheetJs: loadSheetJs,
    loadMammoth: loadMammoth,
    prepareInvitationFileForAi: prepareInvitationFileForAi,
    downloadExcelRows: downloadExcelRows
  };
})();
