/**
 * Modul Alumni (Tabel, Pencarian Tahun Lulus / Sekolah Lanjutan, Update Kontak) - Fase 2B.
 */
window.SIM004_ALUMNI = (function () {
  var UI = window.SIM004_UI;
  var state = { items: [], siswa: [], search: '', filterTahun: '' };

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
      var res = await window.SIM004_API.post('bisd.alumni.list', {});
      state.items = (res && res.items) || [];
      state.siswa = (res && res.siswa) || [];
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Data Alumni',
        err.message || 'Tidak dapat membaca Data_Alumni.',
        function () { mount(container); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function render(container) {
    var yearsMap = {};
    state.items.forEach(function (a) { if (a.tahun_lulus) yearsMap[a.tahun_lulus] = true; });
    var years = Object.keys(yearsMap).sort().reverse();

    var q = state.search.toLowerCase();
    var filtered = state.items.filter(function (a) {
      if (state.filterTahun && String(a.tahun_lulus) !== state.filterTahun) return false;
      if (q) {
        var hay = (a.nama_siswa + ' ' + a.nisn_siswa + ' ' + a.tahun_lulus + ' ' + a.sekolah_lanjutan + ' ' + a.jurusan_atau_pekerjaan + ' ' + a.no_hp_terkini).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Data Alumni</h1><p class="page-desc">Lacak kelanjutan studi (SMA/SMK/MA) dan kontak terkini lulusan UPT SMPN 004 Silagalaga.</p></div>';
    html += '<div class="row-actions">';
    html += '<button id="alm-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button>';
    html += '<button id="alm-add-btn" type="button" class="btn btn-primary">Tambah Alumni</button>';
    html += '</div></div>';

    html += '<section class="card stack-md">';
    html += '<div class="filter-bar">';
    html += '<div class="field"><label for="alm-search">Cari Alumni</label><input id="alm-search" type="search" value="' + UI.escapeHtml(state.search) + '" placeholder="Nama, NISN, sekolah lanjutan, jurusan..."></div>';
    html += '<div class="field"><label for="alm-filter-thn">Tahun Lulus</label><select id="alm-filter-thn"><option value="">Semua Tahun Lulus</option>';
    years.forEach(function (y) {
      html += '<option value="' + UI.escapeHtml(y) + '"' + (state.filterTahun === y ? ' selected' : '') + '>' + UI.escapeHtml(y) + '</option>';
    });
    html += '</select></div>';
    html += '</div>';

    if (filtered.length === 0) {
      html += '<div class="empty-state"><h3>Belum ada data alumni</h3><p>Data alumni terbentuk otomatis saat memproses Kelulusan siswa kelas 9, atau tambahkan manual.</p><button id="alm-empty-add-btn" type="button" class="btn btn-primary">Tambah Alumni</button></div>';
    } else {
      html += '<div class="table-wrap"><table class="data-table">';
      html += '<thead><tr><th>Tahun</th><th>Alumni</th><th>Sekolah Lanjutan</th><th>Jurusan / Pekerjaan</th><th>Kontak Terkini</th><th>Aksi</th></tr></thead><tbody>';
      filtered.forEach(function (a) {
        html += '<tr>';
        html += '<td class="mono"><strong>' + UI.escapeHtml(a.tahun_lulus || '-') + '</strong></td>';
        html += '<td><strong>' + UI.escapeHtml(a.nama_siswa) + '</strong><div class="field-hint mono">' + UI.escapeHtml(a.nisn_siswa || '-') + '</div></td>';
        html += '<td>' + UI.escapeHtml(a.sekolah_lanjutan || '-') + '</td>';
        html += '<td>' + UI.escapeHtml(a.jurusan_atau_pekerjaan || '-') + '</td>';
        html += '<td class="mono">' + UI.escapeHtml(a.no_hp_terkini || '-') + '<div class="field-hint">' + UI.escapeHtml(a.email || '') + '</div></td>';
        html += '<td><div class="table-actions">';
        html += '<button type="button" class="btn btn-secondary btn-sm" data-alm-edit="' + UI.escapeHtml(a.id) + '">Update Kontak</button>';
        html += '<button type="button" class="btn btn-danger btn-sm" data-alm-del="' + UI.escapeHtml(a.id) + '">Hapus</button>';
        html += '</div></td></tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</section>';

    // Modal Update Kontak Alumni
    html += '<div id="alm-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="alm-modal-title" hidden>';
    html += '<div class="modal-dialog">';
    html += '<div class="modal-header"><h2 id="alm-modal-title">Update Data Alumni</h2>';
    html += '<button id="alm-modal-close" type="button" class="btn btn-ghost icon-btn" aria-label="Tutup modal"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>';
    html += '<form id="alm-form" class="modal-body stack-md" novalidate>';
    html += '<input name="id" type="hidden">';
    html += '<div class="field"><label for="alm-siswa">Siswa / Alumni</label><select id="alm-siswa" name="id_siswa" required><option value="">-- Pilih Siswa --</option>';
    state.siswa.forEach(function (s) {
      html += '<option value="' + UI.escapeHtml(s.id) + '">' + UI.escapeHtml(s.nama_lengkap + (s.nisn ? ' (' + s.nisn + ')' : '')) + '</option>';
    });
    html += '</select></div>';
    html += '<div class="form-grid-2">';
    html += '<div class="field"><label for="alm-thn">Tahun Lulus</label><input id="alm-thn" name="tahun_lulus" type="text" placeholder="2027"></div>';
    html += '<div class="field"><label for="alm-sekolah">Sekolah Lanjutan (SMA/SMK/MA)</label><input id="alm-sekolah" name="sekolah_lanjutan" type="text"></div>';
    html += '<div class="field"><label for="alm-jurusan">Jurusan / Pekerjaan</label><input id="alm-jurusan" name="jurusan_atau_pekerjaan" type="text"></div>';
    html += '<div class="field"><label for="alm-hp">No. HP Terkini</label><input id="alm-hp" name="no_hp_terkini" type="text"></div>';
    html += '<div class="field"><label for="alm-email">Email</label><input id="alm-email" name="email" type="email"></div>';
    html += '</div>';
    html += '<div class="field"><label for="alm-alamat">Alamat Terkini</label><textarea id="alm-alamat" name="alamat_terkini"></textarea></div>';
    html += '<div class="field"><label for="alm-catatan">Catatan</label><input id="alm-catatan" name="catatan" type="text"></div>';
    html += '<div id="alm-error" class="inline-alert inline-alert-danger" role="alert" hidden></div>';
    html += '<div class="modal-footer"><button id="alm-cancel" type="button" class="btn btn-secondary">Batal</button><button id="alm-submit" type="submit" class="btn btn-primary">Simpan Data Alumni</button></div>';
    html += '</form></div></div>';

    html += '</div>';
    container.innerHTML = html;
    bindEvents(container);
  }

  function bindEvents(container) {
    var modal = container.querySelector('#alm-modal');
    var form = container.querySelector('#alm-form');
    var errBox = container.querySelector('#alm-error');
    var titleEl = container.querySelector('#alm-modal-title');
    var submitBtn = container.querySelector('#alm-submit');

    function closeModal() { modal.hidden = true; form.reset(); errBox.hidden = true; }
    function openModal(item) {
      form.reset();
      errBox.hidden = true;
      titleEl.textContent = item ? 'Update Kontak Alumni' : 'Tambah Data Alumni';
      ['id', 'id_siswa', 'tahun_lulus', 'sekolah_lanjutan', 'jurusan_atau_pekerjaan', 'no_hp_terkini', 'alamat_terkini', 'email', 'catatan'].forEach(function (k) {
        if (form.elements[k]) form.elements[k].value = item ? (item[k] || '') : '';
      });
      modal.hidden = false;
    }

    var searchEl = container.querySelector('#alm-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.search = searchEl.value;
        var pos = searchEl.selectionStart;
        render(container);
        var next = container.querySelector('#alm-search');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }
    container.querySelector('#alm-filter-thn').addEventListener('change', function (e) { state.filterTahun = e.target.value; render(container); });
    container.querySelector('#alm-refresh-btn').addEventListener('click', function () { mount(container); });
    container.querySelector('#alm-add-btn').addEventListener('click', function () { openModal(null); });
    var emptyAdd = container.querySelector('#alm-empty-add-btn');
    if (emptyAdd) emptyAdd.addEventListener('click', function () { openModal(null); });
    container.querySelector('#alm-modal-close').addEventListener('click', closeModal);
    container.querySelector('#alm-cancel').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    container.querySelectorAll('[data-alm-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var found = state.items.find(function (x) { return x.id === btn.getAttribute('data-alm-edit'); });
        if (found) openModal(found);
      });
    });

    container.querySelectorAll('[data-alm-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        if (!window.confirm('Hapus data alumni ini?')) return;
        btn.disabled = true;
        try {
          await window.SIM004_API.post('bisd.alumni.delete', { id: btn.getAttribute('data-alm-del') });
          UI.showToast('Data alumni dihapus.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus alumni.', 'danger');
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
        errBox.textContent = 'Siswa / alumni wajib dipilih.';
        errBox.hidden = false;
        return;
      }
      errBox.hidden = true;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Menyimpan...';
      try {
        await window.SIM004_API.post('bisd.alumni.save', payload);
        closeModal();
        UI.showToast('Data alumni berhasil disimpan.', 'ok');
        mount(container);
      } catch (err) {
        errBox.textContent = err.message || 'Gagal menyimpan data alumni.';
        errBox.hidden = false;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Simpan Data Alumni';
      }
    });
  }

  return { mount: mount };
})();
