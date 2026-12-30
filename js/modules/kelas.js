/**
 * Modul Master Kelas (CRUD + pilih Tahun Pelajaran & Wali Kelas dari Master_GTK) - Fase 2A.
 */
window.SIM004_KELAS = (function () {
  var UI = window.SIM004_UI;
  var state = { items: [], tahunPelajaran: [], gtk: [], filterTp: '', filterTingkat: '' };

  function renderSkeleton(container) {
    container.innerHTML =
      '<div class="stack-lg">' +
      '<div class="skeleton" style="width:200px;height:32px;"></div>' +
      '<div class="card"><div class="skeleton" style="width:100%;height:180px;"></div></div>' +
      '</div>';
  }

  async function mount(container) {
    renderSkeleton(container);
    try {
      var res = await window.SIM004_API.post('bisd.kelas.list', {});
      state.items = (res && res.items) || [];
      state.tahunPelajaran = (res && res.tahunPelajaran) || [];
      state.gtk = (res && res.gtk) || [];
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Data Kelas',
        err.message || 'Tidak dapat membaca Master_Kelas.',
        function () { mount(container); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function getTpLabel(id) {
    var tp = state.tahunPelajaran.find(function (x) { return x.id === id; });
    return tp ? (tp.tahun_pelajaran + ' (' + tp.semester + ')') : '-';
  }

  function getGtkLabel(id) {
    var g = state.gtk.find(function (x) { return x.id === id; });
    return g ? g.nama_lengkap : '-';
  }

  function render(container) {
    var filtered = state.items.filter(function (k) {
      if (state.filterTp && k.id_tahun_pelajaran !== state.filterTp) return false;
      if (state.filterTingkat && String(k.tingkat) !== state.filterTingkat) return false;
      return true;
    });

    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Kelas</h1><p class="page-desc">Kelola rombongan belajar tingkat 7, 8, dan 9 beserta wali kelas.</p></div>';
    html += '<div class="row-actions">';
    html += '<button id="kls-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button>';
    html += '<button id="kls-add-btn" type="button" class="btn btn-primary">Tambah Kelas</button>';
    html += '</div></div>';

    html += '<section class="card stack-md">';
    html += '<div class="filter-bar">';
    html += '<div class="field"><label for="kls-filter-tp">Filter Tahun Pelajaran</label><select id="kls-filter-tp"><option value="">Semua Tahun Pelajaran</option>';
    state.tahunPelajaran.forEach(function (tp) {
      var sel = state.filterTp === tp.id ? ' selected' : '';
      html += '<option value="' + UI.escapeHtml(tp.id) + '"' + sel + '>' + UI.escapeHtml(tp.tahun_pelajaran + ' - ' + tp.semester) + '</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label for="kls-filter-tingkat">Filter Tingkat</label><select id="kls-filter-tingkat">';
    html += '<option value="">Semua Tingkat</option>';
    ['7', '8', '9'].forEach(function (t) {
      html += '<option value="' + t + '"' + (state.filterTingkat === t ? ' selected' : '') + '>Kelas ' + t + '</option>';
    });
    html += '</select></div>';
    html += '</div>';

    if (filtered.length === 0) {
      html += '<div class="empty-state">';
      html += '<h3>Belum ada data kelas</h3>';
      html += '<p>Tambahkan kelas baru (misal VII-A, VIII-A, IX-A) atau ubah filter pencarian di atas.</p>';
      html += '<button id="kls-empty-add-btn" type="button" class="btn btn-primary">Tambah Kelas</button>';
      html += '</div>';
    } else {
      html += '<div class="table-wrap"><table class="data-table">';
      html += '<thead><tr><th>Nama Kelas</th><th>Tingkat</th><th>Tahun Pelajaran</th><th>Wali Kelas</th><th>Kapasitas</th><th>Aksi</th></tr></thead>';
      html += '<tbody>';
      filtered.forEach(function (item) {
        html += '<tr>';
        html += '<td><strong>' + UI.escapeHtml(item.nama_kelas) + '</strong></td>';
        html += '<td class="tabular">Kelas ' + UI.escapeHtml(item.tingkat) + '</td>';
        html += '<td>' + UI.escapeHtml(getTpLabel(item.id_tahun_pelajaran)) + '</td>';
        html += '<td>' + UI.escapeHtml(getGtkLabel(item.wali_kelas_id)) + '</td>';
        html += '<td class="tabular">' + UI.escapeHtml(item.kapasitas || '32') + '</td>';
        html += '<td><div class="table-actions">';
        html += '<button type="button" class="btn btn-secondary btn-sm" data-kls-edit="' + UI.escapeHtml(item.id) + '">Edit</button>';
        html += '<button type="button" class="btn btn-danger btn-sm" data-kls-del="' + UI.escapeHtml(item.id) + '">Hapus</button>';
        html += '</div></td>';
        html += '</tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</section>';

    // Modal Kelas
    html += '<div id="kls-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="kls-modal-title" hidden>';
    html += '<div class="modal-dialog">';
    html += '<div class="modal-header"><h2 id="kls-modal-title">Tambah Kelas</h2>';
    html += '<button id="kls-modal-close" type="button" class="btn btn-ghost icon-btn" aria-label="Tutup modal"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>';
    html += '<form id="kls-form" class="modal-body stack-md" novalidate>';
    html += '<input id="kls-id" type="hidden">';
    html += '<div class="form-grid-2">';
    html += '<div class="field"><label for="kls-nama">Nama Kelas</label><input id="kls-nama" type="text" placeholder="Contoh: VII-A" required></div>';
    html += '<div class="field"><label for="kls-tingkat">Tingkat</label><select id="kls-tingkat"><option value="7">7</option><option value="8">8</option><option value="9">9</option></select></div>';
    html += '<div class="field"><label for="kls-tp">Tahun Pelajaran</label><select id="kls-tp"><option value="">-- Pilih Tahun Pelajaran --</option>';
    state.tahunPelajaran.forEach(function (tp) {
      html += '<option value="' + UI.escapeHtml(tp.id) + '">' + UI.escapeHtml(tp.tahun_pelajaran + ' (' + tp.semester + ')' + (tp.status_aktif ? ' [Aktif]' : '')) + '</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label for="kls-kapasitas">Kapasitas Siswa</label><input id="kls-kapasitas" type="number" min="1" max="60" value="32"></div>';
    html += '</div>';
    html += '<div class="field"><label for="kls-wali">Wali Kelas (Master GTK)</label><select id="kls-wali"><option value="">-- Belum Ditentukan --</option>';
    state.gtk.forEach(function (g) {
      html += '<option value="' + UI.escapeHtml(g.id) + '">' + UI.escapeHtml(g.nama_lengkap + (g.nip ? ' (NIP ' + g.nip + ')' : '')) + '</option>';
    });
    html += '</select></div>';
    html += '<div id="kls-error" class="inline-alert inline-alert-danger" role="alert" hidden></div>';
    html += '<div class="modal-footer">';
    html += '<button id="kls-cancel" type="button" class="btn btn-secondary">Batal</button>';
    html += '<button id="kls-submit" type="submit" class="btn btn-primary">Simpan Kelas</button>';
    html += '</div></form></div></div>';

    html += '</div>';
    container.innerHTML = html;
    bindEvents(container);
  }

  function bindEvents(container) {
    var modal = container.querySelector('#kls-modal');
    var form = container.querySelector('#kls-form');
    var errBox = container.querySelector('#kls-error');
    var titleEl = container.querySelector('#kls-modal-title');
    var submitBtn = container.querySelector('#kls-submit');

    function closeModal() {
      if (modal) modal.hidden = true;
      if (form) form.reset();
      if (errBox) errBox.hidden = true;
    }

    function openModal(item) {
      if (!modal || !form) return;
      form.reset();
      errBox.hidden = true;
      titleEl.textContent = item ? 'Edit Kelas' : 'Tambah Kelas';
      var activeTp = state.tahunPelajaran.find(function (x) { return x.status_aktif; });
      container.querySelector('#kls-id').value = item ? item.id : '';
      container.querySelector('#kls-nama').value = item ? item.nama_kelas : '';
      container.querySelector('#kls-tingkat').value = item ? String(item.tingkat) : '7';
      container.querySelector('#kls-tp').value = item ? (item.id_tahun_pelajaran || '') : (activeTp ? activeTp.id : '');
      container.querySelector('#kls-wali').value = item ? (item.wali_kelas_id || '') : '';
      container.querySelector('#kls-kapasitas').value = item ? (item.kapasitas || '32') : '32';
      modal.hidden = false;
      container.querySelector('#kls-nama').focus();
    }

    var filterTp = container.querySelector('#kls-filter-tp');
    if (filterTp) filterTp.addEventListener('change', function () { state.filterTp = filterTp.value; render(container); });

    var filterTingkat = container.querySelector('#kls-filter-tingkat');
    if (filterTingkat) filterTingkat.addEventListener('change', function () { state.filterTingkat = filterTingkat.value; render(container); });

    var refreshBtn = container.querySelector('#kls-refresh-btn');
    if (refreshBtn) refreshBtn.addEventListener('click', function () { mount(container); });

    var addBtn = container.querySelector('#kls-add-btn');
    if (addBtn) addBtn.addEventListener('click', function () { openModal(null); });

    var emptyAddBtn = container.querySelector('#kls-empty-add-btn');
    if (emptyAddBtn) emptyAddBtn.addEventListener('click', function () { openModal(null); });

    var closeBtn = container.querySelector('#kls-modal-close');
    var cancelBtn = container.querySelector('#kls-cancel');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    container.querySelectorAll('[data-kls-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var found = state.items.find(function (x) { return x.id === btn.getAttribute('data-kls-edit'); });
        if (found) openModal(found);
      });
    });

    container.querySelectorAll('[data-kls-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var id = btn.getAttribute('data-kls-del');
        if (!window.confirm('Hapus data kelas ini?')) return;
        btn.disabled = true;
        try {
          await window.SIM004_API.post('bisd.kelas.delete', { id: id });
          UI.showToast('Data kelas berhasil dihapus.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus kelas.', 'danger');
          btn.disabled = false;
        }
      });
    });

    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        var payload = {
          id: container.querySelector('#kls-id').value.trim(),
          nama_kelas: container.querySelector('#kls-nama').value.trim(),
          tingkat: container.querySelector('#kls-tingkat').value,
          id_tahun_pelajaran: container.querySelector('#kls-tp').value,
          wali_kelas_id: container.querySelector('#kls-wali').value,
          kapasitas: container.querySelector('#kls-kapasitas').value.trim()
        };
        if (!payload.nama_kelas) {
          errBox.textContent = 'Nama kelas wajib diisi.';
          errBox.hidden = false;
          return;
        }
        errBox.hidden = true;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Menyimpan...';
        try {
          await window.SIM004_API.post('bisd.kelas.save', payload);
          closeModal();
          UI.showToast('Data kelas berhasil disimpan.', 'ok');
          mount(container);
        } catch (err) {
          errBox.textContent = err.message || 'Gagal menyimpan data kelas.';
          errBox.hidden = false;
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Simpan Kelas';
        }
      });
    }
  }

  return { mount: mount };
})();
