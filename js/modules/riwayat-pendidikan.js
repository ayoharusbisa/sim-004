/**
 * Modul Riwayat Pendidikan Siswa (Pencarian + Linimasa/Tabel + Catatan Manual) - Fase 2B.
 */
window.SIM004_RIWAYAT_PENDIDIKAN = (function () {
  var UI = window.SIM004_UI;
  var state = { items: [], siswa: [], kelas: [], tahunPelajaran: [], search: '', filterJenis: '' };

  function renderSkeleton(container) {
    container.innerHTML =
      '<div class="stack-lg">' +
      '<div class="skeleton" style="width:240px;height:32px;"></div>' +
      '<div class="card"><div class="skeleton" style="width:100%;height:200px;"></div></div>' +
      '</div>';
  }

  async function mount(container) {
    renderSkeleton(container);
    try {
      var res = await window.SIM004_API.post('bisd.riwayat.list', {});
      state.items = (res && res.items) || [];
      state.siswa = (res && res.siswa) || [];
      state.kelas = (res && res.kelas) || [];
      state.tahunPelajaran = (res && res.tahunPelajaran) || [];
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Riwayat Pendidikan',
        err.message || 'Tidak dapat membaca Riwayat_Pendidikan.',
        function () { mount(container); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function kejadianBadge(j) {
    if (j === 'Masuk' || j === 'Naik Kelas' || j === 'Mutasi Masuk') return '<span class="status-pill status-ok">' + UI.escapeHtml(j) + '</span>';
    if (j === 'Lulus') return '<span class="status-pill status-info">' + UI.escapeHtml(j) + '</span>';
    if (j === 'DO' || j === 'Mutasi Keluar') return '<span class="status-pill status-danger">' + UI.escapeHtml(j) + '</span>';
    return '<span class="status-pill status-warn">' + UI.escapeHtml(j || '-') + '</span>';
  }

  function render(container) {
    var q = state.search.toLowerCase();
    var filtered = state.items.filter(function (r) {
      if (state.filterJenis && r.jenis_kejadian !== state.filterJenis) return false;
      if (q) {
        var hay = (r.nama_siswa + ' ' + r.nisn_siswa + ' ' + r.nama_kelas_snapshot + ' ' + r.keterangan).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Riwayat Pendidikan</h1><p class="page-desc">Linimasa perjalanan akademik siswa (Masuk, Naik Kelas, Mutasi, hingga Lulus).</p></div>';
    html += '<div class="row-actions">';
    html += '<button id="rwt-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button>';
    html += '<button id="rwt-add-btn" type="button" class="btn btn-primary">Tambah Catatan Manual</button>';
    html += '</div></div>';

    html += '<section class="card stack-md">';
    html += '<div class="filter-bar">';
    html += '<div class="field"><label for="rwt-search">Cari Siswa / Keterangan</label><input id="rwt-search" type="search" value="' + UI.escapeHtml(state.search) + '" placeholder="Nama siswa, NISN, kelas, keterangan..."></div>';
    html += '<div class="field"><label for="rwt-filter-jenis">Filter Kejadian</label><select id="rwt-filter-jenis"><option value="">Semua Kejadian</option>';
    ['Masuk', 'Naik Kelas', 'Tinggal Kelas', 'Mutasi Masuk', 'Mutasi Keluar', 'Lulus', 'DO'].forEach(function (j) {
      html += '<option value="' + j + '"' + (state.filterJenis === j ? ' selected' : '') + '>' + j + '</option>';
    });
    html += '</select></div>';
    html += '</div>';

    if (filtered.length === 0) {
      html += '<div class="empty-state">';
      html += '<h3>Belum ada catatan riwayat pendidikan</h3>';
      html += '<p>Riwayat tercatat otomatis saat konversi PPDB, kenaikan kelas, mutasi, atau kelulusan, maupun dapat ditambah manual.</p>';
      html += '<button id="rwt-empty-add-btn" type="button" class="btn btn-primary">Tambah Catatan Manual</button>';
      html += '</div>';
    } else {
      html += '<div class="table-wrap"><table class="data-table">';
      html += '<thead><tr><th>Tanggal</th><th>Siswa</th><th>Kejadian</th><th>Kelas & TP Snapshot</th><th>Keterangan</th><th>Aksi</th></tr></thead><tbody>';
      filtered.forEach(function (r) {
        html += '<tr>';
        html += '<td class="tabular">' + UI.escapeHtml(r.tanggal || '-') + '</td>';
        html += '<td><strong>' + UI.escapeHtml(r.nama_siswa) + '</strong><div class="field-hint mono">' + UI.escapeHtml(r.nisn_siswa || '-') + '</div></td>';
        html += '<td>' + kejadianBadge(r.jenis_kejadian) + '</td>';
        html += '<td>' + UI.escapeHtml(r.nama_kelas_snapshot || '-') + '<div class="field-hint">' + UI.escapeHtml(r.tahun_pelajaran_snapshot || '') + '</div></td>';
        html += '<td>' + UI.escapeHtml(r.keterangan || '-') + '</td>';
        html += '<td><div class="table-actions">';
        html += '<button type="button" class="btn btn-secondary btn-sm" data-rwt-edit="' + UI.escapeHtml(r.id) + '">Edit</button>';
        html += '<button type="button" class="btn btn-danger btn-sm" data-rwt-del="' + UI.escapeHtml(r.id) + '">Hapus</button>';
        html += '</div></td></tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</section>';

    // Modal Riwayat Manual
    html += '<div id="rwt-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="rwt-modal-title" hidden>';
    html += '<div class="modal-dialog">';
    html += '<div class="modal-header"><h2 id="rwt-modal-title">Tambah Riwayat Pendidikan</h2>';
    html += '<button id="rwt-modal-close" type="button" class="btn btn-ghost icon-btn" aria-label="Tutup modal"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>';
    html += '<form id="rwt-form" class="modal-body stack-md" novalidate>';
    html += '<input name="id" type="hidden">';
    html += '<div class="field"><label for="rwt-siswa">Siswa</label><select id="rwt-siswa" name="id_siswa" required><option value="">-- Pilih Siswa --</option>';
    state.siswa.forEach(function (s) {
      html += '<option value="' + UI.escapeHtml(s.id) + '">' + UI.escapeHtml(s.nama_lengkap + (s.nisn ? ' (' + s.nisn + ')' : '')) + '</option>';
    });
    html += '</select></div>';
    html += '<div class="form-grid-2">';
    html += '<div class="field"><label for="rwt-jenis">Jenis Kejadian</label><select id="rwt-jenis" name="jenis_kejadian">';
    ['Masuk', 'Naik Kelas', 'Tinggal Kelas', 'Mutasi Masuk', 'Mutasi Keluar', 'Lulus', 'DO'].forEach(function (j) {
      html += '<option value="' + j + '">' + j + '</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label for="rwt-tgl">Tanggal</label><input id="rwt-tgl" name="tanggal" type="date"></div>';
    html += '<div class="field"><label for="rwt-tp">Tahun Pelajaran</label><select id="rwt-tp" name="id_tahun_pelajaran"><option value="">-- Opsional --</option>';
    state.tahunPelajaran.forEach(function (tp) {
      html += '<option value="' + UI.escapeHtml(tp.id) + '">' + UI.escapeHtml(tp.tahun_pelajaran + ' (' + tp.semester + ')') + '</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label for="rwt-kelas">Kelas</label><select id="rwt-kelas" name="id_kelas"><option value="">-- Opsional --</option>';
    state.kelas.forEach(function (k) {
      html += '<option value="' + UI.escapeHtml(k.id) + '">' + UI.escapeHtml(k.nama_kelas) + '</option>';
    });
    html += '</select></div>';
    html += '</div>';
    html += '<div class="field"><label for="rwt-ket">Keterangan</label><textarea id="rwt-ket" name="keterangan"></textarea></div>';
    html += '<div id="rwt-error" class="inline-alert inline-alert-danger" role="alert" hidden></div>';
    html += '<div class="modal-footer"><button id="rwt-cancel" type="button" class="btn btn-secondary">Batal</button><button id="rwt-submit" type="submit" class="btn btn-primary">Simpan Catatan</button></div>';
    html += '</form></div></div>';

    html += '</div>';
    container.innerHTML = html;
    bindEvents(container);
  }

  function bindEvents(container) {
    var modal = container.querySelector('#rwt-modal');
    var form = container.querySelector('#rwt-form');
    var errBox = container.querySelector('#rwt-error');
    var titleEl = container.querySelector('#rwt-modal-title');
    var submitBtn = container.querySelector('#rwt-submit');

    function closeModal() { modal.hidden = true; form.reset(); errBox.hidden = true; }
    function openModal(item) {
      form.reset();
      errBox.hidden = true;
      titleEl.textContent = item ? 'Edit Riwayat Pendidikan' : 'Tambah Riwayat Pendidikan';
      ['id', 'id_siswa', 'jenis_kejadian', 'tanggal', 'id_tahun_pelajaran', 'id_kelas', 'keterangan'].forEach(function (k) {
        if (form.elements[k]) form.elements[k].value = item ? (item[k] || '') : '';
      });
      if (!item) form.elements.jenis_kejadian.value = 'Masuk';
      modal.hidden = false;
    }

    var searchEl = container.querySelector('#rwt-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.search = searchEl.value;
        var pos = searchEl.selectionStart;
        render(container);
        var next = container.querySelector('#rwt-search');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }
    container.querySelector('#rwt-filter-jenis').addEventListener('change', function (e) { state.filterJenis = e.target.value; render(container); });
    container.querySelector('#rwt-refresh-btn').addEventListener('click', function () { mount(container); });
    container.querySelector('#rwt-add-btn').addEventListener('click', function () { openModal(null); });
    var emptyAdd = container.querySelector('#rwt-empty-add-btn');
    if (emptyAdd) emptyAdd.addEventListener('click', function () { openModal(null); });
    container.querySelector('#rwt-modal-close').addEventListener('click', closeModal);
    container.querySelector('#rwt-cancel').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    container.querySelectorAll('[data-rwt-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var found = state.items.find(function (x) { return x.id === btn.getAttribute('data-rwt-edit'); });
        if (found) openModal(found);
      });
    });

    container.querySelectorAll('[data-rwt-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        if (!window.confirm('Hapus catatan riwayat pendidikan ini?')) return;
        btn.disabled = true;
        try {
          await window.SIM004_API.post('bisd.riwayat.delete', { id: btn.getAttribute('data-rwt-del') });
          UI.showToast('Catatan riwayat dihapus.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus riwayat.', 'danger');
          btn.disabled = false;
        }
      });
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      var payload = {};
      fd.forEach(function (v, k) { payload[k] = String(v).trim(); });
      if (!payload.id_siswa) {
        errBox.textContent = 'Siswa wajib dipilih.';
        errBox.hidden = false;
        return;
      }
      errBox.hidden = true;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Menyimpan...';
      try {
        await window.SIM004_API.post('bisd.riwayat.save', payload);
        closeModal();
        UI.showToast('Catatan riwayat berhasil disimpan.', 'ok');
        mount(container);
      } catch (err) {
        errBox.textContent = err.message || 'Gagal menyimpan riwayat.';
        errBox.hidden = false;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Simpan Catatan';
      }
    });
  }

  return { mount: mount };
})();
