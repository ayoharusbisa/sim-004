/**
 * Modul Tahun Pelajaran (CRUD + Set Aktif) - Fase 2A.
 */
window.SIM004_TAHUN_PELAJARAN = (function () {
  var UI = window.SIM004_UI;
  var state = { items: [] };

  function renderSkeleton(container) {
    container.innerHTML =
      '<div class="stack-lg">' +
      '<div class="skeleton" style="width:220px;height:32px;"></div>' +
      '<div class="card"><div class="skeleton" style="width:100%;height:160px;"></div></div>' +
      '</div>';
  }

  async function mount(container) {
    renderSkeleton(container);
    try {
      var res = await window.SIM004_API.post('bisd.tp.list', {});
      state.items = (res && res.items) || [];
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Tahun Pelajaran',
        err.message || 'Tidak dapat membaca Master_Tahun_Pelajaran.',
        function () { mount(container); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function render(container) {
    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Tahun Pelajaran</h1><p class="page-desc">Kelola periode tahun pelajaran dan tentukan semester yang aktif berjalan.</p></div>';
    html += '<div class="row-actions">';
    html += '<button id="tp-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button>';
    html += '<button id="tp-add-btn" type="button" class="btn btn-primary">Tambah Tahun Pelajaran</button>';
    html += '</div></div>';

    if (state.items.length === 0) {
      html += '<div class="empty-state">';
      html += '<h3>Belum ada data Tahun Pelajaran</h3>';
      html += '<p>Tambahkan tahun pelajaran pertama agar rombongan belajar dan data siswa dapat dikelompokkan dengan benar.</p>';
      html += '<button id="tp-empty-add-btn" type="button" class="btn btn-primary">Tambah Tahun Pelajaran</button>';
      html += '</div>';
    } else {
      html += '<section class="card stack-md">';
      html += '<div class="table-wrap"><table class="data-table">';
      html += '<thead><tr><th>Tahun Pelajaran</th><th>Semester</th><th>Tanggal Mulai</th><th>Tanggal Selesai</th><th>Status</th><th>Aksi</th></tr></thead>';
      html += '<tbody>';
      state.items.forEach(function (item) {
        var badge = item.status_aktif
          ? '<span class="status-pill status-ok">Aktif</span>'
          : '<span class="status-pill status-warn">Nonaktif</span>';
        html += '<tr>';
        html += '<td class="mono"><strong>' + UI.escapeHtml(item.tahun_pelajaran) + '</strong></td>';
        html += '<td>' + UI.escapeHtml(item.semester) + '</td>';
        html += '<td class="tabular">' + UI.escapeHtml(item.tanggal_mulai || '-') + '</td>';
        html += '<td class="tabular">' + UI.escapeHtml(item.tanggal_selesai || '-') + '</td>';
        html += '<td>' + badge + '</td>';
        html += '<td><div class="table-actions">';
        if (!item.status_aktif) {
          html += '<button type="button" class="btn btn-primary btn-sm" data-tp-activate="' + UI.escapeHtml(item.id) + '">Set Aktif</button>';
        }
        html += '<button type="button" class="btn btn-secondary btn-sm" data-tp-edit="' + UI.escapeHtml(item.id) + '">Edit</button>';
        html += '<button type="button" class="btn btn-danger btn-sm" data-tp-del="' + UI.escapeHtml(item.id) + '">Hapus</button>';
        html += '</div></td>';
        html += '</tr>';
      });
      html += '</tbody></table></div>';
      html += '</section>';
    }

    // Modal Tambah/Edit Tahun Pelajaran
    html += '<div id="tp-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="tp-modal-title" hidden>';
    html += '<div class="modal-dialog">';
    html += '<div class="modal-header"><h2 id="tp-modal-title">Tambah Tahun Pelajaran</h2>';
    html += '<button id="tp-modal-close" type="button" class="btn btn-ghost icon-btn" aria-label="Tutup modal"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>';
    html += '<form id="tp-form" class="modal-body stack-md" novalidate>';
    html += '<input id="tp-id" name="id" type="hidden">';
    html += '<div class="form-grid-2">';
    html += '<div class="field"><label for="tp-tahun">Tahun Pelajaran</label><input id="tp-tahun" name="tahun_pelajaran" type="text" placeholder="2026/2027" required></div>';
    html += '<div class="field"><label for="tp-semester">Semester</label><select id="tp-semester" name="semester"><option value="Ganjil">Ganjil</option><option value="Genap">Genap</option></select></div>';
    html += '<div class="field"><label for="tp-mulai">Tanggal Mulai</label><input id="tp-mulai" name="tanggal_mulai" type="date"></div>';
    html += '<div class="field"><label for="tp-selesai">Tanggal Selesai</label><input id="tp-selesai" name="tanggal_selesai" type="date"></div>';
    html += '</div>';
    html += '<label class="checkbox-row" for="tp-aktif"><input id="tp-aktif" name="status_aktif" type="checkbox"><span>Jadikan Tahun Pelajaran Aktif</span></label>';
    html += '<div id="tp-error" class="inline-alert inline-alert-danger" role="alert" hidden></div>';
    html += '<div class="modal-footer">';
    html += '<button id="tp-cancel" type="button" class="btn btn-secondary">Batal</button>';
    html += '<button id="tp-submit" type="submit" class="btn btn-primary">Simpan Tahun Pelajaran</button>';
    html += '</div></form></div></div>';

    html += '</div>';
    container.innerHTML = html;
    bindEvents(container);
  }

  function bindEvents(container) {
    var modal = container.querySelector('#tp-modal');
    var form = container.querySelector('#tp-form');
    var errBox = container.querySelector('#tp-error');
    var titleEl = container.querySelector('#tp-modal-title');
    var submitBtn = container.querySelector('#tp-submit');

    function closeModal() {
      if (modal) modal.hidden = true;
      if (form) form.reset();
      if (errBox) errBox.hidden = true;
    }

    function openModal(item) {
      if (!modal || !form) return;
      form.reset();
      errBox.hidden = true;
      titleEl.textContent = item ? 'Edit Tahun Pelajaran' : 'Tambah Tahun Pelajaran';
      container.querySelector('#tp-id').value = item ? item.id : '';
      container.querySelector('#tp-tahun').value = item ? item.tahun_pelajaran : '';
      container.querySelector('#tp-semester').value = item ? (item.semester || 'Ganjil') : 'Ganjil';
      container.querySelector('#tp-mulai').value = item ? (item.tanggal_mulai || '') : '';
      container.querySelector('#tp-selesai').value = item ? (item.tanggal_selesai || '') : '';
      container.querySelector('#tp-aktif').checked = item ? Boolean(item.status_aktif) : false;
      modal.hidden = false;
      container.querySelector('#tp-tahun').focus();
    }

    var refreshBtn = container.querySelector('#tp-refresh-btn');
    if (refreshBtn) refreshBtn.addEventListener('click', function () { mount(container); });

    var addBtn = container.querySelector('#tp-add-btn');
    if (addBtn) addBtn.addEventListener('click', function () { openModal(null); });

    var emptyAddBtn = container.querySelector('#tp-empty-add-btn');
    if (emptyAddBtn) emptyAddBtn.addEventListener('click', function () { openModal(null); });

    var closeBtn = container.querySelector('#tp-modal-close');
    var cancelBtn = container.querySelector('#tp-cancel');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (modal) {
      modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    }

    container.querySelectorAll('[data-tp-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-tp-edit');
        var found = state.items.find(function (x) { return x.id === id; });
        if (found) openModal(found);
      });
    });

    container.querySelectorAll('[data-tp-activate]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var id = btn.getAttribute('data-tp-activate');
        btn.disabled = true;
        try {
          await window.SIM004_API.post('bisd.tp.setActive', { id: id });
          UI.showToast('Tahun pelajaran aktif berhasil diperbarui.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal mengaktifkan tahun pelajaran.', 'danger');
          btn.disabled = false;
        }
      });
    });

    container.querySelectorAll('[data-tp-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var id = btn.getAttribute('data-tp-del');
        if (!window.confirm('Hapus data Tahun Pelajaran ini?')) return;
        btn.disabled = true;
        try {
          await window.SIM004_API.post('bisd.tp.delete', { id: id });
          UI.showToast('Tahun pelajaran berhasil dihapus.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus tahun pelajaran.', 'danger');
          btn.disabled = false;
        }
      });
    });

    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        var payload = {
          id: container.querySelector('#tp-id').value.trim(),
          tahun_pelajaran: container.querySelector('#tp-tahun').value.trim(),
          semester: container.querySelector('#tp-semester').value,
          tanggal_mulai: container.querySelector('#tp-mulai').value,
          tanggal_selesai: container.querySelector('#tp-selesai').value,
          status_aktif: container.querySelector('#tp-aktif').checked
        };
        if (!payload.tahun_pelajaran) {
          errBox.textContent = 'Tahun pelajaran wajib diisi.';
          errBox.hidden = false;
          return;
        }
        errBox.hidden = true;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Menyimpan...';
        try {
          await window.SIM004_API.post('bisd.tp.save', payload);
          closeModal();
          UI.showToast('Data tahun pelajaran berhasil disimpan.', 'ok');
          mount(container);
        } catch (err) {
          errBox.textContent = err.message || 'Gagal menyimpan tahun pelajaran.';
          errBox.hidden = false;
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Simpan Tahun Pelajaran';
        }
      });
    }
  }

  return { mount: mount };
})();
