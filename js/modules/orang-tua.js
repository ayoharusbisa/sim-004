/**
 * Modul Orang Tua / Wali (Tabel pencarian terhubung ke nama siswa & edit cepat) - Fase 2A.
 */
window.SIM004_ORANG_TUA = (function () {
  var UI = window.SIM004_UI;
  var state = { items: [], siswa: [], search: '', filterHub: '' };

  function renderSkeleton(container) {
    container.innerHTML =
      '<div class="stack-lg">' +
      '<div class="skeleton" style="width:220px;height:32px;"></div>' +
      '<div class="card"><div class="skeleton" style="width:100%;height:200px;"></div></div>' +
      '</div>';
  }

  async function mount(container) {
    renderSkeleton(container);
    try {
      var res = await window.SIM004_API.post('bisd.ortu.list', {});
      state.items = (res && res.items) || [];
      state.siswa = (res && res.siswa) || [];
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Data Orang Tua / Wali',
        err.message || 'Tidak dapat membaca Master_OrangTua.',
        function () { mount(container); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function render(container) {
    var q = state.search.toLowerCase();
    var filtered = state.items.filter(function (o) {
      if (state.filterHub && o.hubungan !== state.filterHub) return false;
      if (q) {
        var hay = (o.nama + ' ' + o.nama_siswa + ' ' + o.nisn_siswa + ' ' + o.pekerjaan + ' ' + o.no_hp).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Orang Tua / Wali</h1><p class="page-desc">Daftar Ayah, Ibu, dan Wali yang terhubung ke Data Induk Siswa dengan fitur edit cepat.</p></div>';
    html += '<div class="row-actions">';
    html += '<button id="ort-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button>';
    html += '<button id="ort-add-btn" type="button" class="btn btn-primary">Tambah Orang Tua / Wali</button>';
    html += '</div></div>';

    html += '<section class="card stack-md">';
    html += '<div class="filter-bar">';
    html += '<div class="field"><label for="ort-search">Cari Orang Tua atau Nama Siswa</label><input id="ort-search" type="search" value="' + UI.escapeHtml(state.search) + '" placeholder="Nama orang tua, nama siswa, NISN, atau HP..."></div>';
    html += '<div class="field"><label for="ort-filter-hub">Filter Hubungan</label><select id="ort-filter-hub"><option value="">Semua Hubungan</option>';
    ['Ayah', 'Ibu', 'Wali'].forEach(function (h) {
      html += '<option value="' + h + '"' + (state.filterHub === h ? ' selected' : '') + '>' + h + '</option>';
    });
    html += '</select></div>';
    html += '</div>';

    if (filtered.length === 0) {
      html += '<div class="empty-state">';
      html += '<h3>Belum ada data orang tua atau wali</h3>';
      html += '<p>Data orang tua akan terisi otomatis saat menambahkan siswa atau mengimpor Dapodik, atau tambahkan langsung di sini.</p>';
      html += '<button id="ort-empty-add-btn" type="button" class="btn btn-primary">Tambah Orang Tua / Wali</button>';
      html += '</div>';
    } else {
      html += '<div class="field-hint">Menampilkan <strong class="tabular">' + filtered.length + '</strong> dari <strong class="tabular">' + state.items.length + '</strong> data orang tua/wali.</div>';
      html += '<div class="table-wrap"><table class="data-table">';
      html += '<thead><tr><th>Siswa Terkait</th><th>Hubungan</th><th>Nama Orang Tua / Wali</th><th>Pekerjaan & Penghasilan</th><th>No. HP</th><th>Aksi</th></tr></thead>';
      html += '<tbody>';
      filtered.forEach(function (o) {
        html += '<tr>';
        html += '<td><strong>' + UI.escapeHtml(o.nama_siswa) + '</strong><div class="field-hint mono">' + UI.escapeHtml(o.nisn_siswa || '-') + '</div></td>';
        html += '<td><span class="status-pill status-info">' + UI.escapeHtml(o.hubungan) + '</span></td>';
        html += '<td><strong>' + UI.escapeHtml(o.nama) + '</strong><div class="field-hint">' + UI.escapeHtml(o.pendidikan || '') + '</div></td>';
        html += '<td>' + UI.escapeHtml(o.pekerjaan || '-') + '<div class="field-hint">' + UI.escapeHtml(o.penghasilan || '') + '</div></td>';
        html += '<td class="mono">' + UI.escapeHtml(o.no_hp || '-') + '</td>';
        html += '<td><div class="table-actions">';
        html += '<button type="button" class="btn btn-secondary btn-sm" data-ort-edit="' + UI.escapeHtml(o.id) + '">Edit Cepat</button>';
        html += '<button type="button" class="btn btn-danger btn-sm" data-ort-del="' + UI.escapeHtml(o.id) + '">Hapus</button>';
        html += '</div></td>';
        html += '</tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</section>';

    // Modal Edit Cepat Orang Tua / Wali
    html += '<div id="ort-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="ort-modal-title" hidden>';
    html += '<div class="modal-dialog modal-dialog-lg">';
    html += '<div class="modal-header"><h2 id="ort-modal-title">Edit Data Orang Tua / Wali</h2>';
    html += '<button id="ort-modal-close" type="button" class="btn btn-ghost icon-btn" aria-label="Tutup modal"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>';
    html += '<form id="ort-form" class="modal-body stack-md" novalidate>';
    html += '<input id="ort-id" name="id" type="hidden">';
    html += '<div class="form-grid-2">';
    html += '<div class="field"><label for="ort-siswa">Siswa Terkait</label><select id="ort-siswa" name="id_siswa" required><option value="">-- Pilih Siswa --</option>';
    state.siswa.forEach(function (s) {
      html += '<option value="' + UI.escapeHtml(s.id) + '">' + UI.escapeHtml(s.nama_lengkap + (s.nisn ? ' (' + s.nisn + ')' : '')) + '</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label for="ort-hub">Hubungan</label><select id="ort-hub" name="hubungan"><option value="Ayah">Ayah</option><option value="Ibu">Ibu</option><option value="Wali">Wali</option></select></div>';
    html += '<div class="field"><label for="ort-nama">Nama Lengkap</label><input id="ort-nama" name="nama" type="text" required></div>';
    html += '<div class="field"><label for="ort-nik">NIK</label><input id="ort-nik" name="nik" type="text"></div>';
    html += '<div class="field"><label for="ort-thn">Tahun Lahir</label><input id="ort-thn" name="tahun_lahir" type="text" placeholder="Contoh: 1980"></div>';
    html += '<div class="field"><label for="ort-pend">Pendidikan</label><input id="ort-pend" name="pendidikan" type="text"></div>';
    html += '<div class="field"><label for="ort-pek">Pekerjaan</label><input id="ort-pek" name="pekerjaan" type="text"></div>';
    html += '<div class="field"><label for="ort-peng">Penghasilan</label><input id="ort-peng" name="penghasilan" type="text"></div>';
    html += '<div class="field"><label for="ort-hp">No. HP</label><input id="ort-hp" name="no_hp" type="text"></div>';
    html += '</div>';
    html += '<div class="field"><label for="ort-alamat">Alamat</label><textarea id="ort-alamat" name="alamat"></textarea></div>';
    html += '<div id="ort-error" class="inline-alert inline-alert-danger" role="alert" hidden></div>';
    html += '<div class="modal-footer">';
    html += '<button id="ort-cancel" type="button" class="btn btn-secondary">Batal</button>';
    html += '<button id="ort-submit" type="submit" class="btn btn-primary">Simpan Data</button>';
    html += '</div></form></div></div>';

    html += '</div>';
    container.innerHTML = html;
    bindEvents(container);
  }

  function bindEvents(container) {
    var modal = container.querySelector('#ort-modal');
    var form = container.querySelector('#ort-form');
    var errBox = container.querySelector('#ort-error');
    var titleEl = container.querySelector('#ort-modal-title');
    var submitBtn = container.querySelector('#ort-submit');

    function closeModal() {
      if (modal) modal.hidden = true;
      if (form) form.reset();
      if (errBox) errBox.hidden = true;
    }

    function openModal(item) {
      if (!modal || !form) return;
      form.reset();
      errBox.hidden = true;
      titleEl.textContent = item ? 'Edit Cepat Orang Tua / Wali' : 'Tambah Orang Tua / Wali';
      ['id', 'id_siswa', 'hubungan', 'nama', 'nik', 'tahun_lahir', 'pendidikan', 'pekerjaan', 'penghasilan', 'no_hp', 'alamat'].forEach(function (k) {
        if (form.elements[k]) form.elements[k].value = item ? (item[k] || '') : '';
      });
      if (!item) form.elements.hubungan.value = 'Ayah';
      modal.hidden = false;
      form.elements.nama.focus();
    }

    var searchEl = container.querySelector('#ort-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.search = searchEl.value;
        var pos = searchEl.selectionStart;
        render(container);
        var next = container.querySelector('#ort-search');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }

    var filterEl = container.querySelector('#ort-filter-hub');
    if (filterEl) filterEl.addEventListener('change', function () { state.filterHub = filterEl.value; render(container); });

    var refreshBtn = container.querySelector('#ort-refresh-btn');
    if (refreshBtn) refreshBtn.addEventListener('click', function () { mount(container); });

    var addBtn = container.querySelector('#ort-add-btn');
    if (addBtn) addBtn.addEventListener('click', function () { openModal(null); });

    var emptyAddBtn = container.querySelector('#ort-empty-add-btn');
    if (emptyAddBtn) emptyAddBtn.addEventListener('click', function () { openModal(null); });

    var closeBtn = container.querySelector('#ort-modal-close');
    var cancelBtn = container.querySelector('#ort-cancel');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    container.querySelectorAll('[data-ort-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var found = state.items.find(function (x) { return x.id === btn.getAttribute('data-ort-edit'); });
        if (found) openModal(found);
      });
    });

    container.querySelectorAll('[data-ort-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var id = btn.getAttribute('data-ort-del');
        if (!window.confirm('Hapus data orang tua / wali ini?')) return;
        btn.disabled = true;
        try {
          await window.SIM004_API.post('bisd.ortu.delete', { id: id });
          UI.showToast('Data orang tua/wali berhasil dihapus.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus data.', 'danger');
          btn.disabled = false;
        }
      });
    });

    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        var fd = new FormData(form);
        var payload = {};
        fd.forEach(function (val, key) { payload[key] = String(val).trim(); });
        if (!payload.id_siswa || !payload.nama) {
          errBox.textContent = 'Siswa terkait dan nama orang tua/wali wajib diisi.';
          errBox.hidden = false;
          return;
        }
        errBox.hidden = true;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Menyimpan...';
        try {
          await window.SIM004_API.post('bisd.ortu.save', payload);
          closeModal();
          UI.showToast('Data orang tua/wali berhasil disimpan.', 'ok');
          mount(container);
        } catch (err) {
          errBox.textContent = err.message || 'Gagal menyimpan data.';
          errBox.hidden = false;
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Simpan Data';
        }
      });
    }
  }

  return { mount: mount };
})();
