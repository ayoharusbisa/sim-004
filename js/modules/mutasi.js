/**
 * Modul Mutasi Siswa (Tab Masuk & Keluar, Otomatis Update Status Siswa & Riwayat) - Fase 2B.
 */
window.SIM004_MUTASI = (function () {
  var UI = window.SIM004_UI;
  var state = { items: [], siswa: [], kelas: [], tab: 'Semua', search: '' };

  function renderSkeleton(container) {
    container.innerHTML =
      '<div class="stack-lg">' +
      '<div class="skeleton" style="width:200px;height:32px;"></div>' +
      '<div class="card"><div class="skeleton" style="width:100%;height:200px;"></div></div>' +
      '</div>';
  }

  async function mount(container) {
    renderSkeleton(container);
    try {
      var res = await window.SIM004_API.post('bisd.mutasi.list', {});
      state.items = (res && res.items) || [];
      state.siswa = (res && res.siswa) || [];
      state.kelas = (res && res.kelas) || [];
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Data Mutasi',
        err.message || 'Tidak dapat membaca Data_Mutasi.',
        function () { mount(container); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function render(container) {
    var q = state.search.toLowerCase();
    var filtered = state.items.filter(function (m) {
      if (state.tab !== 'Semua' && m.jenis_mutasi !== state.tab) return false;
      if (q) {
        var hay = (m.nama_siswa + ' ' + m.nisn_siswa + ' ' + m.sekolah_asal_tujuan + ' ' + m.no_surat_mutasi).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Mutasi Siswa</h1><p class="page-desc">Catat perpindahan siswa Masuk dan Keluar. Status Master Siswa dan Riwayat Pendidikan diperbarui otomatis.</p></div>';
    html += '<div class="row-actions">';
    html += '<button id="mts-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button>';
    html += '<button id="mts-add-btn" type="button" class="btn btn-primary">Catat Mutasi</button>';
    html += '</div></div>';

    html += '<div class="tab-bar" role="tablist">';
    ['Semua', 'Keluar', 'Masuk'].forEach(function (t) {
      html += '<button type="button" class="tab-btn' + (state.tab === t ? ' is-active' : '') + '" data-mts-tab="' + t + '" role="tab">' + (t === 'Semua' ? 'Semua Mutasi' : 'Mutasi ' + t) + '</button>';
    });
    html += '</div>';

    html += '<section class="card stack-md">';
    html += '<div class="filter-bar">';
    html += '<div class="field"><label for="mts-search">Cari Mutasi</label><input id="mts-search" type="search" value="' + UI.escapeHtml(state.search) + '" placeholder="Nama siswa, NISN, sekolah tujuan/asal, no. surat..."></div>';
    html += '</div>';

    if (filtered.length === 0) {
      html += '<div class="empty-state"><h3>Belum ada data mutasi</h3><p>Klik tombol Catat Mutasi untuk mencatat siswa pindah masuk atau pindah keluar.</p><button id="mts-empty-add-btn" type="button" class="btn btn-primary">Catat Mutasi</button></div>';
    } else {
      html += '<div class="table-wrap"><table class="data-table">';
      html += '<thead><tr><th>Tanggal</th><th>Jenis</th><th>Siswa</th><th>Sekolah Asal / Tujuan</th><th>No. Surat</th><th>Alasan</th><th>Aksi</th></tr></thead><tbody>';
      filtered.forEach(function (m) {
        var badge = m.jenis_mutasi === 'Masuk'
          ? '<span class="status-pill status-ok">Masuk</span>'
          : '<span class="status-pill status-warn">Keluar</span>';
        html += '<tr>';
        html += '<td class="tabular">' + UI.escapeHtml(m.tanggal_mutasi || '-') + '</td>';
        html += '<td>' + badge + '</td>';
        html += '<td><strong>' + UI.escapeHtml(m.nama_siswa) + '</strong><div class="field-hint">' + UI.escapeHtml(m.kelas_saat_mutasi || '-') + '</div></td>';
        html += '<td>' + UI.escapeHtml(m.sekolah_asal_tujuan || '-') + '</td>';
        html += '<td class="mono">' + UI.escapeHtml(m.no_surat_mutasi || '-') + '</td>';
        html += '<td>' + UI.escapeHtml(m.alasan || '-') + '</td>';
        html += '<td><div class="table-actions">';
        html += '<button type="button" class="btn btn-secondary btn-sm" data-mts-edit="' + UI.escapeHtml(m.id) + '">Edit</button>';
        html += '<button type="button" class="btn btn-danger btn-sm" data-mts-del="' + UI.escapeHtml(m.id) + '">Hapus</button>';
        html += '</div></td></tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</section>';

    // Modal Form Mutasi
    html += '<div id="mts-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="mts-modal-title" hidden>';
    html += '<div class="modal-dialog">';
    html += '<div class="modal-header"><h2 id="mts-modal-title">Catat Mutasi Siswa</h2>';
    html += '<button id="mts-modal-close" type="button" class="btn btn-ghost icon-btn" aria-label="Tutup modal"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>';
    html += '<form id="mts-form" class="modal-body stack-md" novalidate>';
    html += '<input name="id" type="hidden">';
    html += '<div class="field"><label for="mts-siswa">Pilih Siswa</label><select id="mts-siswa" name="id_siswa" required><option value="">-- Pilih Siswa --</option>';
    state.siswa.forEach(function (s) {
      html += '<option value="' + UI.escapeHtml(s.id) + '">' + UI.escapeHtml(s.nama_lengkap + (s.nisn ? ' (' + s.nisn + ')' : '') + ' [' + s.status + ']') + '</option>';
    });
    html += '</select></div>';
    html += '<div class="form-grid-2">';
    html += '<div class="field"><label for="mts-jenis">Jenis Mutasi</label><select id="mts-jenis" name="jenis_mutasi"><option value="Keluar">Mutasi Keluar (Status -> Mutasi)</option><option value="Masuk">Mutasi Masuk (Status -> Aktif)</option></select></div>';
    html += '<div class="field"><label for="mts-tgl">Tanggal Mutasi</label><input id="mts-tgl" name="tanggal_mutasi" type="date"></div>';
    html += '<div class="field"><label for="mts-sekolah">Sekolah Asal / Tujuan</label><input id="mts-sekolah" name="sekolah_asal_tujuan" type="text" placeholder="Nama SMP tujuan atau asal"></div>';
    html += '<div class="field"><label for="mts-surat">No. Surat Mutasi</label><input id="mts-surat" name="no_surat_mutasi" type="text"></div>';
    html += '</div>';
    html += '<div class="field"><label for="mts-alasan">Alasan Mutasi</label><input id="mts-alasan" name="alasan" type="text" placeholder="Contoh: Mengikuti kepindahan tugas orang tua"></div>';
    html += '<div class="field"><label for="mts-catatan">Catatan Tambahan</label><textarea id="mts-catatan" name="catatan"></textarea></div>';
    html += '<div id="mts-error" class="inline-alert inline-alert-danger" role="alert" hidden></div>';
    html += '<div class="modal-footer"><button id="mts-cancel" type="button" class="btn btn-secondary">Batal</button><button id="mts-submit" type="submit" class="btn btn-primary">Simpan Mutasi</button></div>';
    html += '</form></div></div>';

    html += '</div>';
    container.innerHTML = html;
    bindEvents(container);
  }

  function bindEvents(container) {
    var modal = container.querySelector('#mts-modal');
    var form = container.querySelector('#mts-form');
    var errBox = container.querySelector('#mts-error');
    var titleEl = container.querySelector('#mts-modal-title');
    var submitBtn = container.querySelector('#mts-submit');

    function closeModal() { modal.hidden = true; form.reset(); errBox.hidden = true; }
    function openModal(item) {
      form.reset();
      errBox.hidden = true;
      titleEl.textContent = item ? 'Edit Data Mutasi' : 'Catat Mutasi Siswa';
      ['id', 'id_siswa', 'jenis_mutasi', 'tanggal_mutasi', 'sekolah_asal_tujuan', 'no_surat_mutasi', 'alasan', 'catatan'].forEach(function (k) {
        if (form.elements[k]) form.elements[k].value = item ? (item[k] || '') : '';
      });
      if (!item) form.elements.jenis_mutasi.value = 'Keluar';
      modal.hidden = false;
    }

    container.querySelectorAll('[data-mts-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () { state.tab = btn.getAttribute('data-mts-tab'); render(container); });
    });

    var searchEl = container.querySelector('#mts-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.search = searchEl.value;
        var pos = searchEl.selectionStart;
        render(container);
        var next = container.querySelector('#mts-search');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }

    container.querySelector('#mts-refresh-btn').addEventListener('click', function () { mount(container); });
    container.querySelector('#mts-add-btn').addEventListener('click', function () { openModal(null); });
    var emptyAdd = container.querySelector('#mts-empty-add-btn');
    if (emptyAdd) emptyAdd.addEventListener('click', function () { openModal(null); });
    container.querySelector('#mts-modal-close').addEventListener('click', closeModal);
    container.querySelector('#mts-cancel').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    container.querySelectorAll('[data-mts-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var found = state.items.find(function (x) { return x.id === btn.getAttribute('data-mts-edit'); });
        if (found) openModal(found);
      });
    });

    container.querySelectorAll('[data-mts-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        if (!window.confirm('Hapus catatan mutasi ini?')) return;
        btn.disabled = true;
        try {
          await window.SIM004_API.post('bisd.mutasi.delete', { id: btn.getAttribute('data-mts-del') });
          UI.showToast('Catatan mutasi dihapus.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus mutasi.', 'danger');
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
        await window.SIM004_API.post('bisd.mutasi.save', payload);
        closeModal();
        UI.showToast('Data mutasi tersimpan dan status siswa diperbarui.', 'ok');
        mount(container);
      } catch (err) {
        errBox.textContent = err.message || 'Gagal menyimpan mutasi.';
        errBox.hidden = false;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Simpan Mutasi';
      }
    });
  }

  return { mount: mount };
})();
