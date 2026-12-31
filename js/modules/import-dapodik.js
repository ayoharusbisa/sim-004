/**
 * Modul Import Dapodik (SheetJS Lazy-Load, Deteksi Header 1-10, Column Mapping, Preset, Batch 30 Baris) - Fase 2A.
 */
window.SIM004_IMPORT_DAPODIK = (function () {
  var UI = window.SIM004_UI;
  var SHEETJS_URLS = [
    'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
  ];
  var BATCH_SIZE = 30;

  var FIELD_DEFS = {
    siswa: [
      { key: 'nama_lengkap', label: 'Nama Lengkap Siswa (Wajib)', required: true, hints: ['nama peserta didik', 'nama lengkap', 'nama siswa', 'nama'] },
      { key: 'nis', label: 'NIS / NIPD', hints: ['nipd', 'nis'] },
      { key: 'nisn', label: 'NISN', hints: ['nisn'] },
      { key: 'nik', label: 'NIK Siswa', hints: ['nik'] },
      { key: 'jk', label: 'Jenis Kelamin (L/P)', hints: ['jk', 'jenis kelamin', 'l/p'] },
      { key: 'tempat_lahir', label: 'Tempat Lahir', hints: ['tempat lahir'] },
      { key: 'tanggal_lahir', label: 'Tanggal Lahir', hints: ['tanggal lahir', 'tgl lahir'] },
      { key: 'agama', label: 'Agama', hints: ['agama'] },
      { key: 'alamat', label: 'Alamat', hints: ['alamat'] },
      { key: 'no_hp', label: 'No. HP Siswa', hints: ['hp', 'no hp', 'telepon'] },
      { key: 'kelas_nama', label: 'Rombel / Kelas Saat Ini', hints: ['rombel saat ini', 'rombel', 'kelas'] },
      { key: 'asal_sekolah', label: 'Asal Sekolah (SD/MI)', hints: ['sekolah asal', 'asal sekolah'] },
      { key: 'tanggal_diterima', label: 'Tanggal Masuk / Diterima', hints: ['tanggal masuk', 'tanggal diterima'] },
      { key: 'ayah_nama', label: 'Ayah: Nama', groupHint: 'ayah', hints: ['nama'] },
      { key: 'ayah_nik', label: 'Ayah: NIK', groupHint: 'ayah', hints: ['nik'] },
      { key: 'ayah_tahun_lahir', label: 'Ayah: Tahun Lahir', groupHint: 'ayah', hints: ['tahun lahir'] },
      { key: 'ayah_pendidikan', label: 'Ayah: Pendidikan', groupHint: 'ayah', hints: ['pendidikan'] },
      { key: 'ayah_pekerjaan', label: 'Ayah: Pekerjaan', groupHint: 'ayah', hints: ['pekerjaan'] },
      { key: 'ayah_penghasilan', label: 'Ayah: Penghasilan', groupHint: 'ayah', hints: ['penghasilan'] },
      { key: 'ibu_nama', label: 'Ibu: Nama', groupHint: 'ibu', hints: ['nama'] },
      { key: 'ibu_nik', label: 'Ibu: NIK', groupHint: 'ibu', hints: ['nik'] },
      { key: 'ibu_tahun_lahir', label: 'Ibu: Tahun Lahir', groupHint: 'ibu', hints: ['tahun lahir'] },
      { key: 'ibu_pendidikan', label: 'Ibu: Pendidikan', groupHint: 'ibu', hints: ['pendidikan'] },
      { key: 'ibu_pekerjaan', label: 'Ibu: Pekerjaan', groupHint: 'ibu', hints: ['pekerjaan'] },
      { key: 'ibu_penghasilan', label: 'Ibu: Penghasilan', groupHint: 'ibu', hints: ['penghasilan'] },
      { key: 'wali_nama', label: 'Wali: Nama', groupHint: 'wali', hints: ['nama'] },
      { key: 'wali_nik', label: 'Wali: NIK', groupHint: 'wali', hints: ['nik'] },
      { key: 'wali_tahun_lahir', label: 'Wali: Tahun Lahir', groupHint: 'wali', hints: ['tahun lahir'] },
      { key: 'wali_pendidikan', label: 'Wali: Pendidikan', groupHint: 'wali', hints: ['pendidikan'] },
      { key: 'wali_pekerjaan', label: 'Wali: Pekerjaan', groupHint: 'wali', hints: ['pekerjaan'] },
      { key: 'wali_penghasilan', label: 'Wali: Penghasilan', groupHint: 'wali', hints: ['penghasilan'] }
    ],
    gtk: [
      { key: 'nama_lengkap', label: 'Nama Lengkap GTK (Wajib)', required: true, hints: ['nama ptk', 'nama lengkap', 'nama gtk', 'nama'] },
      { key: 'nip', label: 'NIP / NIPPPK', hints: ['nip/nipppk', 'nipppk', 'nip'] },
      { key: 'nuptk', label: 'NUPTK', hints: ['nomor nuptk', 'nuptk'] },
      { key: 'nik', label: 'NIK', hints: ['nik'] },
      { key: 'jk', label: 'Jenis Kelamin (L/P)', hints: ['jenis kelamin', 'jk', 'l/p'] },
      { key: 'tempat_lahir', label: 'Tempat Lahir', hints: ['tempat lahir'] },
      { key: 'tanggal_lahir', label: 'Tanggal Lahir', hints: ['tanggal lahir', 'tgl lahir'] },
      { key: 'status_kepegawaian', label: 'Status Kepegawaian (PNS/PPPK/Non ASN)', hints: ['status kepegawaian', 'kepegawaian'] },
      { key: 'jenis_ptk', label: 'Jabatan / Jenis PTK', hints: ['jabatan', 'jenis ptk'] },
      { key: 'kualifikasi_pendidikan', label: 'Kualifikasi Pendidikan', hints: ['kualifikasi pendidikan', 'kualifikasi', 'pendidikan'] },
      { key: 'jurusan', label: 'Jurusan', hints: ['jurusan', 'prodi'] },
      { key: 'mapel_ampu', label: 'Pembagian Tugas / Mapel Diampu', hints: ['pembagian tugas', 'mapel', 'mata pelajaran', 'bidang studi', 'mengajar'] },
      { key: 'pangkat_golongan', label: 'Pangkat / Golongan', hints: ['pangkat/golongan', 'pangkat', 'golongan'] },
      { key: 'tmt_pangkat', label: 'TMT Pangkat', hints: ['tmt pangkat'] },
      { key: 'mkg_tahun', label: 'MKG (Tahun)', hints: ['mkg tahun', 'masa kerja tahun'] },
      { key: 'mkg_bulan', label: 'MKG (Bulan)', hints: ['mkg bulan', 'masa kerja bulan'] },
      { key: 'gaji_pokok_terakhir', label: 'Gaji Pokok Terakhir', hints: ['gaji pokok', 'gaji'] },
      { key: 'tmt_kgb_terakhir', label: 'TMT KGB Terakhir', hints: ['tmt kgb', 'kgb'] },
      { key: 'jabatan_tugas_tambahan', label: 'Tugas Tambahan 1', hints: ['tugas tambahan 1', 'tugas tambahan', 'jabatan_tugas_tambahan'] },
      { key: 'tugas_tambahan_2', label: 'Tugas Tambahan 2', hints: ['tugas tambahan 2', 'tugas_tambahan_2'] },
      { key: 'beban_jam_mengajar', label: 'Jumlah Jam Pelajaran (JP)', hints: ['jumlah jam pelajaran', 'jam mengajar', 'total jjm', 'jjm', 'beban jam'] },
      { key: 'status_serdik', label: 'Status Serdik / PPG', hints: ['status serdik', 'serdik', 'ppg'] },
      { key: 'no_hp', label: 'No. HP Aktif', hints: ['nomor hp aktif', 'no_hp', 'no hp', 'hp', 'telepon'] },
      { key: 'email', label: 'Akun Belajar.id / Email', hints: ['akun belajar.id', 'belajar.id', 'email', 'surel'] }
    ]
  };

  var state = {
    tab: 'siswa',
    xlsxReady: false,
    xlsxError: '',
    workbook: null,
    fileName: '',
    sheetName: '',
    sheetNames: [],
    rawGrid: [],
    headerRow: 1, // 1-indexed
    columns: [],
    mapping: {},
    duplicateMode: 'skip',
    importing: false,
    progressPct: 0,
    progressText: '',
    report: null
  };

  function colIndexToLetter(idx) {
    var s = '';
    var n = idx + 1;
    while (n > 0) {
      var mod = (n - 1) % 26;
      s = String.fromCharCode(65 + mod) + s;
      n = Math.floor((n - mod) / 26);
    }
    return s;
  }

  function loadSheetJs() {
    if (window.XLSX) {
      state.xlsxReady = true;
      state.xlsxError = '';
      return Promise.resolve();
    }
    return new Promise(function (resolve, reject) {
      var tryLoad = function (idx) {
        if (idx >= SHEETJS_URLS.length) {
          reject(new Error('Gagal memuat pustaka SheetJS (XLSX) dari CDN. Periksa koneksi internet Anda.'));
          return;
        }
        var sc = document.createElement('script');
        sc.src = SHEETJS_URLS[idx];
        sc.async = true;
        sc.onload = function () {
          if (window.XLSX) {
            state.xlsxReady = true;
            state.xlsxError = '';
            resolve();
          } else {
            tryLoad(idx + 1);
          }
        };
        sc.onerror = function () {
          tryLoad(idx + 1);
        };
        document.head.appendChild(sc);
      };
      tryLoad(0);
    });
  }

  function extractGridWithMerges(ws) {
    var grid = window.XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
    var merges = ws['!merges'] || [];
    for (var i = 0; i < merges.length; i++) {
      var m = merges[i];
      if (!grid[m.s.r]) continue;
      var val = grid[m.s.r][m.s.c];
      if (val === undefined || val === '') continue;
      // Sebarkan hanya untuk baris header (15 baris teratas) agar merged header Dapodik/Dinas terbaca penuh
      if (m.s.r < 15) {
        for (var r = m.s.r; r <= Math.min(m.e.r, 14); r++) {
          if (!grid[r]) grid[r] = [];
          for (var c = m.s.c; c <= m.e.c; c++) {
            if (!grid[r][c]) grid[r][c] = val;
          }
        }
      }
    }
    return grid;
  }

  function detectBestHeaderRow(grid, tab) {
    var keywords = tab === 'siswa'
      ? ['nama', 'nisn', 'nipd', 'nik', 'jk', 'tempat lahir', 'tanggal lahir', 'rombel', 'agama']
      : ['nama ptk', 'nama', 'nip', 'nuptk', 'nik', 'jenis kelamin', 'jk', 'jabatan', 'status kepegawaian', 'tempat lahir', 'pembagian tugas', 'status serdik'];

    var bestRow = 1;
    var bestScore = -1;
    var limit = Math.min(grid.length, 15);

    for (var r = 0; r < limit; r++) {
      var row = grid[r] || [];
      var score = 0;
      var nonEmpty = 0;
      for (var c = 0; c < row.length; c++) {
        var cell = String(row[c] || '').trim().toLowerCase();
        if (!cell) continue;
        nonEmpty++;
        for (var k = 0; k < keywords.length; k++) {
          if (cell === keywords[k] || cell.indexOf(keywords[k]) !== -1) {
            score += 5;
            break;
          }
        }
      }
      score += Math.min(nonEmpty, 20);
      if (score > bestScore) {
        bestScore = score;
        bestRow = r + 1;
      }
    }
    return bestRow;
  }

  function buildColumnsAndGuessMapping() {
    var grid = state.rawGrid;
    var hIdx = Math.max(0, state.headerRow - 1);
    var headerArr = grid[hIdx] || [];
    var parentArr = hIdx > 0 ? (grid[hIdx - 1] || []) : [];

    // Cari baris data pertama yang punya isi sebagai contoh nilai
    var sampleArr = [];
    for (var r = hIdx + 1; r < Math.min(grid.length, hIdx + 15); r++) {
      var candidate = grid[r] || [];
      var hasVal = candidate.some(function (v) { return String(v || '').trim() !== ''; });
      if (hasVal) {
        sampleArr = candidate;
        break;
      }
    }

    var maxCols = Math.max(headerArr.length, parentArr.length, sampleArr.length);
    var cols = [];
    for (var c = 0; c < maxCols; c++) {
      var hLabel = String(headerArr[c] || '').trim();
      var pLabel = String(parentArr[c] || '').trim();
      var sample = String(sampleArr[c] || '').trim();
      if (!hLabel && !sample) continue;

      var letter = colIndexToLetter(c);
      var combined = hLabel || ('Kolom ' + letter);
      if (pLabel && pLabel.toLowerCase() !== hLabel.toLowerCase() && /ayah|ibu|wali|orang tua/i.test(pLabel)) {
        combined = pLabel + ' > ' + combined;
      }
      cols.push({
        index: c,
        letter: letter,
        header: hLabel,
        group: pLabel,
        uniqueLabel: '[' + letter + ' / #' + (c + 1) + '] ' + combined,
        searchKey: (pLabel + ' ' + hLabel).toLowerCase(),
        sample: sample
      });
    }

    state.columns = cols;
    state.mapping = autoGuessMapping(cols, state.tab);
  }

  function autoGuessMapping(cols, tab) {
    var defs = FIELD_DEFS[tab] || [];
    var map = {};
    var usedCols = {};

    defs.forEach(function (def) {
      var bestCol = '';
      var bestScore = 0;

      for (var i = 0; i < cols.length; i++) {
        var col = cols[i];
        if (usedCols[col.index]) continue;

        var hLower = col.header.toLowerCase();
        var gLower = col.group.toLowerCase();
        var isOrtuGroup = /ayah|ibu|wali/.test(gLower) || /ayah|ibu|wali/.test(hLower);

        if (def.groupHint) {
          var matchesGroup = gLower.indexOf(def.groupHint) !== -1 || hLower.indexOf(def.groupHint) !== -1;
          if (!matchesGroup) continue;
        } else if (isOrtuGroup && tab === 'siswa') {
          continue;
        }

        var score = 0;
        for (var h = 0; h < def.hints.length; h++) {
          var hint = def.hints[h];
          if (hLower === hint) {
            score = Math.max(score, 100);
          } else if (def.groupHint && hLower.indexOf(hint) !== -1) {
            score = Math.max(score, 85);
          } else if (hLower.indexOf(hint) !== -1) {
            score = Math.max(score, 70);
          }
        }

        if (score > bestScore) {
          bestScore = score;
          bestCol = String(col.index);
        }
      }

      if (bestCol !== '') {
        map[def.key] = bestCol;
        usedCols[bestCol] = true;
      } else {
        map[def.key] = '';
      }
    });

    return map;
  }

  function buildMappedRows() {
    var grid = state.rawGrid;
    var startIdx = state.headerRow; // 0-indexed first data row
    var map = state.mapping;
    var seenKeys = {};
    var results = [];

    function cellAt(row, fieldKey) {
      var idxStr = map[fieldKey];
      if (idxStr === undefined || idxStr === '') return '';
      var idx = Number(idxStr);
      if (isNaN(idx) || !row || row[idx] === undefined) return '';
      return String(row[idx]).trim();
    }

    for (var r = startIdx; r < grid.length; r++) {
      var row = grid[r] || [];
      var hasAny = row.some(function (v) { return String(v || '').trim() !== ''; });
      if (!hasAny) continue;

      var sourceRow = r + 1;
      var payload = { _sourceRow: sourceRow };
      var status = 'valid';
      var note = '';

      if (state.tab === 'siswa') {
        payload.nama_lengkap = cellAt(row, 'nama_lengkap');
        payload.nis = cellAt(row, 'nis');
        payload.nisn = cellAt(row, 'nisn');
        payload.nik = cellAt(row, 'nik');
        payload.jk = cellAt(row, 'jk');
        payload.tempat_lahir = cellAt(row, 'tempat_lahir');
        payload.tanggal_lahir = cellAt(row, 'tanggal_lahir');
        payload.agama = cellAt(row, 'agama');
        payload.alamat = cellAt(row, 'alamat');
        payload.no_hp = cellAt(row, 'no_hp');
        payload.kelas_nama = cellAt(row, 'kelas_nama');
        payload.asal_sekolah = cellAt(row, 'asal_sekolah');
        payload.tanggal_diterima = cellAt(row, 'tanggal_diterima');
        payload.orangTua = {
          Ayah: {
            nama: cellAt(row, 'ayah_nama'),
            nik: cellAt(row, 'ayah_nik'),
            tahun_lahir: cellAt(row, 'ayah_tahun_lahir'),
            pendidikan: cellAt(row, 'ayah_pendidikan'),
            pekerjaan: cellAt(row, 'ayah_pekerjaan'),
            penghasilan: cellAt(row, 'ayah_penghasilan')
          },
          Ibu: {
            nama: cellAt(row, 'ibu_nama'),
            nik: cellAt(row, 'ibu_nik'),
            tahun_lahir: cellAt(row, 'ibu_tahun_lahir'),
            pendidikan: cellAt(row, 'ibu_pendidikan'),
            pekerjaan: cellAt(row, 'ibu_pekerjaan'),
            penghasilan: cellAt(row, 'ibu_penghasilan')
          },
          Wali: {
            nama: cellAt(row, 'wali_nama'),
            nik: cellAt(row, 'wali_nik'),
            tahun_lahir: cellAt(row, 'wali_tahun_lahir'),
            pendidikan: cellAt(row, 'wali_pendidikan'),
            pekerjaan: cellAt(row, 'wali_pekerjaan'),
            penghasilan: cellAt(row, 'wali_penghasilan')
          }
        };

        if (!payload.nama_lengkap) {
          status = 'error';
          note = 'Nama siswa kosong';
        } else {
          var dupKey = payload.nisn ? ('nisn:' + payload.nisn) : ('nama:' + payload.nama_lengkap.toLowerCase());
          if (seenKeys[dupKey]) {
            status = 'duplicate';
            note = 'Duplikat dalam berkas';
          }
          seenKeys[dupKey] = true;
        }
      } else {
        var gtkKeys = [
          'nama_lengkap', 'nip', 'nuptk', 'nik', 'jk', 'tempat_lahir', 'tanggal_lahir',
          'status_kepegawaian', 'jenis_ptk', 'mapel_ampu', 'pangkat_golongan', 'tmt_pangkat',
          'mkg_tahun', 'mkg_bulan', 'gaji_pokok_terakhir', 'tmt_kgb_terakhir',
          'jabatan_tugas_tambahan', 'beban_jam_mengajar', 'no_hp', 'email',
          'kualifikasi_pendidikan', 'jurusan', 'tugas_tambahan_2', 'status_serdik'
        ];
        gtkKeys.forEach(function (k) { payload[k] = cellAt(row, k); });

        if (!payload.nama_lengkap) {
          status = 'error';
          note = 'Nama GTK kosong';
        } else {
          var gKey = payload.nuptk ? ('nuptk:' + payload.nuptk)
            : (payload.nip ? ('nip:' + payload.nip) : ('nama:' + payload.nama_lengkap.toLowerCase()));
          if (seenKeys[gKey]) {
            status = 'duplicate';
            note = 'Duplikat dalam berkas';
          }
          seenKeys[gKey] = true;
        }
      }

      results.push({ payload: payload, status: status, note: note });
    }

    return results;
  }

  function presetKey() {
    return 'sim004_dapodik_preset_' + state.tab;
  }

  async function mount(container) {
    render(container);
    if (!state.xlsxReady) {
      try {
        await loadSheetJs();
        render(container);
      } catch (err) {
        state.xlsxError = err.message;
        render(container);
      }
    }
  }

  function render(container) {
    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Import Dapodik</h1><p class="page-desc">Impor massal Peserta Didik (+ Ayah/Ibu/Wali) dan PTK/GTK dari ekspor Excel Dapodik dengan pemetaan kolom fleksibel.</p></div>';
    html += '<div>';
    if (state.xlsxReady) {
      html += '<span class="status-pill status-ok">SheetJS Siap</span>';
    } else if (state.xlsxError) {
      html += '<span class="status-pill status-danger">SheetJS Gagal Dimuat</span>';
    } else {
      html += '<span class="status-pill status-warn">Memuat SheetJS...</span>';
    }
    html += '</div></div>';

    if (state.xlsxError) {
      html += '<div class="inline-alert inline-alert-danger">' + UI.escapeHtml(state.xlsxError) + '</div>';
    }

    // 2 Tab Impor + Tombol Borongan Template & Edit Massal
    html += '<div class="card-header">';
    html += '<div class="tab-bar" role="tablist" style="border-bottom:none;padding-bottom:0;">';
    html += '<button type="button" class="tab-btn' + (state.tab === 'siswa' ? ' is-active' : '') + '" data-imp-tab="siswa" role="tab" aria-selected="' + (state.tab === 'siswa') + '">Peserta Didik (+ Ayah/Ibu/Wali)</button>';
    html += '<button type="button" class="tab-btn' + (state.tab === 'gtk' ? ' is-active' : '') + '" data-imp-tab="gtk" role="tab" aria-selected="' + (state.tab === 'gtk') + '">PTK / GTK</button>';
    html += '</div>';
    html += '<div class="row-actions">';
    html += '<button id="imp-dl-tpl" type="button" class="btn btn-secondary btn-sm">Unduh Template Excel (.xlsx)</button>';
    html += '<button id="imp-export-edit" type="button" class="btn btn-secondary btn-sm">Ekspor Excel untuk Edit Massal (.xlsx)</button>';
    html += '</div></div>';

    // Langkah 1: Unggah Excel & Pilih Baris Header
    html += '<section class="card stack-md">';
    html += '<h2>1. Pilih Berkas Excel Dapodik & Baris Header</h2>';
    html += '<div class="dropzone-box">';
    html += '<div class="field"><label for="imp-file">Berkas Excel (.xlsx / .xls / .csv)</label>';
    html += '<input id="imp-file" type="file" accept=".xlsx,.xls,.csv"' + (!state.xlsxReady || state.importing ? ' disabled' : '') + '></div>';
    if (state.fileName) {
      html += '<div class="field-hint">Berkas aktif: <strong>' + UI.escapeHtml(state.fileName) + '</strong> (' + state.rawGrid.length + ' baris terbaca)</div>';
    }
    html += '</div>';

    if (state.workbook) {
      html += '<div class="filter-bar">';
      html += '<div class="field"><label for="imp-sheet">Pilih Sheet Workbook</label><select id="imp-sheet">';
      state.sheetNames.forEach(function (sn) {
        html += '<option value="' + UI.escapeHtml(sn) + '"' + (sn === state.sheetName ? ' selected' : '') + '>' + UI.escapeHtml(sn) + '</option>';
      });
      html += '</select></div>';
      html += '<div class="field"><label for="imp-header-row">Baris Header Judul Kolom (1-15)</label><select id="imp-header-row">';
      for (var hr = 1; hr <= 15; hr++) {
        html += '<option value="' + hr + '"' + (state.headerRow === hr ? ' selected' : '') + '>Baris ' + hr + '</option>';
      }
      html += '</select><span class="field-hint">Otomatis dideteksi dari baris 1-15 (termasuk format Dinas baris 11).</span></div>';
      html += '</div>';
    }
    html += '</section>';

    // Langkah 2: Column Mapping
    if (state.workbook && state.columns.length > 0) {
      var defs = FIELD_DEFS[state.tab] || [];
      html += '<section class="card stack-md">';
      html += '<div class="card-header"><div><h2>2. Pemetaan Kolom (Column Mapping)</h2>';
      html += '<p class="field-hint">Periksa kecocokan kolom Excel dengan field SIM-004, termasuk kolom kembar Nama milik Siswa/Ayah/Ibu/Wali.</p></div>';
      html += '<div class="row-actions">';
      if (state.tab === 'gtk') {
        html += '<button id="imp-preset-dinas-smp" type="button" class="btn btn-primary btn-sm">Format Data Individu Guru (Baris 11)</button>';
      }
      html += '<button id="imp-save-preset" type="button" class="btn btn-secondary btn-sm">Simpan Preset</button>';
      html += '<button id="imp-load-preset" type="button" class="btn btn-secondary btn-sm">Muat Preset</button>';
      html += '<button id="imp-auto-map" type="button" class="btn btn-ghost btn-sm">Deteksi Ulang</button>';
      html += '</div></div>';

      html += '<div class="mapping-grid">';
      defs.forEach(function (def) {
        var selectedIdx = state.mapping[def.key] !== undefined ? state.mapping[def.key] : '';
        var selectedCol = state.columns.find(function (c) { return String(c.index) === String(selectedIdx); });
        html += '<div class="mapping-item">';
        html += '<div class="field"><label for="map-' + def.key + '">' + UI.escapeHtml(def.label) + '</label>';
        html += '<select id="map-' + def.key + '" data-map-key="' + def.key + '">';
        html += '<option value="">-- Abaikan --</option>';
        state.columns.forEach(function (col) {
          var sel = String(col.index) === String(selectedIdx) ? ' selected' : '';
          html += '<option value="' + col.index + '"' + sel + '>' + UI.escapeHtml(col.uniqueLabel) + '</option>';
        });
        html += '</select></div>';
        html += '<div class="mapping-sample">Contoh baris 1: <strong>' + UI.escapeHtml(selectedCol && selectedCol.sample ? selectedCol.sample : '-') + '</strong></div>';
        html += '</div>';
      });
      html += '</div>';
      html += '</section>';

      // Langkah 3: Pratinjau & Validasi
      var mappedRows = buildMappedRows();
      var validCount = 0;
      var dupCount = 0;
      var errCount = 0;
      mappedRows.forEach(function (r) {
        if (r.status === 'valid') validCount++;
        else if (r.status === 'duplicate') dupCount++;
        else errCount++;
      });

      html += '<section class="card stack-md">';
      html += '<div class="card-header"><h2>3. Pratinjau Data & Eksekusi Impor</h2>';
      html += '<div class="row-actions">';
      html += '<span class="status-pill status-ok">Valid: ' + validCount + '</span>';
      html += '<span class="status-pill status-warn">Duplikat File: ' + dupCount + '</span>';
      html += '<span class="status-pill status-danger">Error: ' + errCount + '</span>';
      html += '</div></div>';

      html += '<div class="table-wrap"><table class="data-table">';
      if (state.tab === 'siswa') {
        html += '<thead><tr><th>Baris</th><th>Status</th><th>Nama Siswa</th><th>NISN</th><th>L/P</th><th>Kelas</th><th>Ayah / Ibu</th></tr></thead><tbody>';
        mappedRows.slice(0, 30).forEach(function (r) {
          var p = r.payload;
          var badge = r.status === 'valid'
            ? '<span class="status-pill status-ok">Valid</span>'
            : (r.status === 'duplicate'
              ? '<span class="status-pill status-warn">Duplikat</span>'
              : '<span class="status-pill status-danger">Error</span>');
          html += '<tr>';
          html += '<td class="tabular">' + p._sourceRow + '</td>';
          html += '<td>' + badge + (r.note ? '<div class="field-hint">' + UI.escapeHtml(r.note) + '</div>' : '') + '</td>';
          html += '<td>' + UI.escapeHtml(p.nama_lengkap || '-') + '</td>';
          html += '<td class="mono">' + UI.escapeHtml(p.nisn || '-') + '</td>';
          html += '<td>' + UI.escapeHtml(p.jk || '-') + '</td>';
          html += '<td>' + UI.escapeHtml(p.kelas_nama || '-') + '</td>';
          html += '<td>' + UI.escapeHtml((p.orangTua.Ayah.nama || '-') + ' / ' + (p.orangTua.Ibu.nama || '-')) + '</td>';
          html += '</tr>';
        });
      } else {
        html += '<thead><tr><th>Baris</th><th>Status</th><th>Nama GTK</th><th>NIP / NUPTK</th><th>Kepegawaian</th><th>Jenis PTK</th><th>Pangkat/Gol</th></tr></thead><tbody>';
        mappedRows.slice(0, 30).forEach(function (r) {
          var p = r.payload;
          var badge = r.status === 'valid'
            ? '<span class="status-pill status-ok">Valid</span>'
            : (r.status === 'duplicate'
              ? '<span class="status-pill status-warn">Duplikat</span>'
              : '<span class="status-pill status-danger">Error</span>');
          html += '<tr>';
          html += '<td class="tabular">' + p._sourceRow + '</td>';
          html += '<td>' + badge + (r.note ? '<div class="field-hint">' + UI.escapeHtml(r.note) + '</div>' : '') + '</td>';
          html += '<td>' + UI.escapeHtml(p.nama_lengkap || '-') + '</td>';
          html += '<td class="mono">' + UI.escapeHtml((p.nip || '-') + ' / ' + (p.nuptk || '-')) + '</td>';
          html += '<td>' + UI.escapeHtml(p.status_kepegawaian || '-') + '</td>';
          html += '<td>' + UI.escapeHtml(p.jenis_ptk || '-') + '</td>';
          html += '<td>' + UI.escapeHtml(p.pangkat_golongan || '-') + '</td>';
          html += '</tr>';
        });
      }
      html += '</tbody></table></div>';
      if (mappedRows.length > 30) {
        html += '<p class="field-hint">Menampilkan 30 baris pertama dari total ' + mappedRows.length + ' baris.</p>';
      }

      // Kontrol Eksekusi Batch
      html += '<div class="filter-bar">';
      html += '<div class="field"><label for="imp-dup-mode">Perilaku Data Duplikat di Database</label><select id="imp-dup-mode"' + (state.importing ? ' disabled' : '') + '>';
      html += '<option value="skip"' + (state.duplicateMode === 'skip' ? ' selected' : '') + '>Lewati (skip) data yang sudah terdaftar</option>';
      html += '<option value="update"' + (state.duplicateMode === 'update' ? ' selected' : '') + '>Perbarui (update) data lama berdasarkan NISN/NUPTK/NIP/Nama</option>';
      html += '</select></div>';
      html += '<div><button id="imp-run-btn" type="button" class="btn btn-primary"' + (state.importing || mappedRows.length === 0 ? ' disabled' : '') + '>' +
        (state.importing ? 'Mengimpor Data...' : 'Mulai Impor (' + mappedRows.length + ' Baris)') + '</button></div>';
      html += '</div>';

      if (state.importing || state.progressPct > 0) {
        html += '<div class="stack-sm">';
        html += '<div class="field-hint">' + UI.escapeHtml(state.progressText) + ' (' + state.progressPct + '%)</div>';
        html += '<div class="progress-track"><div class="progress-fill" style="width:' + state.progressPct + '%;"></div></div>';
        html += '</div>';
      }

      if (state.report) {
        html += '<div class="inline-alert inline-alert-ok stack-sm">';
        html += '<strong>Laporan Hasil Impor Selesai:</strong>';
        html += '<div>Ditambahkan: <strong class="tabular">' + state.report.inserted + '</strong> | Diperbarui: <strong class="tabular">' + state.report.updated + '</strong> | Dilewati: <strong class="tabular">' + state.report.skipped + '</strong> | Error: <strong class="tabular">' + state.report.errors.length + '</strong></div>';
        if (state.report.errors.length > 0) {
          html += '<div class="field-hint">Catatan error: ' + UI.escapeHtml(state.report.errors.slice(0, 10).join('; ')) + '</div>';
        }
        html += '</div>';
      }

      html += '</section>';
    }

    html += '</div>';
    container.innerHTML = html;
    bindEvents(container);
  }

  function bindEvents(container) {
    container.querySelectorAll('[data-imp-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (state.importing) return;
        var nextTab = btn.getAttribute('data-imp-tab');
        if (nextTab === state.tab) return;
        state.tab = nextTab;
        state.workbook = null;
        state.fileName = '';
        state.rawGrid = [];
        state.columns = [];
        state.mapping = {};
        state.progressPct = 0;
        state.progressText = '';
        state.report = null;
        render(container);
      });
    });

    var fileInput = container.querySelector('#imp-file');
    if (fileInput) {
      fileInput.addEventListener('change', function () {
        var file = fileInput.files && fileInput.files[0];
        if (!file || !window.XLSX) return;
        var reader = new FileReader();
        reader.onload = function (ev) {
          try {
            var data = new Uint8Array(ev.target.result);
            var wb = window.XLSX.read(data, { type: 'array' });
            state.workbook = wb;
            state.fileName = file.name;
            state.sheetNames = wb.SheetNames || [];
            var preferredSheet = state.sheetNames.find(function (n) { return String(n).trim().toUpperCase() === 'SMP'; });
            state.sheetName = (state.tab === 'gtk' && preferredSheet) ? preferredSheet : (state.sheetNames[0] || '');
            state.rawGrid = extractGridWithMerges(wb.Sheets[state.sheetName]);
            state.headerRow = detectBestHeaderRow(state.rawGrid, state.tab);
            state.report = null;
            state.progressPct = 0;
            buildColumnsAndGuessMapping();
            render(container);
            UI.showToast('Berkas Excel dibaca (sheet "' + state.sheetName + '", header baris ' + state.headerRow + ').', 'ok');
          } catch (err) {
            UI.showToast('Gagal membaca berkas Excel: ' + (err.message || 'format tidak dikenali'), 'danger');
          }
        };
        reader.readAsArrayBuffer(file);
      });
    }

    var sheetSelect = container.querySelector('#imp-sheet');
    if (sheetSelect) {
      sheetSelect.addEventListener('change', function () {
        state.sheetName = sheetSelect.value;
        state.rawGrid = extractGridWithMerges(state.workbook.Sheets[state.sheetName]);
        state.headerRow = detectBestHeaderRow(state.rawGrid, state.tab);
        buildColumnsAndGuessMapping();
        render(container);
      });
    }

    var headerRowSelect = container.querySelector('#imp-header-row');
    if (headerRowSelect) {
      headerRowSelect.addEventListener('change', function () {
        state.headerRow = Number(headerRowSelect.value) || 1;
        buildColumnsAndGuessMapping();
        render(container);
      });
    }

    container.querySelectorAll('[data-map-key]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        state.mapping[sel.getAttribute('data-map-key')] = sel.value;
        render(container);
      });
    });

    var dlTplBtn = container.querySelector('#imp-dl-tpl');
    if (dlTplBtn) {
      dlTplBtn.addEventListener('click', async function () {
        dlTplBtn.disabled = true;
        try {
          var sch = UI.EXCEL_SCHEMAS[state.tab];
          var fname = state.tab === 'siswa' ? 'Template_Siswa_SIM004.xlsx' : 'Template_GTK_SIM004.xlsx';
          await UI.downloadExcelRows(sch.sheetName, fname, sch.headers, [sch.sampleRow]);
          UI.showToast('Template Excel ' + fname + ' berhasil diunduh.', 'ok');
        } catch (err) {
          UI.showToast(err.message || 'Gagal mengunduh template.', 'danger');
        } finally {
          dlTplBtn.disabled = false;
        }
      });
    }

    var exportEditBtn = container.querySelector('#imp-export-edit');
    if (exportEditBtn) {
      exportEditBtn.addEventListener('click', async function () {
        exportEditBtn.disabled = true;
        exportEditBtn.textContent = 'Menyiapkan Ekspor...';
        try {
          var sch = UI.EXCEL_SCHEMAS[state.tab];
          var rows = [];
          if (state.tab === 'gtk') {
            var gRes = await window.SIM004_API.post('bisd.gtk.list', {});
            var gItems = (gRes && gRes.items) || [];
            rows = gItems.map(function (g) {
              return sch.headers.map(function (h) { return g[h] !== undefined && g[h] !== null ? String(g[h]) : ''; });
            });
          } else {
            var sRes = await Promise.all([
              window.SIM004_API.post('bisd.siswa.list', {}),
              window.SIM004_API.post('bisd.ortu.list', {})
            ]);
            var sItems = (sRes[0] && sRes[0].items) || [];
            var kItems = (sRes[0] && sRes[0].kelas) || [];
            var oItems = (sRes[1] && sRes[1].items) || [];
            var kMap = {};
            kItems.forEach(function (k) { kMap[k.id] = k.nama_kelas; });
            var oMap = {};
            oItems.forEach(function (o) { oMap[o.id_siswa + '|' + o.hubungan] = o; });
            rows = sItems.map(function (s) {
              var ay = oMap[s.id + '|Ayah'] || {};
              var ib = oMap[s.id + '|Ibu'] || {};
              var wl = oMap[s.id + '|Wali'] || {};
              var flat = Object.assign({}, s, {
                kelas_nama: kMap[s.id_kelas_aktif] || '',
                ayah_nama: ay.nama || '', ayah_nik: ay.nik || '', ayah_tahun_lahir: ay.tahun_lahir || '', ayah_pendidikan: ay.pendidikan || '', ayah_pekerjaan: ay.pekerjaan || '', ayah_penghasilan: ay.penghasilan || '',
                ibu_nama: ib.nama || '', ibu_nik: ib.nik || '', ibu_tahun_lahir: ib.tahun_lahir || '', ibu_pendidikan: ib.pendidikan || '', ibu_pekerjaan: ib.pekerjaan || '', ibu_penghasilan: ib.penghasilan || '',
                wali_nama: wl.nama || '', wali_nik: wl.nik || '', wali_tahun_lahir: wl.tahun_lahir || '', wali_pendidikan: wl.pendidikan || '', wali_pekerjaan: wl.pekerjaan || '', wali_penghasilan: wl.penghasilan || ''
              });
              return sch.headers.map(function (h) { return flat[h] !== undefined && flat[h] !== null ? String(flat[h]) : ''; });
            });
          }
          var fname = 'Export_Edit_Massal_' + state.tab.toUpperCase() + '_' + new Date().toISOString().slice(0, 10) + '.xlsx';
          await UI.downloadExcelRows(sch.sheetName, fname, sch.headers, rows);
          UI.showToast('Berhasil mengekspor ' + rows.length + ' baris ke ' + fname + '.', 'ok');
        } catch (err) {
          UI.showToast(err.message || 'Gagal mengekspor data untuk edit massal.', 'danger');
        } finally {
          exportEditBtn.disabled = false;
          exportEditBtn.textContent = 'Ekspor Excel untuk Edit Massal (.xlsx)';
        }
      });
    }

    var presetDinasBtn = container.querySelector('#imp-preset-dinas-smp');
    if (presetDinasBtn) {
      presetDinasBtn.addEventListener('click', function () {
        if (!state.workbook) return;
        var smpSheet = state.sheetNames.find(function (n) { return String(n).trim().toUpperCase() === 'SMP'; });
        if (smpSheet && state.sheetName !== smpSheet) {
          state.sheetName = smpSheet;
          state.rawGrid = extractGridWithMerges(state.workbook.Sheets[smpSheet]);
        }
        state.headerRow = 11;
        buildColumnsAndGuessMapping();

        // Pemetaan eksak Format Data Individu Guru Dinas (Baris 11)
        var dinasExact = {
          nama_lengkap: ['nama ptk'],
          status_kepegawaian: ['status kepegawaian'],
          nip: ['nip/nipppk (tanpa spasi)', 'nip/nipppk', 'nip'],
          jk: ['jenis kelamin'],
          tempat_lahir: ['tempat lahir'],
          tanggal_lahir: ['tanggal lahir'],
          pangkat_golongan: ['pangkat/golongan'],
          nuptk: ['nomor nuptk', 'nuptk'],
          kualifikasi_pendidikan: ['kualifikasi pendidikan'],
          jurusan: ['jurusan'],
          jenis_ptk: ['jabatan'],
          mapel_ampu: ['pembagian tugas'],
          jabatan_tugas_tambahan: ['tugas tambahan 1'],
          tugas_tambahan_2: ['tugas tambahan 2'],
          beban_jam_mengajar: ['jumlah jam pelajaran (jp) yang diampu', 'jumlah jam pelajaran'],
          email: ['akun belajar.id'],
          status_serdik: ['status serdik'],
          no_hp: ['nomor hp aktif']
        };

        Object.keys(dinasExact).forEach(function (fieldKey) {
          var targets = dinasExact[fieldKey];
          for (var c = 0; c < state.columns.length; c++) {
            var hNorm = state.columns[c].header.toLowerCase().replace(/\s+/g, ' ').trim();
            var matched = targets.some(function (t) { return hNorm === t || hNorm.indexOf(t) !== -1; });
            if (matched) {
              state.mapping[fieldKey] = String(state.columns[c].index);
              break;
            }
          }
        });

        render(container);
        UI.showToast('Preset Format Data Individu Guru (Baris 11) diterapkan pada sheet "' + state.sheetName + '".', 'ok');
      });
    }

    var savePresetBtn = container.querySelector('#imp-save-preset');
    if (savePresetBtn) {
      savePresetBtn.addEventListener('click', function () {
        try {
          localStorage.setItem(presetKey(), JSON.stringify({
            headerRow: state.headerRow,
            mapping: state.mapping
          }));
          UI.showToast('Preset pemetaan kolom berhasil disimpan di perangkat ini.', 'ok');
        } catch (e) {
          UI.showToast('Gagal menyimpan preset ke localStorage.', 'danger');
        }
      });
    }

    var loadPresetBtn = container.querySelector('#imp-load-preset');
    if (loadPresetBtn) {
      loadPresetBtn.addEventListener('click', function () {
        try {
          var raw = localStorage.getItem(presetKey());
          if (!raw) {
            UI.showToast('Belum ada preset pemetaan tersimpan untuk tab ini.', 'warn');
            return;
          }
          var parsed = JSON.parse(raw);
          if (parsed.headerRow) {
            state.headerRow = Number(parsed.headerRow);
            buildColumnsAndGuessMapping();
          }
          if (parsed.mapping) {
            state.mapping = Object.assign({}, state.mapping, parsed.mapping);
          }
          render(container);
          UI.showToast('Preset pemetaan kolom berhasil dimuat.', 'ok');
        } catch (e) {
          UI.showToast('Gagal memuat preset pemetaan.', 'danger');
        }
      });
    }

    var autoMapBtn = container.querySelector('#imp-auto-map');
    if (autoMapBtn) {
      autoMapBtn.addEventListener('click', function () {
        buildColumnsAndGuessMapping();
        render(container);
        UI.showToast('Pemetaan kolom dideteksi ulang otomatis.', 'ok');
      });
    }

    var dupModeSelect = container.querySelector('#imp-dup-mode');
    if (dupModeSelect) {
      dupModeSelect.addEventListener('change', function () {
        state.duplicateMode = dupModeSelect.value;
      });
    }

    var runBtn = container.querySelector('#imp-run-btn');
    if (runBtn) {
      runBtn.addEventListener('click', async function () {
        if (!state.mapping.nama_lengkap) {
          UI.showToast('Kolom Nama Lengkap wajib dipetakan terlebih dahulu.', 'danger');
          return;
        }
        var mapped = buildMappedRows().map(function (r) { return r.payload; });
        if (mapped.length === 0) {
          UI.showToast('Tidak ada baris data yang siap diimpor.', 'warn');
          return;
        }

        state.importing = true;
        state.report = null;
        state.progressPct = 0;
        var totalBatches = Math.ceil(mapped.length / BATCH_SIZE);
        var totals = { inserted: 0, updated: 0, skipped: 0, errors: [] };
        var endpoint = state.tab === 'siswa' ? 'bisd.importSiswaBatch' : 'bisd.importGtkBatch';

        for (var b = 0; b < totalBatches; b++) {
          var slice = mapped.slice(b * BATCH_SIZE, (b + 1) * BATCH_SIZE);
          state.progressText = 'Mengirim batch ' + (b + 1) + ' dari ' + totalBatches + ' (' + slice.length + ' baris)...';
          state.progressPct = Math.round((b / totalBatches) * 100);
          render(container);

          try {
            var res = await window.SIM004_API.post(endpoint, {
              rows: slice,
              duplicateMode: state.duplicateMode
            });
            totals.inserted += Number(res.inserted || 0);
            totals.updated += Number(res.updated || 0);
            totals.skipped += Number(res.skipped || 0);
            if (Array.isArray(res.errors)) {
              totals.errors = totals.errors.concat(res.errors);
            }
          } catch (err) {
            totals.errors.push('Batch ' + (b + 1) + ': ' + (err.message || 'gagal dikirim'));
          }
        }

        state.importing = false;
        state.progressPct = 100;
        state.progressText = 'Proses impor selesai (' + totalBatches + ' batch).';
        state.report = totals;
        render(container);
        UI.showToast('Impor selesai: +' + totals.inserted + ' baru, ' + totals.updated + ' diperbarui, ' + totals.skipped + ' dilewati.', 'ok');
      });
    }
  }

  return { mount: mount };
})();
