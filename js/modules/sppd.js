/**
 * Modul SPPD Digital Terpadu - Paket B2 + Paket C2 (Cangkok Tata Letak D:\App\SPPD-Digital).
 * - Cetak Ganda:
 *   1) Cetak Langsung (SPT + SPD) HTML/CSS presisi A4 (window.print()) selaras PrintBerangkat.html
 *   2) Arsip PDF Google Docs di folder Drive privat SIM004_PDF_SPPD
 * - Hak akses: kepsek, tu, dan bendahara.
 */
window.SIM004_SPPD = (function () {
  var UI = window.SIM004_UI;
  var state = {
    items: [],
    gtkOptions: [],
    nextSptPreview: null,
    kopConfig: null,
    today: '',
    filterTahun: '',
    filterBulan: '',
    search: '',
    lastPdf: null,
    formPelaksana: [],
    aiFile: null
  };

  var BULAN_LIST = [
    ['01', 'Januari'], ['02', 'Februari'], ['03', 'Maret'], ['04', 'April'],
    ['05', 'Mei'], ['06', 'Juni'], ['07', 'Juli'], ['08', 'Agustus'],
    ['09', 'September'], ['10', 'Oktober'], ['11', 'November'], ['12', 'Desember']
  ];
  var BULAN_NAMA = BULAN_LIST.map(function (b) { return b[1]; });
  var KATA_HARI = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas', 'dua belas', 'tiga belas', 'empat belas'];

  function sanitizePangkat(pangkat, statusKepegawaian) {
    var st = String(statusKepegawaian || '').trim();
    var pg = String(pangkat || '').trim();
    if (/non[\s\-]?asn|honorer/i.test(st)) return '-';
    if (!pg || pg === '-' || /non[\s\-]?asn|honorer/i.test(pg)) return '-';
    return pg;
  }

  function formatTglIndo(isoStr) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoStr || '').trim());
    if (!m) return isoStr || '-';
    return Number(m[3]) + ' ' + (BULAN_NAMA[Number(m[2]) - 1] || '') + ' ' + m[1];
  }

  function formatLamaHari(n) {
    var num = Math.max(1, Number(n || 1));
    return KATA_HARI[num] ? (num + ' (' + KATA_HARI[num] + ') hari') : (num + ' hari');
  }

  function esc(s) {
    return UI.escapeHtml(s === undefined || s === null ? '' : String(s));
  }

  function renderSkeleton(container) {
    container.innerHTML =
      '<div class="stack-lg">' +
      '<div class="skeleton" style="width:240px;height:32px;"></div>' +
      '<div class="card"><div class="skeleton" style="width:100%;height:220px;"></div></div>' +
      '</div>';
  }

  async function mount(container) {
    renderSkeleton(container);
    try {
      var res = await window.SIM004_API.post('sppd.list', {});
      state.items = (res && res.items) || [];
      state.gtkOptions = (res && res.gtkOptions) || [];
      state.nextSptPreview = (res && res.nextSptPreview) || null;
      state.kopConfig = (res && res.kopConfig) || null;
      state.today = (res && res.today) || new Date().toISOString().slice(0, 10);
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Modul SPPD Digital',
        err.message || 'Tidak dapat membaca Data_SPPD.',
        function () { mount(container); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function calcDays(startStr, endStr) {
    if (!startStr || !endStr) return 1;
    var d1 = new Date(startStr + 'T00:00:00');
    var d2 = new Date(endStr + 'T00:00:00');
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 1;
    var diff = Math.round((d2.getTime() - d1.getTime()) / (24 * 60 * 60 * 1000)) + 1;
    return diff > 0 ? diff : 1;
  }

  function parsePelaksanaJson(jsonStr) {
    try {
      var arr = JSON.parse(jsonStr || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function statusBadge(st) {
    if (st === 'Terbit' || st === 'Selesai') return '<span class="status-pill status-ok">' + esc(st) + '</span>';
    if (st === 'Batal') return '<span class="status-pill status-danger">Batal</span>';
    return '<span class="status-pill status-warn">' + esc(st || 'Draf') + '</span>';
  }

  /* ==========================================================================
   * PRATINJAU A4 + MODE EDIT (VIA MODUL TERPUSAT print-preview.js)
   * ======================================================================== */

  function openDirectPrintWindow(rec) {
    if (!window.SIM004_PRINT_PREVIEW || typeof window.SIM004_PRINT_PREVIEW.openSppdPreview !== 'function') {
      UI.showToast('Modul Pratinjau A4 belum dimuat. Muat ulang halaman.', 'danger');
      return;
    }
    var pelaksana = Array.isArray(rec.pelaksana) ? rec.pelaksana : parsePelaksanaJson(rec.daftar_pelaksana_json);
    if (pelaksana.length === 0) {
      UI.showToast('Tambahkan minimal 1 pelaksana untuk mencetak SPPD.', 'warn');
      return;
    }
    window.SIM004_PRINT_PREVIEW.openSppdPreview(rec, state.kopConfig);
  }

  /* ==========================================================================
   * RENDER UI UTAMA
   * ======================================================================== */

  function render(container) {
    var curYear = Number(String(state.today || '2026').substring(0, 4)) || 2026;
    var yearSet = { '2026': true, '2027': true };
    yearSet[String(curYear)] = true;
    yearSet[String(curYear + 1)] = true;
    state.items.forEach(function (it) { if (it.tahun) yearSet[String(it.tahun)] = true; });
    var years = Object.keys(yearSet).sort().reverse();

    var q = state.search.toLowerCase();
    var filtered = state.items.filter(function (it) {
      if (state.filterTahun && String(it.tahun) !== state.filterTahun) return false;
      if (state.filterBulan) {
        var m = String(it.tanggal_berangkat || it.tanggal_surat || '').substring(5, 7);
        if (m !== state.filterBulan) return false;
      }
      if (q) {
        var hay = (it.nomor_spt + ' ' + it.maksud_perjalanan + ' ' + it.tempat_tujuan + ' ' + it.daftar_pelaksana_json).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>SPPD Digital</h1><p class="page-desc">Tata letak cetak A4 presisi hasil cangkok SI-SPPD Digital (SPT + SPD Depan 10 poin + SPD Belakang Romawi I–VII). Mendukung Cetak Langsung HTML & arsip PDF Drive.</p></div>';
    html += '<div class="row-actions">';
    html += '<button id="sppd-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button>';
    html += '<button id="sppd-add-btn" type="button" class="btn btn-primary">Buat SPPD Baru</button>';
    html += '</div></div>';

    if (state.lastPdf) {
      html += '<div class="inline-alert inline-alert-ok stack-sm">';
      html += '<div><strong>Paket PDF SPPD Terbit:</strong> <span class="mono">' + esc(state.lastPdf.nomor_spt) + '</span> (' + state.lastPdf.jumlah_pelaksana + ' pelaksana, ' + esc(state.lastPdf.mode_ttd) + ')</div>';
      html += '<div class="row-actions">';
      html += '<button id="sppd-last-dl" type="button" class="btn btn-primary btn-sm" data-fid="' + esc(state.lastPdf.file_id_pdf) + '">Unduh PDF (' + esc(state.lastPdf.file_name) + ')</button>';
      if (state.lastPdf.file_url_pdf) {
        html += '<a href="' + esc(state.lastPdf.file_url_pdf) + '" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Buka di Drive</a>';
      }
      html += '</div></div>';
    }

    html += '<section class="card stack-md">';
    html += '<div class="filter-bar">';
    html += '<div class="field"><label for="sppd-f-tahun">Tahun</label><select id="sppd-f-tahun"><option value="">Semua Tahun</option>';
    years.forEach(function (y) {
      html += '<option value="' + y + '"' + (state.filterTahun === y ? ' selected' : '') + '>' + y + '</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label for="sppd-f-bulan">Bulan</label><select id="sppd-f-bulan"><option value="">Semua Bulan</option>';
    BULAN_LIST.forEach(function (b) {
      html += '<option value="' + b[0] + '"' + (state.filterBulan === b[0] ? ' selected' : '') + '>' + b[1] + '</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label for="sppd-search">Cari Pelaksana / Tujuan / Nomor</label><input id="sppd-search" type="search" value="' + esc(state.search) + '" placeholder="Nama pelaksana, tujuan, maksud, nomor SPT..."></div>';
    html += '</div>';

    if (filtered.length === 0) {
      html += '<div class="empty-state"><h3>Belum ada data SPPD</h3><p>Klik Buat SPPD Baru untuk menyusun SPT dan SPD kolektif, mencetak langsung via browser, atau mengarsipkan PDF A4.</p><button id="sppd-empty-add" type="button" class="btn btn-primary">Buat SPPD Baru</button></div>';
    } else {
      html += '<div class="table-wrap"><table class="data-table">';
      html += '<thead><tr><th>Nomor SPT & Tgl</th><th>Tujuan & Maksud Perjalanan</th><th>Pelaksana</th><th>Jadwal / Anggaran</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
      filtered.forEach(function (it) {
        var pList = parsePelaksanaJson(it.daftar_pelaksana_json);
        var pNames = pList.map(function (p) { return p.nama_lengkap; }).join(', ');
        html += '<tr>';
        html += '<td class="mono"><strong>' + esc(it.nomor_spt || '-') + '</strong><div class="field-hint">' + esc(it.tanggal_surat || '-') + '</div></td>';
        html += '<td><strong>' + esc(it.tempat_tujuan || '-') + '</strong><div class="field-hint">' + esc(it.maksud_perjalanan || '') + '</div></td>';
        html += '<td><strong class="tabular">' + (it.jumlah_pelaksana || pList.length) + ' orang</strong><div class="field-hint">' + esc(pNames || '-') + '</div></td>';
        html += '<td class="tabular">' + esc((it.tanggal_berangkat || '-') + ' (' + (it.lama_hari || 1) + ' hr)') + '<div class="field-hint">' + esc(it.sumber_anggaran || '-') + '</div></td>';
        html += '<td>' + statusBadge(it.status) + '</td>';
        html += '<td><div class="table-actions">';
        html += '<button type="button" class="btn btn-primary btn-sm" data-sppd-print="' + esc(it.id) + '">Pratinjau A4</button>';
        if (it.file_id_pdf) {
          html += '<button type="button" class="btn btn-primary btn-sm" data-sppd-dl="' + esc(it.file_id_pdf) + '">Unduh PDF</button>';
        }
        html += '<button type="button" class="btn btn-secondary btn-sm" data-sppd-edit="' + esc(it.id) + '">Edit</button>';
        html += '<button type="button" class="btn btn-danger btn-sm" data-sppd-del="' + esc(it.id) + '">Hapus</button>';
        html += '</div></td></tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</section>';

    // Modal Buat / Edit SPPD
    html += '<div id="sppd-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="sppd-modal-title" hidden>';
    html += '<div class="modal-dialog modal-dialog-lg">';
    html += '<div class="modal-header"><h2 id="sppd-modal-title">Buat SPPD Baru</h2>';
    html += '<button id="sppd-modal-close" type="button" class="btn btn-ghost icon-btn" aria-label="Tutup modal"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>';
    html += '<form id="sppd-form" class="modal-body stack-md" novalidate>';
    html += '<input id="sp-id" name="id" type="hidden">';

    // BANNER AI BACA SURAT UNDANGAN / NOTA DINAS (PDF / Foto / Word)
    html += '<div class="ai-invite-banner">';
    html += '<div class="ai-invite-inner">';
    html += '  <div class="ai-invite-info">';
    html += '    <span class="ai-invite-badge">Gemini 2.5 Flash Vision AI</span>';
    html += '    <h3 class="ai-invite-title">Punya Surat Undangan / Nota Dinas?</h3>';
    html += '    <p class="ai-invite-desc">Unggah file PDF, foto kamera, atau Word (.docx). AI otomatis mengisi Dasar, Nomor &amp; Tanggal Undangan, Maksud, Tujuan, dan Tanggal Berangkat/Kembali.</p>';
    html += '  </div>';
    html += '  <div class="ai-invite-actions">';
    html += '    <input type="file" id="sp-ai-file" accept=".pdf,.jpg,.jpeg,.png,.webp,.docx,application/pdf,image/*,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden>';
    html += '    <button type="button" id="sp-ai-pick-btn" class="ai-invite-pick-btn"><span id="sp-ai-pick-label">Pilih File Undangan (PDF / Foto / Word)</span></button>';
    html += '    <button type="button" id="sp-ai-run-btn" class="ai-invite-run-btn" disabled>Baca dengan AI</button>';
    html += '  </div>';
    html += '</div>';
    html += '<div id="sp-ai-loading" class="ai-invite-loading" hidden><span id="sp-ai-loading-text">Sedang membaca dokumen undangan dengan Gemini AI...</span></div>';
    html += '<div id="sp-ai-feedback" class="ai-invite-feedback" hidden></div>';
    html += '</div>';

    html += '<div class="form-section-title">1. Penomoran SPT & Jadwal Perjalanan</div>';
    html += '<div class="form-grid-2">';
    html += '<div class="field"><label for="sp-kode">Kode Klasifikasi</label><input id="sp-kode" name="kode_klasifikasi" type="text" value="094"></div>';
    html += '<div class="field"><label for="sp-tgl">Tanggal Surat</label><input id="sp-tgl" name="tanggal_surat" type="date"></div>';
    html += '<div class="field"><label for="sp-nomor">Nomor SPT Otomatis (SMPN.004-SL)</label><input id="sp-nomor" name="nomor_spt" type="text" class="mono"></div>';
    html += '<div class="field"><label for="sp-mode">Mode Pengesahan TTD</label><select id="sp-mode" name="mode_ttd"><option value="TTD_DIGITAL">TTD Digital & Stempel (Kalibrasi Fase 1)</option><option value="TTD_BASAH">TTD Basah (Ruang Kosong)</option></select></div>';
    html += '<div class="field"><label for="sp-berangkat">Tempat Berangkat</label><input id="sp-berangkat" name="tempat_berangkat" type="text" value="Silagalaga"></div>';
    html += '<div class="field"><label for="sp-tujuan">Tempat Tujuan</label><input id="sp-tujuan" name="tempat_tujuan" type="text" placeholder="Contoh: Dinas Pendidikan Kab. Humbang Hasundutan" required></div>';
    html += '<div class="field"><label for="sp-tgl-b">Tanggal Berangkat</label><input id="sp-tgl-b" name="tanggal_berangkat" type="date" required></div>';
    html += '<div class="field"><label for="sp-tgl-k">Tanggal Kembali</label><input id="sp-tgl-k" name="tanggal_kembali" type="date" required></div>';
    html += '<div class="field"><label for="sp-lama">Lama Hari (otomatis)</label><input id="sp-lama" name="lama_hari" type="number" min="1" value="1"></div>';
    html += '<div class="field"><label for="sp-angkut">Alat Angkut</label><input id="sp-angkut" name="alat_angkut" type="text" value="Kendaraan Umum / Darat"></div>';
    html += '<div class="field"><label for="sp-anggaran">Sumber Anggaran</label><select id="sp-anggaran" name="sumber_anggaran"><option value="BOSP Reguler">BOSP Reguler</option><option value="BOS Reguler">BOS Reguler</option><option value="BOS Kinerja">BOS Kinerja</option><option value="Lainnya">Lainnya</option></select></div>';
    html += '<div class="field"><label for="sp-rek">Akun / Kode Rekening (Opsional)</label><input id="sp-rek" name="akun_kode_rekening" type="text" class="mono" placeholder="5.1.02.04.01.0003"></div>';
    html += '</div>';
    html += '<div class="field"><label for="sp-maksud">Maksud Perjalanan Dinas</label><textarea id="sp-maksud" name="maksud_perjalanan" placeholder="Contoh: Mengikuti Rapat Koordinasi BOS dan Verifikasi Dapodik" required></textarea></div>';
    html += '<div class="form-grid-2">';
    html += '<div class="field"><label for="sp-no-undangan">Nomor Surat Undangan (Opsional)</label><input id="sp-no-undangan" type="text" placeholder="Contoh: 005/124/Disdik/2027"></div>';
    html += '<div class="field"><label for="sp-tgl-undangan">Tanggal Surat Undangan (Opsional)</label><input id="sp-tgl-undangan" type="date"></div>';
    html += '</div>';
    html += '<div class="field"><label for="sp-dasar">Dasar Hukum / Surat Undangan (Opsional)</label><input id="sp-dasar" name="dasar_hukum" type="text" placeholder="Surat Dinas Pendidikan Nomor ..."></div>';
    html += '<div class="field"><label for="sp-catatan">Catatan Tambahan</label><input id="sp-catatan" name="catatan" type="text"></div>';

    html += '<div class="form-section-title">2. Daftar Pelaksana (Master GTK) & Nomor SPD Individual</div>';
    html += '<div class="filter-bar">';
    html += '<div class="field"><label for="sp-pick-gtk">Pilih Pelaksana dari Master GTK</label><select id="sp-pick-gtk"><option value="">-- Pilih GTK untuk Ditambahkan --</option>';
    state.gtkOptions.forEach(function (g) {
      html += '<option value="' + esc(g.id) + '">' + esc(g.nama_lengkap + (g.nip ? ' (NIP ' + g.nip + ')' : '')) + '</option>';
    });
    html += '</select></div>';
    html += '<div><button id="sp-add-pelaksana" type="button" class="btn btn-secondary">Tambah Pelaksana</button></div>';
    html += '</div>';
    html += '<div id="sp-pelaksana-wrap" class="table-wrap"></div>';

    html += '<div id="sp-error" class="inline-alert inline-alert-danger" role="alert" hidden></div>';
    html += '<div class="modal-footer">';
    html += '<button id="sp-cancel" type="button" class="btn btn-secondary">Batal</button>';
    html += '<button id="sp-save-draft" type="button" class="btn btn-secondary">Simpan Draf</button>';
    html += '<button id="sp-direct-print" type="button" class="btn btn-primary">Pratinjau &amp; Cetak (SPT + SPD)</button>';
    html += '<button id="sp-issue-pdf" type="submit" class="btn btn-secondary">Simpan Arsip PDF ke Drive</button>';
    html += '</div></form></div></div>';

    html += '</div>';
    container.innerHTML = html;
    bindEvents(container);
  }

  function renderPelaksanaTable(container) {
    var wrap = container.querySelector('#sp-pelaksana-wrap');
    if (!wrap) return;
    if (state.formPelaksana.length === 0) {
      wrap.innerHTML = '<div style="padding:14px;" class="field-hint">Belum ada pelaksana ditambahkan. Pilih GTK di atas lalu klik Tambah Pelaksana.</div>';
      return;
    }
    var html = '<table class="data-table"><thead><tr><th>#</th><th>Nama & NIP</th><th>Pangkat / Jabatan</th><th>Nomor SPD Individual</th><th>Aksi</th></tr></thead><tbody>';
    state.formPelaksana.forEach(function (p, idx) {
      html += '<tr>';
      html += '<td class="tabular">' + (idx + 1) + '</td>';
      html += '<td><strong>' + esc(p.nama_lengkap) + '</strong><div class="field-hint mono">' + esc(p.nip || '-') + '</div></td>';
      html += '<td>' + esc(sanitizePangkat(p.pangkat_golongan, p.status_kepegawaian)) + '<div class="field-hint">' + esc(p.jabatan || '-') + '</div></td>';
      html += '<td><input type="text" class="mono" data-pl-spd="' + idx + '" value="' + esc(p.nomor_spd || '') + '" placeholder="Otomatis saat terbit" style="min-width:170px;"></td>';
      html += '<td><button type="button" class="btn btn-danger btn-sm" data-pl-rm="' + idx + '">Hapus</button></td>';
      html += '</tr>';
    });
    html += '</tbody></table>';
    wrap.innerHTML = html;

    wrap.querySelectorAll('[data-pl-spd]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var i = Number(inp.getAttribute('data-pl-spd'));
        if (state.formPelaksana[i]) state.formPelaksana[i].nomor_spd = inp.value;
      });
    });
    wrap.querySelectorAll('[data-pl-rm]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var i = Number(btn.getAttribute('data-pl-rm'));
        state.formPelaksana.splice(i, 1);
        renderPelaksanaTable(container);
      });
    });
  }

  async function downloadPdf(fileId, btn) {
    if (btn) btn.disabled = true;
    try {
      var res = await window.SIM004_API.post('sppd.getPdf', { file_id: fileId });
      if (res && res.data_url) {
        var a = document.createElement('a');
        a.href = res.data_url;
        a.download = res.file_name || 'SPPD.pdf';
        a.click();
      }
    } catch (err) {
      UI.showToast(err.message || 'Gagal mengunduh PDF SPPD.', 'danger');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function bindEvents(container) {
    var modal = container.querySelector('#sppd-modal');
    var form = container.querySelector('#sppd-form');
    var errBox = container.querySelector('#sp-error');
    var titleEl = container.querySelector('#sppd-modal-title');
    var draftBtn = container.querySelector('#sp-save-draft');
    var directPrintBtn = container.querySelector('#sp-direct-print');
    var issueBtn = container.querySelector('#sp-issue-pdf');

    function closeModal() {
      modal.hidden = true;
      form.reset();
      errBox.hidden = true;
      state.formPelaksana = [];
      state.aiFile = null;
      var aiLbl = container.querySelector('#sp-ai-pick-label');
      var aiRun = container.querySelector('#sp-ai-run-btn');
      var aiFb = container.querySelector('#sp-ai-feedback');
      var aiLd = container.querySelector('#sp-ai-loading');
      if (aiLbl) aiLbl.textContent = 'Pilih File Undangan (PDF / Foto / Word)';
      if (aiRun) aiRun.disabled = true;
      if (aiFb) aiFb.hidden = true;
      if (aiLd) aiLd.hidden = true;
    }

    function openModal(item) {
      form.reset();
      errBox.hidden = true;
      titleEl.textContent = item ? 'Edit SPPD' : 'Buat SPPD Baru';
      if (item) {
        container.querySelector('#sp-id').value = item.id || '';
        container.querySelector('#sp-kode').value = (String(item.nomor_spt || '').split('/')[0]) || '094';
        container.querySelector('#sp-tgl').value = item.tanggal_surat || state.today;
        container.querySelector('#sp-nomor').value = item.nomor_spt || '';
        container.querySelector('#sp-mode').value = item.mode_ttd || 'TTD_DIGITAL';
        container.querySelector('#sp-berangkat').value = item.tempat_berangkat || 'Silagalaga';
        container.querySelector('#sp-tujuan').value = item.tempat_tujuan || '';
        container.querySelector('#sp-tgl-b').value = item.tanggal_berangkat || state.today;
        container.querySelector('#sp-tgl-k').value = item.tanggal_kembali || state.today;
        container.querySelector('#sp-lama').value = item.lama_hari || '1';
        container.querySelector('#sp-angkut').value = item.alat_angkut || 'Kendaraan Umum / Darat';
        container.querySelector('#sp-anggaran').value = item.sumber_anggaran || 'BOSP Reguler';
        container.querySelector('#sp-rek').value = item.akun_kode_rekening || '';
        container.querySelector('#sp-maksud').value = item.maksud_perjalanan || '';
        container.querySelector('#sp-dasar').value = item.dasar_hukum || '';
        container.querySelector('#sp-catatan').value = item.catatan || '';
        state.formPelaksana = parsePelaksanaJson(item.daftar_pelaksana_json);
      } else {
        container.querySelector('#sp-id').value = '';
        container.querySelector('#sp-kode').value = '094';
        container.querySelector('#sp-tgl').value = state.today;
        container.querySelector('#sp-nomor').value = (state.nextSptPreview && state.nextSptPreview.nomor_surat_lengkap) || '';
        container.querySelector('#sp-mode').value = 'TTD_DIGITAL';
        container.querySelector('#sp-berangkat').value = 'Silagalaga';
        container.querySelector('#sp-tgl-b').value = state.today;
        container.querySelector('#sp-tgl-k').value = state.today;
        container.querySelector('#sp-lama').value = '1';
        container.querySelector('#sp-angkut').value = 'Kendaraan Umum / Darat';
        container.querySelector('#sp-anggaran').value = 'BOSP Reguler';
        state.formPelaksana = [];
      }
      renderPelaksanaTable(container);
      modal.hidden = false;
    }

    function collectPayload() {
      return {
        id: container.querySelector('#sp-id').value.trim(),
        kode_klasifikasi: container.querySelector('#sp-kode').value.trim() || '094',
        tanggal_surat: container.querySelector('#sp-tgl').value,
        nomor_spt: container.querySelector('#sp-nomor').value.trim(),
        mode_ttd: container.querySelector('#sp-mode').value,
        tempat_berangkat: container.querySelector('#sp-berangkat').value.trim(),
        tempat_tujuan: container.querySelector('#sp-tujuan').value.trim(),
        tanggal_berangkat: container.querySelector('#sp-tgl-b').value,
        tanggal_kembali: container.querySelector('#sp-tgl-k').value,
        lama_hari: Number(container.querySelector('#sp-lama').value || 1),
        alat_angkut: container.querySelector('#sp-angkut').value.trim(),
        sumber_anggaran: container.querySelector('#sp-anggaran').value,
        akun_kode_rekening: container.querySelector('#sp-rek').value.trim(),
        maksud_perjalanan: container.querySelector('#sp-maksud').value.trim(),
        dasar_hukum: container.querySelector('#sp-dasar').value.trim(),
        catatan: container.querySelector('#sp-catatan').value.trim(),
        pelaksana: state.formPelaksana
      };
    }

    container.querySelector('#sppd-refresh-btn').addEventListener('click', function () { mount(container); });
    container.querySelector('#sppd-add-btn').addEventListener('click', function () { openModal(null); });
    var emptyAdd = container.querySelector('#sppd-empty-add');
    if (emptyAdd) emptyAdd.addEventListener('click', function () { openModal(null); });

    container.querySelector('#sppd-f-tahun').addEventListener('change', function (e) { state.filterTahun = e.target.value; render(container); });
    container.querySelector('#sppd-f-bulan').addEventListener('change', function (e) { state.filterBulan = e.target.value; render(container); });
    var searchEl = container.querySelector('#sppd-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.search = searchEl.value;
        var pos = searchEl.selectionStart;
        render(container);
        var next = container.querySelector('#sppd-search');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }

    var lastDl = container.querySelector('#sppd-last-dl');
    if (lastDl) lastDl.addEventListener('click', function () { downloadPdf(lastDl.getAttribute('data-fid'), lastDl); });

    container.querySelectorAll('[data-sppd-print]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var found = state.items.find(function (x) { return x.id === btn.getAttribute('data-sppd-print'); });
        if (found) openDirectPrintWindow(found);
      });
    });

    container.querySelectorAll('[data-sppd-dl]').forEach(function (btn) {
      btn.addEventListener('click', function () { downloadPdf(btn.getAttribute('data-sppd-dl'), btn); });
    });

    container.querySelectorAll('[data-sppd-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var found = state.items.find(function (x) { return x.id === btn.getAttribute('data-sppd-edit'); });
        if (found) openModal(found);
      });
    });

    container.querySelectorAll('[data-sppd-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        if (!window.confirm('Hapus data SPPD ini?')) return;
        btn.disabled = true;
        try {
          await window.SIM004_API.post('sppd.delete', { id: btn.getAttribute('data-sppd-del') });
          UI.showToast('Data SPPD dihapus.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus SPPD.', 'danger');
          btn.disabled = false;
        }
      });
    });

    container.querySelector('#sppd-modal-close').addEventListener('click', closeModal);
    container.querySelector('#sp-cancel').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    var tglB = container.querySelector('#sp-tgl-b');
    var tglK = container.querySelector('#sp-tgl-k');
    var lamaEl = container.querySelector('#sp-lama');
    var updateDays = function () { lamaEl.value = String(calcDays(tglB.value, tglK.value)); };
    tglB.addEventListener('change', updateDays);
    tglK.addEventListener('change', updateDays);

    var refreshPreview = async function () {
      if (container.querySelector('#sp-id').value) return;
      try {
        var pr = await window.SIM004_API.post('sppd.previewNomor', {
          kode_klasifikasi: container.querySelector('#sp-kode').value.trim() || '094',
          tanggal_surat: container.querySelector('#sp-tgl').value
        });
        if (pr && pr.nomor_surat_lengkap) {
          container.querySelector('#sp-nomor').value = pr.nomor_surat_lengkap;
        }
      } catch (e) {}
    };
    container.querySelector('#sp-kode').addEventListener('change', refreshPreview);
    container.querySelector('#sp-tgl').addEventListener('change', refreshPreview);

    container.querySelector('#sp-add-pelaksana').addEventListener('click', function () {
      var sel = container.querySelector('#sp-pick-gtk');
      var gid = sel.value;
      if (!gid) return;
      if (state.formPelaksana.some(function (x) { return x.id_gtk === gid; })) {
        UI.showToast('Pelaksana ini sudah ditambahkan.', 'warn');
        return;
      }
      var g = state.gtkOptions.find(function (x) { return x.id === gid; });
      if (!g) return;
      state.formPelaksana.push({
        id_gtk: g.id,
        nama_lengkap: g.nama_lengkap,
        nip: g.nip || '',
        status_kepegawaian: g.status_kepegawaian || '',
        pangkat_golongan: sanitizePangkat(g.pangkat_golongan, g.status_kepegawaian),
        jabatan: g.jenis_ptk || g.jabatan_tugas_tambahan || '',
        nomor_spd: ''
      });
      sel.value = '';
      renderPelaksanaTable(container);
    });

    // Banner AI: Pilih & Baca Undangan (PDF / Foto / Word .docx)
    var aiFileInput = container.querySelector('#sp-ai-file');
    var aiPickBtn = container.querySelector('#sp-ai-pick-btn');
    var aiPickLabel = container.querySelector('#sp-ai-pick-label');
    var aiRunBtn = container.querySelector('#sp-ai-run-btn');
    var aiLoading = container.querySelector('#sp-ai-loading');
    var aiFeedback = container.querySelector('#sp-ai-feedback');

    if (aiPickBtn && aiFileInput) {
      aiPickBtn.addEventListener('click', function () { aiFileInput.click(); });
      aiFileInput.addEventListener('change', function () {
        var f = aiFileInput.files && aiFileInput.files[0];
        if (!f) return;
        state.aiFile = f;
        if (aiPickLabel) aiPickLabel.textContent = f.name;
        if (aiRunBtn) aiRunBtn.disabled = false;
        if (aiFeedback) {
          aiFeedback.className = 'ai-invite-feedback';
          aiFeedback.textContent = 'File "' + f.name + '" siap dibaca. Klik "Baca dengan AI".';
          aiFeedback.hidden = false;
        }
      });
    }
    if (aiRunBtn) {
      aiRunBtn.addEventListener('click', async function () {
        if (!state.aiFile) return;
        aiRunBtn.disabled = true;
        if (aiLoading) aiLoading.hidden = false;
        if (aiFeedback) aiFeedback.hidden = true;
        try {
          var prepared = await UI.prepareInvitationFileForAi(state.aiFile);
          var payloadAi = { targetModul: 'SPPD' };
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
          if (d.nomor_surat_undangan) container.querySelector('#sp-no-undangan').value = d.nomor_surat_undangan;
          if (d.tanggal_surat_undangan) container.querySelector('#sp-tgl-undangan').value = d.tanggal_surat_undangan;
          if (d.dasar_surat) {
            container.querySelector('#sp-dasar').value = d.dasar_surat;
          } else if (d.nomor_surat_undangan) {
            container.querySelector('#sp-dasar').value = 'Surat ' + (d.pengirim || 'Undangan') + ' Nomor ' + d.nomor_surat_undangan + (d.tanggal_surat_undangan ? (' tanggal ' + formatTglIndo(d.tanggal_surat_undangan)) : '');
          }
          if (d.maksud_perjalanan) container.querySelector('#sp-maksud').value = d.maksud_perjalanan;
          if (d.instansi_tujuan) container.querySelector('#sp-tujuan').value = d.instansi_tujuan;
          if (d.tanggal_berangkat) container.querySelector('#sp-tgl-b').value = d.tanggal_berangkat;
          if (d.tanggal_kembali) container.querySelector('#sp-tgl-k').value = d.tanggal_kembali;
          updateDays();

          if (aiFeedback) {
            aiFeedback.className = 'ai-invite-feedback is-ok';
            aiFeedback.textContent = 'Analisis selesai (' + (resAi.model || 'Gemini') + '). Kolom SPPD terisi otomatis — silakan periksa kembali sebelum cetak.';
            aiFeedback.hidden = false;
          }
          UI.showToast('Surat undangan berhasil dibaca dengan AI.', 'ok');
        } catch (err) {
          if (aiFeedback) {
            aiFeedback.className = 'ai-invite-feedback is-error';
            aiFeedback.textContent = err.message || 'Gagal membaca file undangan dengan AI.';
            aiFeedback.hidden = false;
          }
          UI.showToast(err.message || 'Gagal membaca undangan.', 'danger');
        } finally {
          aiRunBtn.disabled = false;
          if (aiLoading) aiLoading.hidden = true;
        }
      });
    }

    // Pratinjau & Cetak A4 (SPT + SPD) dari isi form via print-preview.js
    directPrintBtn.addEventListener('click', function () {
      var payload = collectPayload();
      if (!payload.maksud_perjalanan || !payload.tempat_tujuan || payload.pelaksana.length === 0) {
        errBox.textContent = 'Maksud perjalanan, tempat tujuan, dan minimal 1 pelaksana wajib diisi sebelum pratinjau.';
        errBox.hidden = false;
        return;
      }
      var noUnd = (container.querySelector('#sp-no-undangan') && container.querySelector('#sp-no-undangan').value.trim()) || '';
      var tglUnd = (container.querySelector('#sp-tgl-undangan') && container.querySelector('#sp-tgl-undangan').value) || '';
      if (!payload.dasar_hukum && noUnd) {
        payload.dasar_hukum = 'Surat Undangan Nomor ' + noUnd + (tglUnd ? (' tanggal ' + formatTglIndo(tglUnd)) : '') + ' perihal ' + payload.maksud_perjalanan + '.';
      }
      errBox.hidden = true;
      openDirectPrintWindow(payload);
    });

    // Simpan Draf
    draftBtn.addEventListener('click', async function () {
      var payload = collectPayload();
      if (!payload.maksud_perjalanan || !payload.tempat_tujuan || payload.pelaksana.length === 0) {
        errBox.textContent = 'Maksud perjalanan, tempat tujuan, dan minimal 1 pelaksana wajib diisi.';
        errBox.hidden = false;
        return;
      }
      errBox.hidden = true;
      draftBtn.disabled = true;
      issueBtn.disabled = true;
      draftBtn.textContent = 'Menyimpan...';
      try {
        await window.SIM004_API.post('sppd.save', payload);
        closeModal();
        UI.showToast('Draf SPPD berhasil disimpan.', 'ok');
        mount(container);
      } catch (err) {
        errBox.textContent = err.message || 'Gagal menyimpan draf SPPD.';
        errBox.hidden = false;
      } finally {
        draftBtn.disabled = false;
        issueBtn.disabled = false;
        draftBtn.textContent = 'Simpan Draf';
      }
    });

    // Terbitkan & Arsip PDF (Google Docs -> Drive privat)
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var payload = collectPayload();
      if (!payload.maksud_perjalanan || !payload.tempat_tujuan || payload.pelaksana.length === 0) {
        errBox.textContent = 'Maksud perjalanan, tempat tujuan, dan minimal 1 pelaksana wajib diisi.';
        errBox.hidden = false;
        return;
      }
      errBox.hidden = true;
      draftBtn.disabled = true;
      issueBtn.disabled = true;
      issueBtn.textContent = 'Menerbitkan PDF (SPT + SPD)...';
      try {
        var res = await window.SIM004_API.post('sppd.generatePdf', payload);
        state.lastPdf = res;
        closeModal();
        UI.showToast('Paket PDF SPPD ' + res.nomor_spt + ' berhasil diterbitkan.', 'ok');
        mount(container);
      } catch (err) {
        errBox.textContent = err.message || 'Gagal menerbitkan paket PDF SPPD.';
        errBox.hidden = false;
      } finally {
        draftBtn.disabled = false;
        issueBtn.disabled = false;
        issueBtn.textContent = 'Simpan Arsip PDF ke Drive';
      }
    });
  }

  return { mount: mount };
})();
