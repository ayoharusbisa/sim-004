/**
 * Modul Generator Surat Keluar Hibrida (8 Template Bawaan + Template Kustom) - Paket B1 (Fase 3A).
 */
window.SIM004_GENERATOR_SURAT = (function () {
  var UI = window.SIM004_UI;
  var state = {
    templates: [],
    gtk: [],
    siswa: [],
    kelas: [],
    bankConfig: { nama_bank: 'Bank Sumut', nomor_rekening_bos: '' },
    selectedTemplateId: '',
    tanggalSurat: '',
    kodeKlasifikasi: '800',
    nomorPreview: '',
    modeTtd: 'TTD_DIGITAL',
    selectedGtkIds: {},
    piketRows: [{ hari_peran: 'Senin', nama_petugas: '', keterangan: '' }],
    lastResult: null,
    submitting: false
  };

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
      state.bankConfig = (res && res.bankConfig) || { nama_bank: 'Bank Sumut', nomor_rekening_bos: '' };
      state.tanggalSurat = (res && res.today) || new Date().toISOString().slice(0, 10);
      var stillValid = state.templates.some(function (t) { return t.id === state.selectedTemplateId; });
      if (state.templates.length > 0 && !stillValid) {
        var first = state.templates[0];
        state.selectedTemplateId = first.id;
        state.kodeKlasifikasi = first.kode_klasifikasi_default || '900';
        state.modeTtd = first.mode_ttd_default || 'TTD_BASAH';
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

  function getSelectedTemplate() {
    return state.templates.find(function (t) { return t.id === state.selectedTemplateId; }) || null;
  }

  function render(container) {
    var tpl = getSelectedTemplate();
    var srcType = tpl ? tpl.sumber_data : 'MANUAL';

    var html = '<div class="form-container stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Generator Surat Keluar</h1><p class="page-desc">' +
      (state.isBendahara
        ? 'Mode Bendahara: penerbitan surat kategori Keuangan (Permohonan Rekening Koran & Cek/Bilyet Giro Bank).'
        : 'Terbitkan surat dinas resmi ber-nomor urut terpadu dan cetak PDF A4 langsung ke arsip Drive privat.') +
      '</p></div>';
    html += '<div class="row-actions">' +
      (state.isBendahara ? '<span class="status-pill status-info">Khusus Keuangan</span>' : '') +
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
    html += '<div class="field"><label for="gen-perihal">Perihal Surat</label><input id="gen-perihal" name="perihal" type="text" value="' + UI.escapeHtml(tpl ? tpl.nama_template : '') + '" required></div>';
    html += '<div class="field"><label for="gen-tujuan">Tujuan Surat</label><input id="gen-tujuan" name="tujuan" type="text" value="' + UI.escapeHtml(srcType === 'BANK' ? ('Pimpinan ' + state.bankConfig.nama_bank) : '') + '" placeholder="Pihak / instansi tujuan"></div>';
    html += '</div>';
    html += '</section>';

    // Bagian 2: Sumber Data Dinamis sesuai template
    html += '<section class="card stack-md">';
    html += '<h2>2. Isian Data Surat (' + UI.escapeHtml(srcType) + ')</h2>';

    if (srcType === 'GTK') {
      html += '<div class="field"><label for="gen-gtk-id">Pilih Guru / GTK (Master GTK)</label><select id="gen-gtk-id" name="id_gtk" required><option value="">-- Pilih GTK --</option>';
      state.gtk.forEach(function (g) {
        html += '<option value="' + UI.escapeHtml(g.id) + '">' + UI.escapeHtml(g.nama_lengkap + (g.nip ? ' - NIP ' + g.nip : '') + (g.pangkat_golongan ? ' (' + g.pangkat_golongan + ')' : '')) + '</option>';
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
      html += '<div class="field"><label>Pilih GTK yang Ditugaskan (bisa lebih dari 1)</label>';
      html += '<div class="table-wrap" style="max-height:220px;"><table class="data-table"><thead><tr><th style="width:40px;">Pilih</th><th>Nama GTK</th><th>NIP</th><th>Jabatan</th></tr></thead><tbody>';
      state.gtk.forEach(function (g) {
        var chk = state.selectedGtkIds[g.id] ? ' checked' : '';
        html += '<tr><td><input type="checkbox" data-gen-gtk-cb="' + UI.escapeHtml(g.id) + '"' + chk + '></td><td>' + UI.escapeHtml(g.nama_lengkap) + '</td><td class="mono">' + UI.escapeHtml(g.nip || '-') + '</td><td>' + UI.escapeHtml(g.jenis_ptk || '-') + '</td></tr>';
      });
      html += '</tbody></table></div></div>';
      html += '<div class="form-grid-2">';
      html += '<div class="field"><label for="gen-f-keg">Nama Kegiatan / Tugas</label><input id="gen-f-keg" data-gf="KEGIATAN" type="text" placeholder="Contoh: Mengikuti Rapat MKKS"></div>';
      html += '<div class="field"><label for="gen-f-ht">Hari / Tanggal</label><input id="gen-f-ht" data-gf="HARI_TANGGAL" type="text" placeholder="Senin, 12 Januari 2027"></div>';
      html += '<div class="field"><label for="gen-f-wkt">Waktu</label><input id="gen-f-wkt" data-gf="WAKTU" type="text" placeholder="08.00 WIB s.d. Selesai"></div>';
      html += '<div class="field"><label for="gen-f-tmp">Tempat</label><input id="gen-f-tmp" data-gf="TEMPAT" type="text" placeholder="Aula Dinas Pendidikan"></div>';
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
    } else if (srcType === 'BANK') {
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
    html += '<div class="row-actions"><button id="gen-submit-btn" type="submit" class="btn btn-primary"' + (state.submitting ? ' disabled' : '') + '>' +
      (state.submitting ? 'Menerbitkan & Membuat PDF...' : 'Terbitkan & Cetak PDF') + '</button></div>';
    html += '</section>';

    html += '</form></div>';
    container.innerHTML = html;
    bindEvents(container);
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
        var tpl = getSelectedTemplate();
        if (tpl) {
          state.kodeKlasifikasi = tpl.kode_klasifikasi_default || '800';
          state.modeTtd = tpl.mode_ttd_default || 'TTD_DIGITAL';
        }
        render(container);
        refreshNumberPreview(container);
      });
    }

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
    if (modeSelect) {
      modeSelect.addEventListener('change', function () { state.modeTtd = modeSelect.value; });
    }

    container.querySelectorAll('[data-gen-gtk-cb]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var id = cb.getAttribute('data-gen-gtk-cb');
        if (cb.checked) state.selectedGtkIds[id] = true;
        else delete state.selectedGtkIds[id];
      });
    });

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
        if (state.piketRows.length > 1) {
          state.piketRows.splice(idx, 1);
          render(container);
        }
      });
    });

    var form = container.querySelector('#gen-form');
    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        var errBox = container.querySelector('#gen-error');
        var tpl = getSelectedTemplate();
        if (!tpl) return;

        var customFields = {};
        container.querySelectorAll('[data-gf]').forEach(function (el) {
          customFields[el.getAttribute('data-gf')] = el.value.trim();
        });

        var payload = {
          id_template: tpl.id,
          tanggal_surat: container.querySelector('#gen-tgl').value,
          kode_klasifikasi: container.querySelector('#gen-kode').value.trim(),
          manual_nomor_lengkap: container.querySelector('#gen-nomor').value.trim(),
          perihal: container.querySelector('#gen-perihal').value.trim(),
          tujuan: container.querySelector('#gen-tujuan').value.trim(),
          mode_ttd: container.querySelector('#gen-mode-ttd').value,
          fields: customFields
        };

        if (tpl.sumber_data === 'GTK') {
          payload.id_gtk = container.querySelector('#gen-gtk-id').value;
          if (!payload.id_gtk) { errBox.textContent = 'Pilih GTK terlebih dahulu.'; errBox.hidden = false; return; }
        } else if (tpl.sumber_data === 'SISWA') {
          payload.id_siswa = container.querySelector('#gen-siswa-id').value;
          if (!payload.id_siswa) { errBox.textContent = 'Pilih Siswa terlebih dahulu.'; errBox.hidden = false; return; }
        } else if (tpl.sumber_data === 'MULTI_GTK') {
          payload.gtkIds = Object.keys(state.selectedGtkIds).filter(function (k) { return state.selectedGtkIds[k]; });
          if (payload.gtkIds.length === 0) { errBox.textContent = 'Pilih minimal 1 GTK yang ditugaskan.'; errBox.hidden = false; return; }
        } else if (tpl.sumber_data === 'MULTI_PIKET') {
          payload.piketRows = state.piketRows.filter(function (r) { return r.hari_peran || r.nama_petugas; });
          if (payload.piketRows.length === 0) { errBox.textContent = 'Isi minimal 1 baris petugas / piket.'; errBox.hidden = false; return; }
        } else if (tpl.sumber_data === 'BANK') {
          payload.nama_bank = container.querySelector('#gen-bank').value.trim();
          payload.nomor_rekening_bos = container.querySelector('#gen-norek').value.trim();
        }

        errBox.hidden = true;
        state.submitting = true;
        render(container);

        try {
          var res = await window.SIM004_API.post('persuratan.sk.generatePdf', payload);
          state.lastResult = res;
          UI.showToast('Surat ' + res.nomor_surat_lengkap + ' berhasil diterbitkan.', 'ok');
          await refreshNumberPreview(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal menerbitkan surat keluar.', 'danger');
        } finally {
          state.submitting = false;
          render(container);
        }
      });
    }
  }

  return { mount: mount };
})();
