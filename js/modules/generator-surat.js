/**
 * Modul Generator Surat Keluar Hibrida (Paket B1 + Paket C1):
 * - 12 Template Bawaan (termasuk TPL-DINAS, TPL-SK-TUGAS, TPL-SK-SPMB, TPL-SK-UMUM)
 * - Dua gaya kepala surat: KIRI_ATAS & TENGAH
 * - Blok "Dasar :" + tombol "Tarik dari Surat Masuk"
 * - Pemilih Kalender otomatis untuk Hari/Tanggal dinas Bahasa Indonesia
 * - 3 SK berlapis Lampiran (auto-tarik GTK, PPDB/Kelas VII, manual / Excel via SheetJS)
 */
window.SIM004_GENERATOR_SURAT = (function () {
  var UI = window.SIM004_UI;
  var HARI_INDO = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var BULAN_INDO = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  var state = {
    templates: [],
    gtk: [],
    siswa: [],
    kelas: [],
    ppdb: [],
    suratMasuk: [],
    bankConfig: { nama_bank: 'Bank Sumut', nomor_rekening_bos: '' },
    kopConfig: null,
    aiFileName: '',
    aiFileObj: null,
    aiLoading: false,
    aiMessage: '',
    aiMessageType: '',
    selectedTemplateId: '',
    tanggalSurat: '',
    kodeKlasifikasi: '800',
    nomorPreview: '',
    modeTtd: 'TTD_DIGITAL',
    sifat: 'Biasa',
    lampiran: '-',
    perihal: '',
    tujuan: '',
    alamatTujuan: 'Tempat',
    dasar: '',
    isiSurat: '',
    kegiatan: '',
    tglMulai: '',
    tglSelesai: '',
    waktu: '08.00 WIB s.d. Selesai',
    tempat: '',
    acara: '',
    selectedGtkIds: {},
    piketRows: [{ hari_peran: 'Senin', nama_petugas: '', keterangan: '' }],
    // State khusus SK
    skTentang: '',
    skMenimbang: '',
    skMengingat:
      '1. Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;\n' +
      '2. Peraturan Pemerintah Nomor 4 Tahun 2022 tentang Standar Nasional Pendidikan;\n' +
      '3. Peraturan Menteri Pendidikan, Kebudayaan, Riset, dan Teknologi yang berlaku.',
    skDiktum1: 'Menetapkan hal-hal sebagaimana tercantum dalam lampiran keputusan ini.',
    skDiktum2: 'Segala biaya yang timbul akibat pelaksanaan keputusan ini dibebankan pada anggaran yang sesuai.',
    skDiktum3: 'Apabila terdapat kekeliruan dalam keputusan ini akan diadakan perbaikan sebagaimana mestinya.',
    skDiktum4: 'Keputusan ini berlaku sejak tanggal ditetapkan.',
    skGtkRows: [],
    skSpmbRows: [],
    skSpmbSource: 'PPDB',
    skCustomTitle: 'DAFTAR LAMPIRAN KEPUTUSAN KEPALA SEKOLAH',
    skCustomHeaders: ['No', 'Nama', 'NIP / Identitas', 'Jabatan / Peran', 'Keterangan'],
    skCustomRows: [{ checked: true, cells: ['1', '', '', '', ''] }],
    smSearch: '',
    lastResult: null,
    submitting: false,
    isBendahara: false
  };

  function sanitizePangkat(pangkat, statusKepegawaian) {
    var st = String(statusKepegawaian || '').trim();
    var pg = String(pangkat || '').trim();
    if (/non[\s\-]?asn|honorer/i.test(st)) return '-';
    if (!pg || pg === '-' || /non[\s\-]?asn|honorer/i.test(pg)) return '-';
    return pg;
  }

  function parseIsoDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function formatIndoDate(iso) {
    var d = parseIsoDate(iso);
    if (!d) return '';
    return d.getDate() + ' ' + BULAN_INDO[d.getMonth()] + ' ' + d.getFullYear();
  }

  function formatRangeHariTanggal(mulaiIso, selesaiIso) {
    var d1 = parseIsoDate(mulaiIso);
    if (!d1) return '';
    var d2 = parseIsoDate(selesaiIso);
    var h1 = HARI_INDO[d1.getDay()];
    if (!d2 || d2.getTime() <= d1.getTime()) {
      return h1 + ', ' + d1.getDate() + ' ' + BULAN_INDO[d1.getMonth()] + ' ' + d1.getFullYear();
    }
    var h2 = HARI_INDO[d2.getDay()];
    if (d1.getMonth() === d2.getMonth() && d1.getFullYear() === d2.getFullYear()) {
      return h1 + ' s.d. ' + h2 + ', ' + d1.getDate() + ' s.d. ' + d2.getDate() + ' ' + BULAN_INDO[d1.getMonth()] + ' ' + d1.getFullYear();
    }
    return h1 + ' s.d. ' + h2 + ', ' +
      d1.getDate() + ' ' + BULAN_INDO[d1.getMonth()] + ' ' + d1.getFullYear() + ' s.d. ' +
      d2.getDate() + ' ' + BULAN_INDO[d2.getMonth()] + ' ' + d2.getFullYear();
  }

  function isSkTemplate(tpl) {
    if (!tpl) return false;
    var code = String(tpl.kode_template || '').toUpperCase();
    return code.indexOf('TPL-SK-') === 0 ||
      ['MULTI_GTK_SK', 'MULTI_SPMB_SK', 'MULTI_CUSTOM_SK'].indexOf(String(tpl.sumber_data || '')) !== -1;
  }

  function buildDefaultSkGtkRows() {
    return state.gtk
      .filter(function (g) { return g.status_aktif !== false; })
      .map(function (g) {
        var t1 = String(g.jabatan_tugas_tambahan || '').trim();
        var t2 = String(g.tugas_tambahan_2 || '').trim();
        return {
          checked: true,
          id: g.id,
          nama_lengkap: g.nama_lengkap || '',
          nip: g.nip || g.nuptk || '-',
          status_kepegawaian: g.status_kepegawaian || '',
          pangkat_golongan: sanitizePangkat(g.pangkat_golongan, g.status_kepegawaian),
          mapel_ampu: g.mapel_ampu || '-',
          tugas_tambahan: [t1, t2].filter(Boolean).join('; ') || '-',
          beban_jp: g.beban_jam_mengajar || '-'
        };
      });
  }

  function buildSpmbRowsFromPpdb() {
    return state.ppdb
      .filter(function (p) { return String(p.status_seleksi || '').toLowerCase() === 'diterima'; })
      .map(function (p) {
        return {
          checked: true,
          no_daftar_nisn: [p.no_pendaftaran, p.nisn].filter(Boolean).join(' / ') || '-',
          nama_lengkap: p.nama_lengkap || '-',
          jk: p.jk || '-',
          asal_sekolah: p.asal_sekolah || '-',
          jalur_kelas: p.jalur || '-',
          status: p.status_seleksi || 'Diterima'
        };
      });
  }

  function buildSpmbRowsFromSiswaVII() {
    var kelasMap = {};
    state.kelas.forEach(function (k) { kelasMap[k.id] = k; });
    return state.siswa
      .filter(function (s) {
        var k = kelasMap[s.id_kelas_aktif];
        if (!k) return false;
        var t = String(k.tingkat || '').toUpperCase();
        var n = String(k.nama_kelas || '').toUpperCase();
        return t === '7' || t === 'VII' || n.indexOf('VII') === 0 || n.indexOf('7') === 0;
      })
      .map(function (s) {
        var k = kelasMap[s.id_kelas_aktif];
        return {
          checked: true,
          no_daftar_nisn: [s.nis, s.nisn].filter(Boolean).join(' / ') || '-',
          nama_lengkap: s.nama_lengkap || '-',
          jk: s.jk || '-',
          asal_sekolah: s.asal_sekolah || '-',
          jalur_kelas: k ? k.nama_kelas : '-',
          status: s.status || 'Aktif'
        };
      });
  }

  function getSelectedTemplate() {
    return state.templates.find(function (t) { return t.id === state.selectedTemplateId; }) || null;
  }

  function applyTemplateDefaults(tpl) {
    if (!tpl) return;
    state.kodeKlasifikasi = tpl.kode_klasifikasi_default || '800';
    state.modeTtd = tpl.mode_ttd_default || 'TTD_DIGITAL';
    state.perihal = tpl.nama_template || '';
    state.tujuan = tpl.sumber_data === 'BANK' ? ('Pimpinan ' + (state.bankConfig.nama_bank || 'Bank Sumut')) : '';
    state.sifat = 'Biasa';
    state.lampiran = '-';
    if (isSkTemplate(tpl)) {
      state.skTentang = tpl.nama_template || '';
      state.skMenimbang = tpl.isi_body_template || '';
      if (tpl.sumber_data === 'MULTI_GTK_SK') {
        state.skGtkRows = buildDefaultSkGtkRows();
      } else if (tpl.sumber_data === 'MULTI_SPMB_SK') {
        state.skSpmbSource = 'PPDB';
        state.skSpmbRows = buildSpmbRowsFromPpdb();
      } else if (tpl.sumber_data === 'MULTI_CUSTOM_SK') {
        state.skCustomTitle = 'DAFTAR LAMPIRAN KEPUTUSAN KEPALA SEKOLAH';
        state.skCustomHeaders = ['No', 'Nama', 'NIP / Identitas', 'Jabatan / Peran', 'Keterangan'];
        if (state.skCustomRows.length === 0) {
          state.skCustomRows = [{ checked: true, cells: ['1', '', '', '', ''] }];
        }
      }
    }
  }

  function renderSkeleton(container) {
    container.innerHTML =
      '<div class="stack-lg">' +
      '<div class="skeleton" style="width:260px;height:32px;"></div>' +
      '<div class="card"><div class="skeleton" style="width:100%;height:260px;"></div></div>' +
      '</div>';
  }

  async function mount(container, user) {
    renderSkeleton(container);
    var isBendahara = Boolean(user && user.peran === 'bendahara');
    state.isBendahara = isBendahara;
    try {
      var res = await window.SIM004_API.post('persuratan.sk.getFormInit', {});
      var rawTemplates = (res && res.templates) || [];
      state.templates = isBendahara
        ? rawTemplates.filter(function (t) { return String(t.kategori || '') === 'Keuangan'; })
        : rawTemplates;
      state.gtk = (res && res.gtk) || [];
      state.siswa = (res && res.siswa) || [];
      state.kelas = (res && res.kelas) || [];
      state.ppdb = (res && res.ppdb) || [];
      state.suratMasuk = (res && res.suratMasuk) || [];
      state.bankConfig = (res && res.bankConfig) || { nama_bank: 'Bank Sumut', nomor_rekening_bos: '' };
      state.kopConfig = (res && res.kopConfig) || null;
      state.tanggalSurat = (res && res.today) || new Date().toISOString().slice(0, 10);
      if (!state.tglMulai) state.tglMulai = state.tanggalSurat;

      var stillValid = state.templates.some(function (t) { return t.id === state.selectedTemplateId; });
      if (state.templates.length > 0 && !stillValid) {
        state.selectedTemplateId = state.templates[0].id;
        applyTemplateDefaults(state.templates[0]);
      } else if (state.templates.length > 0 && stillValid) {
        var cur = getSelectedTemplate();
        if (cur && cur.sumber_data === 'MULTI_GTK_SK' && state.skGtkRows.length === 0) {
          state.skGtkRows = buildDefaultSkGtkRows();
        }
      }
      state.nomorPreview = (res && res.nextNomor && res.nextNomor.nomor_surat_lengkap) || '';
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Generator Surat Keluar',
        err.message || 'Tidak dapat memuat template dan data master.',
        function () { mount(container, user); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function renderDasarField(label) {
    var html = '<div class="field">';
    html += '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">';
    html += '<label for="gen-dasar">' + UI.escapeHtml(label || 'Dasar Surat (opsional, bisa multi-poin)') + '</label>';
    if (!state.isBendahara) {
      html += '<button id="gen-pick-sm-btn" type="button" class="btn btn-secondary btn-sm">Tarik dari Surat Masuk</button>';
    }
    html += '</div>';
    html += '<textarea id="gen-dasar" rows="2" placeholder="Contoh: Surat Dinas Pendidikan Nomor ... tanggal ... tentang ...">' + UI.escapeHtml(state.dasar) + '</textarea>';
    html += '</div>';
    return html;
  }

  function renderCalendarRangeFields() {
    var formatted = formatRangeHariTanggal(state.tglMulai, state.tglSelesai);
    var html = '<div class="form-grid-2">';
    html += '<div class="field"><label for="gen-tgl-mulai">Tanggal Pelaksanaan (Mulai)</label><input id="gen-tgl-mulai" type="date" value="' + UI.escapeHtml(state.tglMulai) + '"></div>';
    html += '<div class="field"><label for="gen-tgl-selesai">Tanggal Selesai (Opsional jika multi-hari)</label><input id="gen-tgl-selesai" type="date" value="' + UI.escapeHtml(state.tglSelesai) + '"></div>';
    html += '</div>';
    html += '<div class="field"><label>Hasil Teks Hari / Tanggal Otomatis</label><input id="gen-ht-preview" type="text" readonly value="' + UI.escapeHtml(formatted) + '" class="mono" style="background:var(--bg-subtle);"></div>';
    return html;
  }

  function render(container) {
    var tpl = getSelectedTemplate();
    var srcType = tpl ? tpl.sumber_data : 'MANUAL';
    var gayaKepala = tpl ? (tpl.gaya_kepala || 'TENGAH') : 'TENGAH';
    var skMode = isSkTemplate(tpl);
    var isBank = srcType === 'BANK';
    var isDinas = srcType === 'DINAS';

    var html = '<div class="form-container stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Generator Surat Keluar</h1><p class="page-desc">' +
      (state.isBendahara
        ? 'Mode Bendahara: penerbitan surat kategori Keuangan (Permohonan Rekening Koran & Cek/Bilyet Giro Bank).'
        : 'Format resmi SMPN.004-SL dengan Kop Surat Resmi, titik dua lurus tegak, anti-bold menular, dan 3 template SK berlampiran.') +
      '</p></div>';
    html += '<div class="row-actions">' +
      '<span class="status-pill status-info">' + UI.escapeHtml('Kepala: ' + gayaKepala) + '</span>' +
      (state.isBendahara ? '<span class="status-pill status-ok">Khusus Keuangan</span>' : '') +
      '<button id="gen-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button></div>';
    html += '</div>';

    if (state.lastResult) {
      html += '<div class="inline-alert inline-alert-ok stack-sm">';
      html += '<div><strong>Surat Berhasil Diterbitkan:</strong> <span class="mono">' + UI.escapeHtml(state.lastResult.nomor_surat_lengkap) + '</span> (' + UI.escapeHtml(state.lastResult.mode_ttd) + ')</div>';
      html += '<div class="row-actions">';
      html += '<button id="gen-dl-pdf" type="button" class="btn btn-primary btn-sm" data-fid="' + UI.escapeHtml(state.lastResult.file_id_pdf) + '">Unduh PDF (' + UI.escapeHtml(state.lastResult.file_name) + ')</button>';
      if (state.lastResult.file_url_pdf) {
        html += '<a href="' + UI.escapeHtml(state.lastResult.file_url_pdf) + '" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Buka di Drive</a>';
      }
      html += '</div></div>';
    }

    html += '<form id="gen-form" class="stack-lg" novalidate>';

    // Banner AI Baca Surat Undangan / Nota Dinas (PDF / Foto / Word .docx)
    html += '<div class="ai-invite-banner">';
    html += '<div class="ai-invite-inner">';
    html += '  <div class="ai-invite-info">';
    html += '    <span class="ai-invite-badge">Gemini 2.5 Flash Vision AI</span>';
    html += '    <h3 class="ai-invite-title">Punya Surat Undangan / Nota Dinas?</h3>';
    html += '    <p class="ai-invite-desc">Unggah PDF, foto kamera, atau Word (.docx). AI otomatis mengisi Dasar Surat, Nomor/Tanggal Rujukan, Tujuan, Perihal, Jadwal, dan menyarankan draf redaksi isi/jawaban surat.</p>';
    html += '  </div>';
    html += '  <div class="ai-invite-actions">';
    html += '    <input type="file" id="gen-ai-file" accept=".pdf,.jpg,.jpeg,.png,.webp,.docx,application/pdf,image/*,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden>';
    html += '    <button type="button" id="gen-ai-pick-btn" class="ai-invite-pick-btn"><span>' + UI.escapeHtml(state.aiFileName || 'Pilih File Undangan (PDF / Foto / Word)') + '</span></button>';
    html += '    <button type="button" id="gen-ai-run-btn" class="ai-invite-run-btn"' + ((!state.aiFileObj || state.aiLoading) ? ' disabled' : '') + '>' + (state.aiLoading ? 'Membaca AI...' : 'Baca dengan AI') + '</button>';
    html += '  </div>';
    html += '</div>';
    html += '<div id="gen-ai-loading" class="ai-invite-loading"' + (state.aiLoading ? '' : ' hidden') + '><span>Sedang menganalisis dokumen undangan dengan Gemini AI...</span></div>';
    if (state.aiMessage) {
      html += '<div id="gen-ai-feedback" class="ai-invite-feedback ' + (state.aiMessageType === 'error' ? 'is-error' : (state.aiMessageType === 'ok' ? 'is-ok' : '')) + '">' + UI.escapeHtml(state.aiMessage) + '</div>';
    }
    html += '</div>';

    // Bagian 1: Pilihan Template & Penomoran Terpadu
    html += '<section class="card stack-md">';
    html += '<h2>1. Template Surat & Penomoran Otomatis</h2>';
    html += '<div class="form-grid-2">';
    html += '<div class="field"><label for="gen-tpl">Jenis / Template Surat</label><select id="gen-tpl" name="id_template">';
    state.templates.forEach(function (t) {
      html += '<option value="' + UI.escapeHtml(t.id) + '"' + (t.id === state.selectedTemplateId ? ' selected' : '') + '>' +
        UI.escapeHtml('[' + t.kode_template + '] ' + t.nama_template + ' (' + t.kategori + ')') + '</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label for="gen-tgl">Tanggal Surat</label><input id="gen-tgl" name="tanggal_surat" type="date" value="' + UI.escapeHtml(state.tanggalSurat) + '"></div>';
    html += '<div class="field"><label for="gen-kode">Kode Klasifikasi</label><input id="gen-kode" name="kode_klasifikasi" type="text" value="' + UI.escapeHtml(state.kodeKlasifikasi) + '"></div>';
    html += '<div class="field"><label for="gen-nomor">Nomor Surat Otomatis (dapat diedit manual)</label><input id="gen-nomor" name="manual_nomor_lengkap" type="text" class="mono" value="' + UI.escapeHtml(state.nomorPreview) + '"></div>';
    html += '<div class="field"><label for="gen-perihal">' + (skMode ? 'Perihal / Judul Ringkas SK' : 'Perihal / Hal Surat') + '</label><input id="gen-perihal" name="perihal" type="text" value="' + UI.escapeHtml(state.perihal) + '" required></div>';

    if (gayaKepala === 'KIRI_ATAS') {
      html += '<div class="field"><label for="gen-sifat">Sifat Surat</label><select id="gen-sifat" name="sifat">';
      ['Biasa', 'Penting', 'Segera', 'Mendesak', 'Rahasia'].forEach(function (sf) {
        html += '<option value="' + sf + '"' + (state.sifat === sf ? ' selected' : '') + '>' + sf + '</option>';
      });
      html += '</select></div>';
      html += '<div class="field"><label for="gen-lampiran">Lampiran</label><input id="gen-lampiran" name="lampiran" type="text" value="' + UI.escapeHtml(state.lampiran) + '" placeholder="- atau 1 berkas"></div>';
      html += '<div class="field"><label for="gen-tujuan">Tujuan Surat (Yth.)</label><input id="gen-tujuan" name="tujuan" type="text" value="' + UI.escapeHtml(state.tujuan) + '" placeholder="Kepala Dinas / Orang Tua Siswa / Pimpinan Bank"></div>';
      html += '<div class="field"><label for="gen-alamat-tujuan">Alamat Tujuan (di -)</label><input id="gen-alamat-tujuan" name="alamat_tujuan" type="text" value="' + UI.escapeHtml(state.alamatTujuan) + '" placeholder="Tempat"></div>';
    } else if (!skMode) {
      html += '<div class="field"><label for="gen-tujuan">Tujuan / Penerima</label><input id="gen-tujuan" name="tujuan" type="text" value="' + UI.escapeHtml(state.tujuan) + '" placeholder="Pihak / instansi tujuan"></div>';
    }
    html += '</div>';
    html += '</section>';

    // Bagian 2: Isian Data Dinamis
    html += '<section class="card stack-md">';
    html += '<h2>2. Isian Data Surat (' + UI.escapeHtml(srcType) + ')</h2>';

    if (skMode) {
      html += '<div class="field"><label for="gen-sk-tentang">Tentang (Judul Keputusan)</label><input id="gen-sk-tentang" type="text" value="' + UI.escapeHtml(state.skTentang) + '" required></div>';
      html += '<div class="field"><label for="gen-sk-menimbang">Menimbang</label><textarea id="gen-sk-menimbang" rows="3">' + UI.escapeHtml(state.skMenimbang) + '</textarea></div>';
      html += '<div class="field"><label for="gen-sk-mengingat">Mengingat</label><textarea id="gen-sk-mengingat" rows="3">' + UI.escapeHtml(state.skMengingat) + '</textarea></div>';
      html += renderDasarField('Memperhatikan / Dasar (Opsional)');

      html += '<details><summary style="cursor:pointer;font-weight:600;color:var(--text-secondary);">Ubah Diktum KESATU s.d. KEEMPAT (Opsional)</summary>';
      html += '<div class="stack-sm" style="margin-top:10px;">';
      html += '<div class="field"><label for="gen-sk-d1">KESATU</label><input id="gen-sk-d1" type="text" value="' + UI.escapeHtml(state.skDiktum1) + '"></div>';
      html += '<div class="field"><label for="gen-sk-d2">KEDUA</label><input id="gen-sk-d2" type="text" value="' + UI.escapeHtml(state.skDiktum2) + '"></div>';
      html += '<div class="field"><label for="gen-sk-d3">KETIGA</label><input id="gen-sk-d3" type="text" value="' + UI.escapeHtml(state.skDiktum3) + '"></div>';
      html += '<div class="field"><label for="gen-sk-d4">KEEMPAT</label><input id="gen-sk-d4" type="text" value="' + UI.escapeHtml(state.skDiktum4) + '"></div>';
      html += '</div></details>';

      html += '<div class="form-section-title">Lampiran Keputusan (otomatis dibuat halaman baru setelah SK)</div>';

      if (srcType === 'MULTI_GTK_SK') {
        html += '<div class="row-actions">';
        html += '<button id="sk-gtk-reset" type="button" class="btn btn-secondary btn-sm">Muat Ulang Semua Guru Aktif</button>';
        html += '<button id="sk-gtk-all" type="button" class="btn btn-ghost btn-sm">Centang Semua</button>';
        html += '<button id="sk-gtk-none" type="button" class="btn btn-ghost btn-sm">Kosongkan Centang</button>';
        html += '</div>';
        html += '<div class="table-wrap" style="max-height:320px;"><table class="data-table"><thead><tr><th style="width:40px;">✓</th><th>Nama Lengkap</th><th>NIP</th><th>Pangkat/Gol</th><th>Mapel</th><th>Tugas Tambahan</th><th style="width:66px;">JP</th></tr></thead><tbody>';
        state.skGtkRows.forEach(function (r, idx) {
          html += '<tr>';
          html += '<td><input type="checkbox" data-skg-chk="' + idx + '"' + (r.checked ? ' checked' : '') + '></td>';
          html += '<td>' + UI.escapeHtml(r.nama_lengkap) + '</td>';
          html += '<td class="mono">' + UI.escapeHtml(r.nip) + '</td>';
          html += '<td>' + UI.escapeHtml(r.pangkat_golongan) + '</td>';
          html += '<td><input type="text" data-skg-idx="' + idx + '" data-skg-k="mapel_ampu" value="' + UI.escapeHtml(r.mapel_ampu) + '"></td>';
          html += '<td><input type="text" data-skg-idx="' + idx + '" data-skg-k="tugas_tambahan" value="' + UI.escapeHtml(r.tugas_tambahan) + '"></td>';
          html += '<td><input type="text" data-skg-idx="' + idx + '" data-skg-k="beban_jp" value="' + UI.escapeHtml(r.beban_jp) + '"></td>';
          html += '</tr>';
        });
        html += '</tbody></table></div>';
      } else if (srcType === 'MULTI_SPMB_SK') {
        html += '<div class="row-actions">';
        html += '<button id="sk-spmb-ppdb" type="button" class="btn btn-secondary btn-sm">Tarik dari PPDB (Diterima)</button>';
        html += '<button id="sk-spmb-vii" type="button" class="btn btn-secondary btn-sm">Tarik dari Master Siswa (Kelas VII)</button>';
        html += '<span class="field-hint">Sumber aktif: <strong>' + UI.escapeHtml(state.skSpmbSource) + '</strong> (' + state.skSpmbRows.length + ' baris)</span>';
        html += '</div>';
        if (state.skSpmbRows.length === 0) {
          html += '<div class="inline-alert inline-alert-warn">Belum ada data pada sumber <strong>' + UI.escapeHtml(state.skSpmbSource) + '</strong>. Coba tarik dari Master Siswa (Kelas VII) atau isi data PPDB berstatus "Diterima".</div>';
        } else {
          html += '<div class="table-wrap" style="max-height:320px;"><table class="data-table"><thead><tr><th style="width:40px;">✓</th><th>No. Daftar / NISN</th><th>Nama Lengkap</th><th>L/P</th><th>Asal Sekolah</th><th>Jalur / Kelas</th><th>Status</th></tr></thead><tbody>';
          state.skSpmbRows.forEach(function (r, idx) {
            html += '<tr>';
            html += '<td><input type="checkbox" data-sks-chk="' + idx + '"' + (r.checked ? ' checked' : '') + '></td>';
            html += '<td class="mono">' + UI.escapeHtml(r.no_daftar_nisn) + '</td>';
            html += '<td>' + UI.escapeHtml(r.nama_lengkap) + '</td>';
            html += '<td>' + UI.escapeHtml(r.jk) + '</td>';
            html += '<td>' + UI.escapeHtml(r.asal_sekolah) + '</td>';
            html += '<td>' + UI.escapeHtml(r.jalur_kelas) + '</td>';
            html += '<td>' + UI.escapeHtml(r.status) + '</td>';
            html += '</tr>';
          });
          html += '</tbody></table></div>';
        }
      } else {
        // MULTI_CUSTOM_SK
        html += '<div class="field"><label for="sk-custom-title">Judul Tabel Lampiran</label><input id="sk-custom-title" type="text" value="' + UI.escapeHtml(state.skCustomTitle) + '"></div>';
        html += '<div class="row-actions">';
        html += '<button id="sk-custom-add" type="button" class="btn btn-secondary btn-sm">+ Tambah Baris</button>';
        html += '<button id="sk-custom-from-gtk" type="button" class="btn btn-secondary btn-sm">Tarik Semua GTK</button>';
        html += '<button id="sk-custom-from-siswa" type="button" class="btn btn-secondary btn-sm">Tarik Siswa Kelas VII</button>';
        html += '<label class="btn btn-secondary btn-sm" style="cursor:pointer;">Impor Excel (.xlsx)<input id="sk-custom-xlsx" type="file" accept=".xlsx,.xls,.csv" hidden></label>';
        html += '</div>';
        html += '<div class="table-wrap" style="max-height:320px;"><table class="data-table"><thead><tr><th style="width:36px;">✓</th>';
        state.skCustomHeaders.forEach(function (h) {
          html += '<th>' + UI.escapeHtml(h) + '</th>';
        });
        html += '<th style="width:66px;">Aksi</th></tr></thead><tbody>';
        state.skCustomRows.forEach(function (row, rIdx) {
          html += '<tr><td><input type="checkbox" data-skc-chk="' + rIdx + '"' + (row.checked ? ' checked' : '') + '></td>';
          state.skCustomHeaders.forEach(function (_, cIdx) {
            html += '<td><input type="text" data-skc-r="' + rIdx + '" data-skc-c="' + cIdx + '" value="' + UI.escapeHtml((row.cells && row.cells[cIdx]) || '') + '"></td>';
          });
          html += '<td><button type="button" class="btn btn-danger btn-sm" data-skc-del="' + rIdx + '">Hapus</button></td></tr>';
        });
        html += '</tbody></table></div>';
      }
    } else if (isDinas) {
      html += '<div class="field"><label for="gen-isi-surat">Isi Pokok Surat (Undangan / Panggilan / Pemberitahuan)</label><textarea id="gen-isi-surat" rows="4" placeholder="Tuliskan maksud dan isi surat dinas secara jelas...">' + UI.escapeHtml(state.isiSurat) + '</textarea></div>';
      html += '<div class="form-section-title">Blok Jadwal Acara (Opsional — diisi jika Undangan / Panggilan)</div>';
      html += renderCalendarRangeFields();
      html += '<div class="form-grid-2">';
      html += '<div class="field"><label for="gen-wkt">Waktu</label><input id="gen-wkt" type="text" value="' + UI.escapeHtml(state.waktu) + '" placeholder="08.00 WIB s.d. Selesai"></div>';
      html += '<div class="field"><label for="gen-tmp">Tempat</label><input id="gen-tmp" type="text" value="' + UI.escapeHtml(state.tempat) + '" placeholder="Ruang Guru UPT SMP Negeri 004 Silagalaga"></div>';
      html += '</div>';
      html += '<div class="field"><label for="gen-acara">Acara / Keperluan</label><input id="gen-acara" type="text" value="' + UI.escapeHtml(state.acara) + '" placeholder="Rapat Koordinasi / Pembahasan ..."></div>';
    } else if (srcType === 'GTK') {
      html += '<div class="field"><label for="gen-gtk-id">Pilih Guru / GTK (Master GTK)</label><select id="gen-gtk-id" name="id_gtk" required><option value="">-- Pilih GTK --</option>';
      state.gtk.forEach(function (g) {
        var pg = sanitizePangkat(g.pangkat_golongan, g.status_kepegawaian);
        html += '<option value="' + UI.escapeHtml(g.id) + '">' + UI.escapeHtml(g.nama_lengkap + (g.nip ? ' - NIP ' + g.nip : '') + (pg !== '-' ? ' (' + pg + ')' : '')) + '</option>';
      });
      html += '</select></div>';
      html += '<div class="form-grid-2">';
      html += '<div class="field"><label for="gen-f-periode">Periode (misal: Oktober 2027)</label><input id="gen-f-periode" data-gf="PERIODE" type="text"></div>';
      html += '<div class="field"><label for="gen-f-ket">Keterangan Tambahan</label><input id="gen-f-ket" data-gf="KETERANGAN" type="text"></div>';
      html += '</div>';
    } else if (srcType === 'SISWA') {
      html += '<div class="field"><label for="gen-siswa-id">Pilih Siswa (Master Siswa)</label><select id="gen-siswa-id" name="id_siswa" required><option value="">-- Pilih Siswa --</option>';
      state.siswa.forEach(function (s) {
        html += '<option value="' + UI.escapeHtml(s.id) + '">' + UI.escapeHtml(s.nama_lengkap + (s.nisn ? ' - NISN ' + s.nisn : '')) + '</option>';
      });
      html += '</select></div>';
      html += '<div class="field"><label for="gen-f-kep">Keperluan Surat</label><input id="gen-f-kep" data-gf="KEPERLUAN" type="text" placeholder="Contoh: Kelengkapan berkas beasiswa / PIP"></div>';
    } else if (srcType === 'MULTI_GTK') {
      html += renderDasarField('Dasar Penugasan (opsional — bisa tarik dari Surat Masuk)');
      html += '<div class="field"><label>Pilih GTK yang Ditugaskan (bisa lebih dari 1)</label>';
      html += '<div class="table-wrap" style="max-height:220px;"><table class="data-table"><thead><tr><th style="width:40px;">Pilih</th><th>Nama GTK</th><th>NIP</th><th>Pangkat/Gol</th><th>Jabatan</th></tr></thead><tbody>';
      state.gtk.forEach(function (g) {
        var chk = state.selectedGtkIds[g.id] ? ' checked' : '';
        html += '<tr><td><input type="checkbox" data-gen-gtk-cb="' + UI.escapeHtml(g.id) + '"' + chk + '></td><td>' + UI.escapeHtml(g.nama_lengkap) + '</td><td class="mono">' + UI.escapeHtml(g.nip || '-') + '</td><td>' + UI.escapeHtml(sanitizePangkat(g.pangkat_golongan, g.status_kepegawaian)) + '</td><td>' + UI.escapeHtml(g.jenis_ptk || '-') + '</td></tr>';
      });
      html += '</tbody></table></div></div>';
      html += '<div class="field"><label for="gen-keg">Nama Kegiatan / Tugas</label><input id="gen-keg" type="text" value="' + UI.escapeHtml(state.kegiatan) + '" placeholder="Contoh: Mengikuti Rapat MKKS"></div>';
      html += renderCalendarRangeFields();
      html += '<div class="form-grid-2">';
      html += '<div class="field"><label for="gen-wkt">Waktu</label><input id="gen-wkt" type="text" value="' + UI.escapeHtml(state.waktu) + '" placeholder="08.00 WIB s.d. Selesai"></div>';
      html += '<div class="field"><label for="gen-tmp">Tempat</label><input id="gen-tmp" type="text" value="' + UI.escapeHtml(state.tempat) + '" placeholder="Aula Dinas Pendidikan"></div>';
      html += '</div>';
    } else if (srcType === 'MULTI_PIKET') {
      html += '<div class="form-grid-2">';
      html += '<div class="field"><label for="gen-f-kegp">Nama Kegiatan / Piket</label><input id="gen-f-kegp" data-gf="KEGIATAN" type="text" placeholder="Contoh: Piket Harian Guru Semester Genap"></div>';
      html += '<div class="field"><label for="gen-f-perp">Periode</label><input id="gen-f-perp" data-gf="PERIODE" type="text" placeholder="Tahun Pelajaran 2026/2027"></div>';
      html += '</div>';
      html += '<div class="card-header"><span class="field-hint">Baris Tabel Petugas / Piket</span><button id="gen-add-piket" type="button" class="btn btn-secondary btn-sm">+ Tambah Baris</button></div>';
      html += '<div class="table-wrap"><table class="data-table"><thead><tr><th>Hari / Peran</th><th>Nama Petugas</th><th>Keterangan</th><th style="width:70px;">Aksi</th></tr></thead><tbody>';
      state.piketRows.forEach(function (pr, idx) {
        html += '<tr>';
        html += '<td><input type="text" data-pk-idx="' + idx + '" data-pk-k="hari_peran" value="' + UI.escapeHtml(pr.hari_peran) + '" placeholder="Senin / Koordinator"></td>';
        html += '<td><input type="text" list="gen-gtk-datalist" data-pk-idx="' + idx + '" data-pk-k="nama_petugas" value="' + UI.escapeHtml(pr.nama_petugas) + '" placeholder="Ketik atau pilih GTK/Siswa"></td>';
        html += '<td><input type="text" data-pk-idx="' + idx + '" data-pk-k="keterangan" value="' + UI.escapeHtml(pr.keterangan) + '" placeholder="Keterangan"></td>';
        html += '<td><button type="button" class="btn btn-danger btn-sm" data-pk-del="' + idx + '">Hapus</button></td>';
        html += '</tr>';
      });
      html += '</tbody></table></div>';
      html += '<datalist id="gen-gtk-datalist">';
      state.gtk.forEach(function (g) { html += '<option value="' + UI.escapeHtml(g.nama_lengkap) + '">'; });
      state.siswa.forEach(function (s) { html += '<option value="' + UI.escapeHtml(s.nama_lengkap) + '">'; });
      html += '</datalist>';
    } else if (isBank) {
      html += '<div class="inline-alert inline-alert-warn">Khusus Surat Bank (Rekening Koran / Cek & Bilyet Giro): mode default adalah <strong>TTD Basah</strong> dan hanya mencetak <strong>1 blok TTD Kepala Sekolah</strong> (tanpa Bendahara).</div>';
      html += '<div class="form-grid-2">';
      html += '<div class="field"><label for="gen-bank">Nama Bank</label><input id="gen-bank" name="nama_bank" type="text" value="' + UI.escapeHtml(state.bankConfig.nama_bank || 'Bank Sumut') + '"></div>';
      html += '<div class="field"><label for="gen-norek">Nomor Rekening BOS</label><input id="gen-norek" name="nomor_rekening_bos" type="text" class="mono" value="' + UI.escapeHtml(state.bankConfig.nomor_rekening_bos || '') + '" placeholder="Isi di Pengaturan Sekolah atau ketik di sini"></div>';
      html += '<div class="field"><label for="gen-f-perbank">Periode Rekening Koran</label><input id="gen-f-perbank" data-gf="PERIODE_REKENING" type="text" placeholder="Contoh: 1 Januari 2027 s.d. 31 Maret 2027"></div>';
      html += '<div class="field"><label for="gen-f-cek">Jumlah Buku Cek / Bilyet Giro</label><input id="gen-f-cek" data-gf="JUMLAH_BUKU_CEK" type="text" placeholder="Contoh: 1 Buku Cek (25 lembar)"></div>';
      html += '</div>';
      html += '<div class="field"><label for="gen-f-kepbank">Keperluan</label><input id="gen-f-kepbank" data-gf="KEPERLUAN" type="text" value="Pelaporan dan pertanggungjawaban dana BOS"></div>';
    } else {
      html += '<div class="field"><label for="gen-f-manual">Keterangan / Isi Tambahan</label><textarea id="gen-f-manual" data-gf="KETERANGAN" placeholder="Isikan keterangan sesuai placeholder pada template..."></textarea></div>';
    }
    html += '</section>';

    // Bagian 3: Mode TTD & Terbitkan
    html += '<section class="card stack-md">';
    html += '<h2>3. Pengesahan Kepala Sekolah</h2>';
    html += '<div class="field"><label for="gen-mode-ttd">Mode Tanda Tangan</label><select id="gen-mode-ttd" name="mode_ttd">';
    html += '<option value="TTD_DIGITAL"' + (state.modeTtd === 'TTD_DIGITAL' ? ' selected' : '') + '>TTD Digital & Stempel (Kalibrasi Fase 1 + Log Audit)</option>';
    html += '<option value="TTD_BASAH"' + (state.modeTtd === 'TTD_BASAH' ? ' selected' : '') + '>TTD Basah (Ruang Kosong 1 Blok Kepala Sekolah)</option>';
    html += '</select></div>';
    html += '<div id="gen-error" class="inline-alert inline-alert-danger" role="alert" hidden></div>';
    html += '<div class="row-actions">';
    html += '<button id="gen-preview-btn" type="button" class="btn btn-primary"' + (state.submitting ? ' disabled' : '') + '>Terbitkan &amp; Pratinjau Cetak A4</button>';
    html += '<button id="gen-submit-btn" type="submit" class="btn btn-secondary"' + (state.submitting ? ' disabled' : '') + '>' +
      (state.submitting ? 'Menyimpan Arsip PDF...' : 'Simpan Arsip PDF ke Drive') + '</button>';
    html += '</div>';
    html += '</section>';

    html += '</form>';

    // Modal Tarik dari Surat Masuk
    html += '<div id="gen-sm-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="gen-sm-modal-title" hidden>';
    html += '<div class="modal-dialog modal-dialog-lg">';
    html += '<div class="modal-header"><h2 id="gen-sm-modal-title">Tarik Dasar dari Agenda Surat Masuk</h2>';
    html += '<button id="gen-sm-close" type="button" class="btn btn-ghost icon-btn" aria-label="Tutup modal"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>';
    html += '<div class="modal-body stack-md">';
    html += '<div class="field"><label for="gen-sm-search">Cari Surat Masuk</label><input id="gen-sm-search" type="search" value="' + UI.escapeHtml(state.smSearch) + '" placeholder="Pengirim, nomor surat, perihal..."></div>';
    html += '<div id="gen-sm-list-wrap" class="table-wrap" style="max-height:320px;">' + renderSuratMasukPickerRows() + '</div>';
    html += '</div></div></div>';

    html += '</div>';
    container.innerHTML = html;
    bindEvents(container);
  }

  function renderSuratMasukPickerRows() {
    var q = String(state.smSearch || '').toLowerCase();
    var filtered = state.suratMasuk.filter(function (sm) {
      if (!q) return true;
      return (sm.pengirim + ' ' + sm.nomor_surat_asal + ' ' + sm.perihal + ' ' + sm.no_agenda).toLowerCase().indexOf(q) !== -1;
    });
    if (filtered.length === 0) {
      return '<div class="empty-state"><p>Tidak ada surat masuk yang cocok.</p></div>';
    }
    var h = '<table class="data-table"><thead><tr><th>Agenda / Tanggal</th><th>Pengirim & No. Surat</th><th>Perihal</th><th>Aksi</th></tr></thead><tbody>';
    filtered.forEach(function (sm) {
      h += '<tr>';
      h += '<td class="mono">' + UI.escapeHtml(sm.no_agenda || '-') + '<div class="field-hint">' + UI.escapeHtml(sm.tanggal_surat || '-') + '</div></td>';
      h += '<td><strong>' + UI.escapeHtml(sm.pengirim || '-') + '</strong><div class="field-hint mono">' + UI.escapeHtml(sm.nomor_surat_asal || '-') + '</div></td>';
      h += '<td>' + UI.escapeHtml(sm.perihal || '-') + '</td>';
      h += '<td><button type="button" class="btn btn-primary btn-sm" data-sm-pick="' + UI.escapeHtml(sm.id) + '">Gunakan</button></td>';
      h += '</tr>';
    });
    h += '</tbody></table>';
    return h;
  }

  async function refreshNumberPreview(container) {
    try {
      var res = await window.SIM004_API.post('persuratan.sk.previewNomor', {
        kode_klasifikasi: state.kodeKlasifikasi,
        tanggal_surat: state.tanggalSurat
      });
      state.nomorPreview = (res && res.nomor_surat_lengkap) || '';
      var numInput = container.querySelector('#gen-nomor');
      if (numInput) numInput.value = state.nomorPreview;
    } catch (e) {}
  }

  function bindEvents(container) {
    container.querySelector('#gen-refresh-btn').addEventListener('click', function () { mount(container); });

    var dlPdfBtn = container.querySelector('#gen-dl-pdf');
    if (dlPdfBtn) {
      dlPdfBtn.addEventListener('click', async function () {
        dlPdfBtn.disabled = true;
        try {
          var res = await window.SIM004_API.post('persuratan.sk.getPdf', { file_id: dlPdfBtn.getAttribute('data-fid') });
          if (res && res.data_url) {
            var a = document.createElement('a');
            a.href = res.data_url;
            a.download = res.file_name || 'surat_keluar.pdf';
            a.click();
          }
        } catch (err) {
          UI.showToast(err.message || 'Gagal mengunduh PDF.', 'danger');
        } finally {
          dlPdfBtn.disabled = false;
        }
      });
    }

    var tplSelect = container.querySelector('#gen-tpl');
    if (tplSelect) {
      tplSelect.addEventListener('change', function () {
        state.selectedTemplateId = tplSelect.value;
        applyTemplateDefaults(getSelectedTemplate());
        render(container);
        refreshNumberPreview(container);
      });
    }

    var bindVal = function (sel, key) {
      var el = container.querySelector(sel);
      if (el) el.addEventListener('input', function () { state[key] = el.value; });
    };

    var tglInput = container.querySelector('#gen-tgl');
    if (tglInput) {
      tglInput.addEventListener('change', function () {
        state.tanggalSurat = tglInput.value;
        refreshNumberPreview(container);
      });
    }
    var kodeInput = container.querySelector('#gen-kode');
    if (kodeInput) {
      kodeInput.addEventListener('change', function () {
        state.kodeKlasifikasi = kodeInput.value.trim() || '800';
        refreshNumberPreview(container);
      });
    }
    var modeSelect = container.querySelector('#gen-mode-ttd');
    if (modeSelect) modeSelect.addEventListener('change', function () { state.modeTtd = modeSelect.value; });
    var sifatSel = container.querySelector('#gen-sifat');
    if (sifatSel) sifatSel.addEventListener('change', function () { state.sifat = sifatSel.value; });

    bindVal('#gen-perihal', 'perihal');
    bindVal('#gen-lampiran', 'lampiran');
    bindVal('#gen-tujuan', 'tujuan');
    bindVal('#gen-alamat-tujuan', 'alamatTujuan');
    bindVal('#gen-dasar', 'dasar');
    bindVal('#gen-isi-surat', 'isiSurat');
    bindVal('#gen-kegiatan', 'kegiatan');
    bindVal('#gen-keg', 'kegiatan');
    bindVal('#gen-wkt', 'waktu');
    bindVal('#gen-tmp', 'tempat');
    bindVal('#gen-acara', 'acara');
    bindVal('#gen-sk-tentang', 'skTentang');
    bindVal('#gen-sk-menimbang', 'skMenimbang');
    bindVal('#gen-sk-mengingat', 'skMengingat');
    bindVal('#gen-sk-d1', 'skDiktum1');
    bindVal('#gen-sk-d2', 'skDiktum2');
    bindVal('#gen-sk-d3', 'skDiktum3');
    bindVal('#gen-sk-d4', 'skDiktum4');
    bindVal('#sk-custom-title', 'skCustomTitle');

    // Kalender otomatis Hari/Tanggal
    var tglMulaiEl = container.querySelector('#gen-tgl-mulai');
    var tglSelesaiEl = container.querySelector('#gen-tgl-selesai');
    var htPreview = container.querySelector('#gen-ht-preview');
    var syncHt = function () {
      if (htPreview) htPreview.value = formatRangeHariTanggal(state.tglMulai, state.tglSelesai);
    };
    if (tglMulaiEl) tglMulaiEl.addEventListener('change', function () { state.tglMulai = tglMulaiEl.value; syncHt(); });
    if (tglSelesaiEl) tglSelesaiEl.addEventListener('change', function () { state.tglSelesai = tglSelesaiEl.value; syncHt(); });

    // Modal Tarik dari Surat Masuk
    var smModal = container.querySelector('#gen-sm-modal');
    var pickSmBtn = container.querySelector('#gen-pick-sm-btn');
    var closeSmBtn = container.querySelector('#gen-sm-close');
    var smSearch = container.querySelector('#gen-sm-search');
    var smWrap = container.querySelector('#gen-sm-list-wrap');

    var bindSmPickRows = function () {
      if (!smWrap) return;
      smWrap.querySelectorAll('[data-sm-pick]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var smId = btn.getAttribute('data-sm-pick');
          var sm = state.suratMasuk.find(function (x) { return x.id === smId; });
          if (sm) {
            var line = 'Surat ' + (sm.pengirim || '-') +
              (sm.nomor_surat_asal ? (' Nomor ' + sm.nomor_surat_asal) : '') +
              (sm.tanggal_surat ? (' tanggal ' + formatIndoDate(sm.tanggal_surat)) : '') +
              ' perihal ' + (sm.perihal || '-') + ';';
            state.dasar = state.dasar ? (state.dasar.trim() + '\n' + line) : line;
            var dasarEl = container.querySelector('#gen-dasar');
            if (dasarEl) dasarEl.value = state.dasar;
            UI.showToast('Redaksi dasar surat ditambahkan dari Surat Masuk.', 'ok');
          }
          if (smModal) smModal.hidden = true;
        });
      });
    };

    if (pickSmBtn && smModal) {
      pickSmBtn.addEventListener('click', function () { smModal.hidden = false; bindSmPickRows(); });
    }
    if (closeSmBtn && smModal) closeSmBtn.addEventListener('click', function () { smModal.hidden = true; });
    if (smModal) smModal.addEventListener('click', function (e) { if (e.target === smModal) smModal.hidden = true; });
    if (smSearch && smWrap) {
      smSearch.addEventListener('input', function () {
        state.smSearch = smSearch.value;
        smWrap.innerHTML = renderSuratMasukPickerRows();
        bindSmPickRows();
      });
    }

    // MULTI_GTK checkbox
    container.querySelectorAll('[data-gen-gtk-cb]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var id = cb.getAttribute('data-gen-gtk-cb');
        if (cb.checked) state.selectedGtkIds[id] = true;
        else delete state.selectedGtkIds[id];
      });
    });

    // MULTI_PIKET
    var addPiketBtn = container.querySelector('#gen-add-piket');
    if (addPiketBtn) {
      addPiketBtn.addEventListener('click', function () {
        state.piketRows.push({ hari_peran: '', nama_petugas: '', keterangan: '' });
        render(container);
      });
    }
    container.querySelectorAll('[data-pk-idx]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var idx = Number(inp.getAttribute('data-pk-idx'));
        var key = inp.getAttribute('data-pk-k');
        if (state.piketRows[idx]) state.piketRows[idx][key] = inp.value;
      });
    });
    container.querySelectorAll('[data-pk-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(btn.getAttribute('data-pk-del'));
        if (state.piketRows.length > 1) { state.piketRows.splice(idx, 1); render(container); }
      });
    });

    // SK Pembagian Tugas Mengajar
    var skGtkReset = container.querySelector('#sk-gtk-reset');
    var skGtkAll = container.querySelector('#sk-gtk-all');
    var skGtkNone = container.querySelector('#sk-gtk-none');
    if (skGtkReset) skGtkReset.addEventListener('click', function () { state.skGtkRows = buildDefaultSkGtkRows(); render(container); });
    if (skGtkAll) skGtkAll.addEventListener('click', function () { state.skGtkRows.forEach(function (r) { r.checked = true; }); render(container); });
    if (skGtkNone) skGtkNone.addEventListener('click', function () { state.skGtkRows.forEach(function (r) { r.checked = false; }); render(container); });
    container.querySelectorAll('[data-skg-chk]').forEach(function (cb) {
      cb.addEventListener('change', function () { state.skGtkRows[Number(cb.getAttribute('data-skg-chk'))].checked = cb.checked; });
    });
    container.querySelectorAll('[data-skg-idx]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var idx = Number(inp.getAttribute('data-skg-idx'));
        var key = inp.getAttribute('data-skg-k');
        if (state.skGtkRows[idx]) state.skGtkRows[idx][key] = inp.value;
      });
    });

    // SK SPMB
    var skPpdbBtn = container.querySelector('#sk-spmb-ppdb');
    var skViiBtn = container.querySelector('#sk-spmb-vii');
    if (skPpdbBtn) skPpdbBtn.addEventListener('click', function () { state.skSpmbSource = 'PPDB'; state.skSpmbRows = buildSpmbRowsFromPpdb(); render(container); });
    if (skViiBtn) skViiBtn.addEventListener('click', function () { state.skSpmbSource = 'Master Siswa Kelas VII'; state.skSpmbRows = buildSpmbRowsFromSiswaVII(); render(container); });
    container.querySelectorAll('[data-sks-chk]').forEach(function (cb) {
      cb.addEventListener('change', function () { state.skSpmbRows[Number(cb.getAttribute('data-sks-chk'))].checked = cb.checked; });
    });

    // SK Umum / Panitia (Manual, Tarik GTK/Siswa, Impor Excel via SheetJS)
    var skCustomAdd = container.querySelector('#sk-custom-add');
    if (skCustomAdd) {
      skCustomAdd.addEventListener('click', function () {
        var empty = state.skCustomHeaders.map(function (_, i) { return i === 0 ? String(state.skCustomRows.length + 1) : ''; });
        state.skCustomRows.push({ checked: true, cells: empty });
        render(container);
      });
    }
    var skCustomGtk = container.querySelector('#sk-custom-from-gtk');
    if (skCustomGtk) {
      skCustomGtk.addEventListener('click', function () {
        state.skCustomHeaders = ['No', 'Nama', 'NIP / Identitas', 'Pangkat / Gol', 'Jabatan / Peran'];
        state.skCustomRows = buildDefaultSkGtkRows().map(function (g, idx) {
          return { checked: true, cells: [String(idx + 1), g.nama_lengkap, g.nip, g.pangkat_golongan, g.tugas_tambahan || 'Anggota'] };
        });
        UI.showToast(state.skCustomRows.length + ' GTK ditarik ke lampiran.', 'ok');
        render(container);
      });
    }
    var skCustomSiswa = container.querySelector('#sk-custom-from-siswa');
    if (skCustomSiswa) {
      skCustomSiswa.addEventListener('click', function () {
        state.skCustomHeaders = ['No', 'Nama Peserta Didik', 'NIS / NISN', 'L/P', 'Kelas / Keterangan'];
        state.skCustomRows = buildSpmbRowsFromSiswaVII().map(function (s, idx) {
          return { checked: true, cells: [String(idx + 1), s.nama_lengkap, s.no_daftar_nisn, s.jk, s.jalur_kelas] };
        });
        UI.showToast(state.skCustomRows.length + ' siswa kelas VII ditarik ke lampiran.', 'ok');
        render(container);
      });
    }
    var skCustomXlsx = container.querySelector('#sk-custom-xlsx');
    if (skCustomXlsx) {
      skCustomXlsx.addEventListener('change', async function () {
        var file = skCustomXlsx.files && skCustomXlsx.files[0];
        if (!file) return;
        try {
          UI.showToast('Membaca file Excel...', 'ok');
          await UI.loadSheetJs();
          var buf = await file.arrayBuffer();
          var wb = window.XLSX.read(buf, { type: 'array' });
          var firstSheet = wb.Sheets[wb.SheetNames[0]];
          var aoa = window.XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '' });
          if (!aoa || aoa.length < 2) {
            UI.showToast('File Excel harus memiliki baris header dan minimal 1 baris data.', 'danger');
            return;
          }
          var headers = aoa[0].map(function (h) { return String(h || '').trim() || 'Kolom'; });
          var rows = aoa.slice(1)
            .filter(function (r) { return r.some(function (c) { return String(c || '').trim() !== ''; }); })
            .map(function (r) {
              return { checked: true, cells: headers.map(function (_, ci) { return String(r[ci] === undefined ? '' : r[ci]); }) };
            });
          state.skCustomHeaders = headers.slice(0, 8);
          state.skCustomRows = rows.map(function (rw) {
            return { checked: true, cells: rw.cells.slice(0, 8) };
          });
          UI.showToast(state.skCustomRows.length + ' baris berhasil diimpor dari Excel.', 'ok');
          render(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal membaca file Excel.', 'danger');
        }
      });
    }
    container.querySelectorAll('[data-skc-chk]').forEach(function (cb) {
      cb.addEventListener('change', function () { state.skCustomRows[Number(cb.getAttribute('data-skc-chk'))].checked = cb.checked; });
    });
    container.querySelectorAll('[data-skc-r]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var r = Number(inp.getAttribute('data-skc-r'));
        var c = Number(inp.getAttribute('data-skc-c'));
        if (state.skCustomRows[r] && state.skCustomRows[r].cells) state.skCustomRows[r].cells[c] = inp.value;
      });
    });
    container.querySelectorAll('[data-skc-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.skCustomRows.splice(Number(btn.getAttribute('data-skc-del')), 1);
        render(container);
      });
    });

    // Banner AI: Pilih & Baca Undangan (PDF / Foto / Word .docx)
    var genAiFile = container.querySelector('#gen-ai-file');
    var genAiPick = container.querySelector('#gen-ai-pick-btn');
    var genAiRun = container.querySelector('#gen-ai-run-btn');
    if (genAiPick && genAiFile) {
      genAiPick.addEventListener('click', function () { genAiFile.click(); });
      genAiFile.addEventListener('change', function () {
        var f = genAiFile.files && genAiFile.files[0];
        if (!f) return;
        state.aiFileObj = f;
        state.aiFileName = f.name;
        state.aiMessage = 'File "' + f.name + '" siap dibaca. Klik "Baca dengan AI".';
        state.aiMessageType = '';
        render(container);
      });
    }
    if (genAiRun) {
      genAiRun.addEventListener('click', async function () {
        if (!state.aiFileObj) return;
        state.aiLoading = true;
        state.aiMessage = '';
        render(container);
        try {
          var prepared = await UI.prepareInvitationFileForAi(state.aiFileObj);
          var payloadAi = { targetModul: 'SURAT_KELUAR' };
          if (prepared.kind === 'docx') {
            payloadAi.textContent = prepared.textContent;
          } else {
            payloadAi.fileBase64 = prepared.fileBase64;
            payloadAi.mimeType = prepared.mimeType;
          }
          var resAi = await window.SIM004_API.post('persuratan.ai.ekstrakUndangan', payloadAi);
          if (!resAi || !resAi.aiConfigured) {
            throw new Error((resAi && resAi.message) || 'GEMINI_API_KEY belum diatur di Pengaturan Sekolah.');
          }
          var d = resAi.data || {};
          if (d.dasar_surat) {
            state.dasar = d.dasar_surat;
          } else if (d.nomor_surat_undangan) {
            state.dasar = 'Surat ' + (d.pengirim || 'Undangan') + ' Nomor ' + d.nomor_surat_undangan + (d.tanggal_surat_undangan ? (' tanggal ' + formatIndoDate(d.tanggal_surat_undangan)) : '') + (d.perihal ? (' perihal ' + d.perihal) : '');
          }
          if (d.tujuan_surat) state.tujuan = d.tujuan_surat;
          if (d.perihal) state.perihal = d.perihal;
          if (d.tanggal_berangkat) state.tglMulai = d.tanggal_berangkat;
          if (d.tanggal_kembali) state.tglSelesai = d.tanggal_kembali;
          if (d.waktu) state.waktu = d.waktu;
          if (d.tempat) state.tempat = d.tempat;
          if (d.maksud_perjalanan) {
            state.kegiatan = d.maksud_perjalanan;
            state.acara = d.maksud_perjalanan;
          }
          if (d.draf_isi_surat) state.isiSurat = d.draf_isi_surat;

          state.aiMessage = 'Analisis selesai (' + (resAi.model || 'Gemini') + '). Dasar, Tujuan, Perihal, Jadwal & saran draf isi surat telah diisi otomatis.';
          state.aiMessageType = 'ok';
          UI.showToast('Undangan berhasil dibaca dengan AI.', 'ok');
        } catch (err) {
          state.aiMessage = err.message || 'Gagal membaca file undangan dengan AI.';
          state.aiMessageType = 'error';
          UI.showToast(state.aiMessage, 'danger');
        } finally {
          state.aiLoading = false;
          render(container);
        }
      });
    }

    function buildPayloadAndValidate(errBox) {
      var tpl = getSelectedTemplate();
      if (!tpl) return null;

      var customFields = {};
      container.querySelectorAll('[data-gf]').forEach(function (el) {
        customFields[el.getAttribute('data-gf')] = el.value.trim();
      });

      var hariTanggalFormatted = formatRangeHariTanggal(state.tglMulai, state.tglSelesai);
      if (tpl.sumber_data === 'MULTI_GTK' || tpl.sumber_data === 'DINAS') {
        customFields.HARI_TANGGAL = hariTanggalFormatted;
        customFields.WAKTU = state.waktu;
        customFields.TEMPAT = state.tempat;
        customFields.ACARA = state.acara;
        customFields.KEGIATAN = state.kegiatan;
      }
      if (tpl.sumber_data === 'DINAS') {
        customFields.ISI_SURAT = state.isiSurat;
      }

      var payload = {
        id_template: tpl.id,
        tanggal_surat: container.querySelector('#gen-tgl').value,
        kode_klasifikasi: container.querySelector('#gen-kode').value.trim(),
        manual_nomor_lengkap: container.querySelector('#gen-nomor').value.trim(),
        perihal: (container.querySelector('#gen-perihal') ? container.querySelector('#gen-perihal').value.trim() : state.perihal),
        tujuan: (container.querySelector('#gen-tujuan') ? container.querySelector('#gen-tujuan').value.trim() : state.tujuan),
        alamat_tujuan: (container.querySelector('#gen-alamat-tujuan') ? container.querySelector('#gen-alamat-tujuan').value.trim() : state.alamatTujuan),
        sifat: (container.querySelector('#gen-sifat') ? container.querySelector('#gen-sifat').value : state.sifat),
        lampiran: (container.querySelector('#gen-lampiran') ? container.querySelector('#gen-lampiran').value.trim() : state.lampiran),
        dasar: state.dasar,
        isi_surat: state.isiSurat,
        mode_ttd: container.querySelector('#gen-mode-ttd').value,
        fields: customFields
      };

      var previewCtx = {
        tpl: tpl,
        nomorSurat: payload.manual_nomor_lengkap,
        tanggalSurat: payload.tanggal_surat,
        perihal: payload.perihal,
        tujuan: payload.tujuan,
        alamatTujuan: payload.alamat_tujuan,
        sifat: payload.sifat,
        lampiran: payload.lampiran,
        dasar: payload.dasar,
        isiSurat: payload.isi_surat,
        modeTtd: payload.mode_ttd,
        fields: customFields,
        kopConfig: state.kopConfig
      };

      if (isSkTemplate(tpl)) {
        payload.tentang = state.skTentang || payload.perihal;
        payload.menimbang = state.skMenimbang;
        payload.mengingat = state.skMengingat;
        payload.memperhatikan = state.dasar;
        payload.diktum_kesatu = state.skDiktum1;
        payload.diktum_kedua = state.skDiktum2;
        payload.diktum_ketiga = state.skDiktum3;
        payload.diktum_keempat = state.skDiktum4;
        if (tpl.sumber_data === 'MULTI_GTK_SK') {
          payload.lampiranRows = state.skGtkRows.filter(function (r) { return r.checked; });
        } else if (tpl.sumber_data === 'MULTI_SPMB_SK') {
          payload.lampiranRows = state.skSpmbRows.filter(function (r) { return r.checked; });
        } else {
          payload.lampiran_judul = state.skCustomTitle;
          payload.lampiranHeaders = state.skCustomHeaders;
          payload.lampiranRows = state.skCustomRows
            .filter(function (r) { return r.checked; })
            .map(function (r) { return r.cells; });
        }
        previewCtx.skData = {
          tentang: payload.tentang,
          menimbang: payload.menimbang,
          mengingat: payload.mengingat,
          diktum1: payload.diktum_kesatu,
          diktum2: payload.diktum_kedua,
          diktum3: payload.diktum_ketiga,
          diktum4: payload.diktum_keempat,
          lampiranTitle: payload.lampiran_judul,
          lampiranHeaders: payload.lampiranHeaders,
          lampiranRows: payload.lampiranRows
        };
      } else if (tpl.sumber_data === 'GTK') {
        payload.id_gtk = container.querySelector('#gen-gtk-id').value;
        if (!payload.id_gtk) { errBox.textContent = 'Pilih GTK terlebih dahulu.'; errBox.hidden = false; return null; }
        previewCtx.selectedGtk = state.gtk.find(function (g) { return g.id === payload.id_gtk; }) || null;
      } else if (tpl.sumber_data === 'SISWA') {
        payload.id_siswa = container.querySelector('#gen-siswa-id').value;
        if (!payload.id_siswa) { errBox.textContent = 'Pilih Siswa terlebih dahulu.'; errBox.hidden = false; return null; }
        var st = state.siswa.find(function (s) { return s.id === payload.id_siswa; }) || null;
        previewCtx.selectedSiswa = st;
        if (st) {
          var kObj = state.kelas.find(function (k) { return k.id === st.id_kelas_aktif; });
          previewCtx.selectedSiswaKelas = kObj ? kObj.nama_kelas : '-';
        }
      } else if (tpl.sumber_data === 'MULTI_GTK') {
        payload.gtkIds = Object.keys(state.selectedGtkIds).filter(function (k) { return state.selectedGtkIds[k]; });
        if (payload.gtkIds.length === 0) { errBox.textContent = 'Pilih minimal 1 GTK yang ditugaskan.'; errBox.hidden = false; return null; }
        previewCtx.selectedGtkList = payload.gtkIds.map(function (id) { return state.gtk.find(function (g) { return g.id === id; }); }).filter(Boolean);
      } else if (tpl.sumber_data === 'MULTI_PIKET') {
        payload.piketRows = state.piketRows.filter(function (r) { return r.hari_peran || r.nama_petugas; });
        if (payload.piketRows.length === 0) { errBox.textContent = 'Isi minimal 1 baris petugas / piket.'; errBox.hidden = false; return null; }
        previewCtx.piketRows = payload.piketRows;
      } else if (tpl.sumber_data === 'BANK') {
        payload.nama_bank = container.querySelector('#gen-bank').value.trim();
        payload.nomor_rekening_bos = container.querySelector('#gen-norek').value.trim();
        previewCtx.namaBank = payload.nama_bank;
        previewCtx.nomorRekeningBos = payload.nomor_rekening_bos;
      }

      errBox.hidden = true;
      return { payload: payload, previewCtx: previewCtx };
    }

    // Tombol UTAMA: Terbitkan & Pratinjau Cetak A4 (registrasi nomor + tab Pratinjau A4 Mode Edit)
    var previewBtn = container.querySelector('#gen-preview-btn');
    if (previewBtn) {
      previewBtn.addEventListener('click', async function () {
        var errBox = container.querySelector('#gen-error');
        var built = buildPayloadAndValidate(errBox);
        if (!built) return;
        if (!window.SIM004_PRINT_PREVIEW) {
          UI.showToast('Modul Pratinjau A4 belum dimuat. Muat ulang halaman.', 'danger');
          return;
        }
        var targetWin = window.SIM004_PRINT_PREVIEW.showLoadingWindow('Menyiapkan Pratinjau A4...');
        state.submitting = true;
        previewBtn.disabled = true;
        previewBtn.textContent = 'Meregistrasi & Membuka...';
        try {
          var reg = await window.SIM004_API.post('persuratan.sk.registerAndPreparePrint', built.payload);
          built.previewCtx.nomorSurat = reg.nomor_surat_lengkap;
          built.previewCtx.modeTtd = reg.mode_ttd;
          built.previewCtx.kopConfig = reg.kopConfig || state.kopConfig;
          built.previewCtx.targetWin = targetWin;
          if (reg.kopConfig) state.kopConfig = reg.kopConfig;

          window.SIM004_PRINT_PREVIEW.openSuratKeluarPreview(built.previewCtx);
          UI.showToast('Nomor ' + reg.nomor_surat_lengkap + ' tercatat. Tab Pratinjau A4 siap dicetak.', 'ok');
          await refreshNumberPreview(container);
        } catch (err) {
          if (targetWin) { try { targetWin.close(); } catch (e) {} }
          UI.showToast(err.message || 'Gagal membuka Pratinjau A4.', 'danger');
        } finally {
          state.submitting = false;
          render(container);
        }
      });
    }

    // Tombol SEKUNDER: Simpan Arsip PDF ke Drive
    var form = container.querySelector('#gen-form');
    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        var errBox = container.querySelector('#gen-error');
        var built = buildPayloadAndValidate(errBox);
        if (!built) return;

        state.submitting = true;
        render(container);

        try {
          var res = await window.SIM004_API.post('persuratan.sk.generatePdf', built.payload);
          state.lastResult = res;
          UI.showToast('Arsip PDF ' + res.nomor_surat_lengkap + ' berhasil disimpan ke Drive.', 'ok');
          await refreshNumberPreview(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal menyimpan arsip PDF surat keluar.', 'danger');
        } finally {
          state.submitting = false;
          render(container);
        }
      });
    }
  }

  return { mount: mount };
})();
