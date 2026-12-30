/**
 * Modul Penerimaan Siswa Baru (PPDB) - Fase 2B.
 * Tabel, filter status/tahun pelajaran, form CRUD, dan tombol "Terima & Jadikan Siswa".
 */
window.SIM004_PPDB = (function () {
  var UI = window.SIM004_UI;
  var state = { items: [], tahunPelajaran: [], kelas: [], search: '', filterTp: '', filterStatus: '' };

  function renderSkeleton(container) {
    container.innerHTML =
      '<div class="stack-lg">' +
      '<div class="skeleton" style="width:260px;height:32px;"></div>' +
      '<div class="card"><div class="skeleton" style="width:100%;height:200px;"></div></div>' +
      '</div>';
  }

  async function mount(container) {
    renderSkeleton(container);
    try {
      var res = await window.SIM004_API.post('bisd.ppdb.list', {});
      state.items = (res && res.items) || [];
      state.tahunPelajaran = (res && res.tahunPelajaran) || [];
      state.kelas = (res && res.kelas) || [];
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Data PPDB',
        err.message || 'Tidak dapat membaca Master_PPDB.',
        function () { mount(container); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function statusBadge(st) {
    if (st === 'Diterima') return '<span class="status-pill status-ok">Diterima</span>';
    if (st === 'Verifikasi') return '<span class="status-pill status-info">Verifikasi</span>';
    if (st === 'Ditolak') return '<span class="status-pill status-danger">Ditolak</span>';
    return '<span class="status-pill status-warn">' + UI.escapeHtml(st || 'Daftar') + '</span>';
  }

  function render(container) {
    var q = state.search.toLowerCase();
    var filtered = state.items.filter(function (p) {
      if (state.filterTp && p.id_tahun_pelajaran !== state.filterTp) return false;
      if (state.filterStatus && p.status_seleksi !== state.filterStatus) return false;
      if (q) {
        var hay = (p.no_pendaftaran + ' ' + p.nama_lengkap + ' ' + p.nisn + ' ' + p.asal_sekolah + ' ' + p.nama_ortu).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Penerimaan Siswa Baru (PPDB)</h1><p class="page-desc">Kelola pendaftaran calon peserta didik dan konversi pendaftar Diterima ke Data Induk Siswa.</p></div>';
    html += '<div class="row-actions">';
    html += '<button id="ppdb-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button>';
    html += '<button id="ppdb-add-btn" type="button" class="btn btn-primary">Tambah Pendaftar</button>';
    html += '</div></div>';

    html += '<section class="card stack-md">';
    html += '<div class="filter-bar">';
    html += '<div class="field"><label for="ppdb-search">Cari Pendaftar</label><input id="ppdb-search" type="search" value="' + UI.escapeHtml(state.search) + '" placeholder="No. pendaftaran, nama, NISN, asal SD..."></div>';
    html += '<div class="field"><label for="ppdb-filter-tp">Tahun Pelajaran</label><select id="ppdb-filter-tp"><option value="">Semua Tahun Pelajaran</option>';
    state.tahunPelajaran.forEach(function (tp) {
      html += '<option value="' + UI.escapeHtml(tp.id) + '"' + (state.filterTp === tp.id ? ' selected' : '') + '>' + UI.escapeHtml(tp.tahun_pelajaran + ' (' + tp.semester + ')') + '</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label for="ppdb-filter-st">Status Seleksi</label><select id="ppdb-filter-st"><option value="">Semua Status</option>';
    ['Daftar', 'Verifikasi', 'Diterima', 'Cadangan', 'Ditolak'].forEach(function (st) {
      html += '<option value="' + st + '"' + (state.filterStatus === st ? ' selected' : '') + '>' + st + '</option>';
    });
    html += '</select></div>';
    html += '</div>';

    if (filtered.length === 0) {
      html += '<div class="empty-state">';
      html += '<h3>Belum ada pendaftar PPDB</h3>';
      html += '<p>Tambahkan calon peserta didik baru atau ubah filter pencarian di atas.</p>';
      html += '<button id="ppdb-empty-add-btn" type="button" class="btn btn-primary">Tambah Pendaftar</button>';
      html += '</div>';
    } else {
      html += '<div class="table-wrap"><table class="data-table">';
      html += '<thead><tr><th>No. Daftar</th><th>Calon Siswa</th><th>Asal Sekolah</th><th>Jalur</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
      filtered.forEach(function (p) {
        html += '<tr>';
        html += '<td class="mono">' + UI.escapeHtml(p.no_pendaftaran || '-') + '<div class="field-hint">' + UI.escapeHtml(p.tanggal_daftar || '') + '</div></td>';
        html += '<td><strong>' + UI.escapeHtml(p.nama_lengkap) + '</strong><div class="field-hint mono">NISN: ' + UI.escapeHtml(p.nisn || '-') + ' | ' + UI.escapeHtml(p.jk || 'L') + '</div></td>';
        html += '<td>' + UI.escapeHtml(p.asal_sekolah || '-') + '<div class="field-hint">Ortu: ' + UI.escapeHtml(p.nama_ortu || '-') + '</div></td>';
        html += '<td>' + UI.escapeHtml(p.jalur || '-') + '</td>';
        html += '<td>' + statusBadge(p.status_seleksi) + (p.id_siswa_terbentuk ? '<div class="field-hint">Sudah jadi siswa</div>' : '') + '</td>';
        html += '<td><div class="table-actions">';
        if (p.status_seleksi === 'Diterima' && !p.id_siswa_terbentuk) {
          html += '<button type="button" class="btn btn-primary btn-sm" data-ppdb-convert="' + UI.escapeHtml(p.id) + '">Terima & Jadikan Siswa</button>';
        }
        html += '<button type="button" class="btn btn-secondary btn-sm" data-ppdb-edit="' + UI.escapeHtml(p.id) + '">Edit</button>';
        html += '<button type="button" class="btn btn-danger btn-sm" data-ppdb-del="' + UI.escapeHtml(p.id) + '">Hapus</button>';
        html += '</div></td></tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</section>';

    // Modal Form PPDB
    html += '<div id="ppdb-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="ppdb-modal-title" hidden>';
    html += '<div class="modal-dialog modal-dialog-lg">';
    html += '<div class="modal-header"><h2 id="ppdb-modal-title">Tambah Pendaftar PPDB</h2>';
    html += '<button id="ppdb-modal-close" type="button" class="btn btn-ghost icon-btn" aria-label="Tutup modal"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>';
    html += '<form id="ppdb-form" class="modal-body stack-md" novalidate>';
    html += '<input name="id" type="hidden">';
    html += '<div class="form-grid-2">';
    html += '<div class="field"><label for="ppdb-tp">Tahun Pelajaran</label><select id="ppdb-tp" name="id_tahun_pelajaran"><option value="">-- Pilih TP --</option>';
    state.tahunPelajaran.forEach(function (tp) {
      html += '<option value="' + UI.escapeHtml(tp.id) + '">' + UI.escapeHtml(tp.tahun_pelajaran + ' (' + tp.semester + ')') + '</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label for="ppdb-no">No. Pendaftaran (opsional, otomatis bila kosong)</label><input id="ppdb-no" name="no_pendaftaran" type="text"></div>';
    html += '<div class="field"><label for="ppdb-tgl">Tanggal Daftar</label><input id="ppdb-tgl" name="tanggal_daftar" type="date"></div>';
    html += '<div class="field"><label for="ppdb-nama">Nama Lengkap</label><input id="ppdb-nama" name="nama_lengkap" type="text" required></div>';
    html += '<div class="field"><label for="ppdb-nisn">NISN</label><input id="ppdb-nisn" name="nisn" type="text"></div>';
    html += '<div class="field"><label for="ppdb-nik">NIK</label><input id="ppdb-nik" name="nik" type="text"></div>';
    html += '<div class="field"><label for="ppdb-jk">Jenis Kelamin</label><select id="ppdb-jk" name="jk"><option value="L">Laki-laki (L)</option><option value="P">Perempuan (P)</option></select></div>';
    html += '<div class="field"><label for="ppdb-agama">Agama</label><input id="ppdb-agama" name="agama" type="text"></div>';
    html += '<div class="field"><label for="ppdb-tmp">Tempat Lahir</label><input id="ppdb-tmp" name="tempat_lahir" type="text"></div>';
    html += '<div class="field"><label for="ppdb-tl">Tanggal Lahir</label><input id="ppdb-tl" name="tanggal_lahir" type="date"></div>';
    html += '<div class="field"><label for="ppdb-asal">Asal Sekolah (SD/MI)</label><input id="ppdb-asal" name="asal_sekolah" type="text"></div>';
    html += '<div class="field"><label for="ppdb-ortu">Nama Orang Tua / Wali</label><input id="ppdb-ortu" name="nama_ortu" type="text"></div>';
    html += '<div class="field"><label for="ppdb-hp">No. HP Orang Tua</label><input id="ppdb-hp" name="no_hp_ortu" type="text"></div>';
    html += '<div class="field"><label for="ppdb-jalur">Jalur PPDB</label><select id="ppdb-jalur" name="jalur"><option value="Zonasi">Zonasi</option><option value="Afirmasi">Afirmasi</option><option value="Prestasi">Prestasi</option><option value="Perpindahan Orang Tua">Perpindahan Orang Tua</option></select></div>';
    html += '<div class="field"><label for="ppdb-st">Status Seleksi</label><select id="ppdb-st" name="status_seleksi"><option value="Daftar">Daftar</option><option value="Verifikasi">Verifikasi</option><option value="Diterima">Diterima</option><option value="Cadangan">Cadangan</option><option value="Ditolak">Ditolak</option></select></div>';
    html += '</div>';
    html += '<div class="field"><label for="ppdb-alamat">Alamat</label><textarea id="ppdb-alamat" name="alamat"></textarea></div>';
    html += '<div class="field"><label for="ppdb-catatan">Catatan</label><input id="ppdb-catatan" name="catatan" type="text"></div>';
    html += '<div id="ppdb-error" class="inline-alert inline-alert-danger" role="alert" hidden></div>';
    html += '<div class="modal-footer"><button id="ppdb-cancel" type="button" class="btn btn-secondary">Batal</button><button id="ppdb-submit" type="submit" class="btn btn-primary">Simpan Pendaftar</button></div>';
    html += '</form></div></div>';

    // Modal Konversi ke Siswa
    html += '<div id="ppdb-conv-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="ppdb-conv-title" hidden>';
    html += '<div class="modal-dialog">';
    html += '<div class="modal-header"><h2 id="ppdb-conv-title">Terima & Jadikan Siswa</h2>';
    html += '<button id="ppdb-conv-close" type="button" class="btn btn-ghost icon-btn" aria-label="Tutup modal"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>';
    html += '<form id="ppdb-conv-form" class="modal-body stack-md" novalidate>';
    html += '<input id="ppdb-conv-id" type="hidden">';
    html += '<p id="ppdb-conv-desc" class="text-secondary"></p>';
    html += '<div class="field"><label for="ppdb-conv-kelas">Tempatkan di Kelas (Opsional)</label><select id="ppdb-conv-kelas"><option value="">-- Belum Ditempatkan --</option>';
    state.kelas.forEach(function (k) {
      html += '<option value="' + UI.escapeHtml(k.id) + '">' + UI.escapeHtml(k.nama_kelas + ' (Tingkat ' + k.tingkat + ')') + '</option>';
    });
    html += '</select></div>';
    html += '<div id="ppdb-conv-err" class="inline-alert inline-alert-danger" role="alert" hidden></div>';
    html += '<div class="modal-footer"><button id="ppdb-conv-cancel" type="button" class="btn btn-secondary">Batal</button><button id="ppdb-conv-submit" type="submit" class="btn btn-primary">Konversi Menjadi Siswa</button></div>';
    html += '</form></div></div>';

    html += '</div>';
    container.innerHTML = html;
    bindEvents(container);
  }

  function bindEvents(container) {
    var modal = container.querySelector('#ppdb-modal');
    var form = container.querySelector('#ppdb-form');
    var errBox = container.querySelector('#ppdb-error');
    var titleEl = container.querySelector('#ppdb-modal-title');
    var submitBtn = container.querySelector('#ppdb-submit');

    function closeModal() { if (modal) modal.hidden = true; if (form) form.reset(); if (errBox) errBox.hidden = true; }
    function openModal(item) {
      form.reset();
      errBox.hidden = true;
      titleEl.textContent = item ? 'Edit Pendaftar PPDB' : 'Tambah Pendaftar PPDB';
      var activeTp = state.tahunPelajaran.find(function (t) { return t.status_aktif; });
      var keys = [
        'id', 'id_tahun_pelajaran', 'no_pendaftaran', 'tanggal_daftar', 'nama_lengkap',
        'nisn', 'nik', 'jk', 'tempat_lahir', 'tanggal_lahir', 'agama', 'alamat',
        'asal_sekolah', 'nama_ortu', 'no_hp_ortu', 'jalur', 'status_seleksi', 'catatan'
      ];
      keys.forEach(function (k) {
        if (form.elements[k]) form.elements[k].value = item ? (item[k] || '') : '';
      });
      if (!item) {
        form.elements.jk.value = 'L';
        form.elements.jalur.value = 'Zonasi';
        form.elements.status_seleksi.value = 'Daftar';
        if (activeTp) form.elements.id_tahun_pelajaran.value = activeTp.id;
      }
      modal.hidden = false;
      form.elements.nama_lengkap.focus();
    }

    var searchEl = container.querySelector('#ppdb-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.search = searchEl.value;
        var pos = searchEl.selectionStart;
        render(container);
        var next = container.querySelector('#ppdb-search');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }
    var fTp = container.querySelector('#ppdb-filter-tp');
    if (fTp) fTp.addEventListener('change', function () { state.filterTp = fTp.value; render(container); });
    var fSt = container.querySelector('#ppdb-filter-st');
    if (fSt) fSt.addEventListener('change', function () { state.filterStatus = fSt.value; render(container); });

    container.querySelector('#ppdb-refresh-btn').addEventListener('click', function () { mount(container); });
    container.querySelector('#ppdb-add-btn').addEventListener('click', function () { openModal(null); });
    var emptyAdd = container.querySelector('#ppdb-empty-add-btn');
    if (emptyAdd) emptyAdd.addEventListener('click', function () { openModal(null); });
    container.querySelector('#ppdb-modal-close').addEventListener('click', closeModal);
    container.querySelector('#ppdb-cancel').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    container.querySelectorAll('[data-ppdb-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var found = state.items.find(function (x) { return x.id === btn.getAttribute('data-ppdb-edit'); });
        if (found) openModal(found);
      });
    });

    container.querySelectorAll('[data-ppdb-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        if (!window.confirm('Hapus data pendaftar PPDB ini?')) return;
        btn.disabled = true;
        try {
          await window.SIM004_API.post('bisd.ppdb.delete', { id: btn.getAttribute('data-ppdb-del') });
          UI.showToast('Data pendaftar PPDB dihapus.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus data PPDB.', 'danger');
          btn.disabled = false;
        }
      });
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      var payload = {};
      fd.forEach(function (v, k) { payload[k] = String(v).trim(); });
      if (!payload.nama_lengkap) {
        errBox.textContent = 'Nama lengkap wajib diisi.';
        errBox.hidden = false;
        return;
      }
      errBox.hidden = true;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Menyimpan...';
      try {
        await window.SIM004_API.post('bisd.ppdb.save', payload);
        closeModal();
        UI.showToast('Data pendaftar PPDB berhasil disimpan.', 'ok');
        mount(container);
      } catch (err) {
        errBox.textContent = err.message || 'Gagal menyimpan data PPDB.';
        errBox.hidden = false;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Simpan Pendaftar';
      }
    });

    // Konversi PPDB -> Siswa
    var convModal = container.querySelector('#ppdb-conv-modal');
    var convForm = container.querySelector('#ppdb-conv-form');
    var convErr = container.querySelector('#ppdb-conv-err');
    var convSubmit = container.querySelector('#ppdb-conv-submit');

    function closeConv() { convModal.hidden = true; convErr.hidden = true; }
    container.querySelector('#ppdb-conv-close').addEventListener('click', closeConv);
    container.querySelector('#ppdb-conv-cancel').addEventListener('click', closeConv);
    convModal.addEventListener('click', function (e) { if (e.target === convModal) closeConv(); });

    container.querySelectorAll('[data-ppdb-convert]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = state.items.find(function (x) { return x.id === btn.getAttribute('data-ppdb-convert'); });
        if (!p) return;
        container.querySelector('#ppdb-conv-id').value = p.id;
        container.querySelector('#ppdb-conv-desc').innerHTML =
          'Konversi pendaftar <strong>' + UI.escapeHtml(p.nama_lengkap) + '</strong> (' + UI.escapeHtml(p.no_pendaftaran) + ') menjadi Data Induk Siswa aktif, membuat data Orang Tua awal, serta mencatat Riwayat Pendidikan "Masuk".';
        convErr.hidden = true;
        convModal.hidden = false;
      });
    });

    convForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      convErr.hidden = true;
      convSubmit.disabled = true;
      convSubmit.textContent = 'Memproses...';
      try {
        await window.SIM004_API.post('bisd.ppdb.convertToSiswa', {
          id: container.querySelector('#ppdb-conv-id').value,
          id_kelas_aktif: container.querySelector('#ppdb-conv-kelas').value
        });
        closeConv();
        UI.showToast('Pendaftar berhasil dikonversi menjadi Siswa Aktif.', 'ok');
        mount(container);
      } catch (err) {
        convErr.textContent = err.message || 'Gagal mengonversi pendaftar.';
        convErr.hidden = false;
      } finally {
        convSubmit.disabled = false;
        convSubmit.textContent = 'Konversi Menjadi Siswa';
      }
    });
  }

  return { mount: mount };
})();
