/**
 * Modul Master GTK / Guru (CRUD + Blok Pangkat, KGB & SKMT) - Fase 2A.
 */
window.SIM004_GTK = (function () {
  var UI = window.SIM004_UI;
  var state = { items: [], search: '', filterStatus: '' };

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
      var res = await window.SIM004_API.post('bisd.gtk.list', {});
      state.items = (res && res.items) || [];
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Data GTK',
        err.message || 'Tidak dapat membaca Master_GTK.',
        function () { mount(container); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function render(container) {
    var q = state.search.toLowerCase();
    var filtered = state.items.filter(function (g) {
      if (state.filterStatus && String(g.status_kepegawaian || '') !== state.filterStatus) return false;
      if (q) {
        var hay = (g.nama_lengkap + ' ' + g.nip + ' ' + g.nuptk + ' ' + g.mapel_ampu + ' ' + g.jabatan_tugas_tambahan).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Guru & Tenaga Kependidikan (GTK)</h1><p class="page-desc">Kelola data induk GTK termasuk pangkat, MKG, KGB, dan beban mengajar untuk persuratan dinas.</p></div>';
    html += '<div class="row-actions">';
    html += '<button id="gtk-tpl-btn" type="button" class="btn btn-secondary btn-sm">Unduh Template Excel (.xlsx)</button>';
    html += '<button id="gtk-export-btn" type="button" class="btn btn-secondary btn-sm">Ekspor Excel untuk Edit Massal (.xlsx)</button>';
    html += '<button id="gtk-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button>';
    html += '<button id="gtk-add-btn" type="button" class="btn btn-primary">Tambah GTK</button>';
    html += '</div></div>';

    html += '<section class="card stack-md">';
    html += '<div class="filter-bar">';
    html += '<div class="field"><label for="gtk-search">Cari GTK</label><input id="gtk-search" type="search" value="' + UI.escapeHtml(state.search) + '" placeholder="Nama, NIP, NUPTK, atau mapel..."></div>';
    html += '<div class="field"><label for="gtk-filter-status">Status Kepegawaian</label><select id="gtk-filter-status">';
    html += '<option value="">Semua Status</option>';
    ['PNS', 'PPPK', 'PPPK Paruh Waktu', 'Non ASN', 'Honorer'].forEach(function (st) {
      html += '<option value="' + st + '"' + (state.filterStatus === st ? ' selected' : '') + '>' + st + '</option>';
    });
    html += '</select></div>';
    html += '</div>';

    if (filtered.length === 0) {
      html += '<div class="empty-state">';
      html += '<h3>Belum ada data GTK</h3>';
      html += '<p>Tambahkan GTK secara manual atau impor langsung dari berkas Excel Dapodik melalui menu Import Dapodik.</p>';
      html += '<button id="gtk-empty-add-btn" type="button" class="btn btn-primary">Tambah GTK</button>';
      html += '</div>';
    } else {
      html += '<div class="field-hint">Menampilkan <strong class="tabular">' + filtered.length + '</strong> dari <strong class="tabular">' + state.items.length + '</strong> GTK.</div>';
      html += '<div class="table-wrap"><table class="data-table">';
      html += '<thead><tr><th>Nama Lengkap</th><th>NIP / NUPTK</th><th>Kepegawaian</th><th>Jenis PTK / Mapel</th><th>Pangkat / Gol</th><th>Jam</th><th>Status</th><th>Aksi</th></tr></thead>';
      html += '<tbody>';
      filtered.forEach(function (g) {
        var badge = g.status_aktif
          ? '<span class="status-pill status-ok">Aktif</span>'
          : '<span class="status-pill status-warn">Nonaktif</span>';
        html += '<tr>';
        html += '<td><strong>' + UI.escapeHtml(g.nama_lengkap) + '</strong><div class="field-hint">' + UI.escapeHtml(g.jabatan_tugas_tambahan || '') + '</div></td>';
        html += '<td class="mono">' + UI.escapeHtml(g.nip || '-') + '<div class="field-hint">' + UI.escapeHtml(g.nuptk || '-') + '</div></td>';
        html += '<td>' + UI.escapeHtml(g.status_kepegawaian || '-') + '</td>';
        html += '<td>' + UI.escapeHtml(g.jenis_ptk || '-') + '<div class="field-hint">' + UI.escapeHtml(g.mapel_ampu || '') + '</div></td>';
        html += '<td>' + UI.escapeHtml(g.pangkat_golongan || '-') + '</td>';
        html += '<td class="tabular">' + UI.escapeHtml(g.beban_jam_mengajar || '-') + '</td>';
        html += '<td>' + badge + '</td>';
        html += '<td><div class="table-actions">';
        html += '<button type="button" class="btn btn-secondary btn-sm" data-gtk-edit="' + UI.escapeHtml(g.id) + '">Edit</button>';
        html += '<button type="button" class="btn btn-danger btn-sm" data-gtk-del="' + UI.escapeHtml(g.id) + '">Hapus</button>';
        html += '</div></td>';
        html += '</tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</section>';

    // Modal Form GTK Lengkap
    html += '<div id="gtk-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="gtk-modal-title" hidden>';
    html += '<div class="modal-dialog modal-dialog-lg">';
    html += '<div class="modal-header"><h2 id="gtk-modal-title">Tambah Data GTK</h2>';
    html += '<button id="gtk-modal-close" type="button" class="btn btn-ghost icon-btn" aria-label="Tutup modal"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>';
    html += '<form id="gtk-form" class="modal-body stack-md" novalidate>';
    html += '<input id="gtk-id" name="id" type="hidden">';

    html += '<div class="form-section-title">1. Identitas Dasar</div>';
    html += '<div class="form-grid-2">';
    html += inputField('gtk-nama', 'nama_lengkap', 'Nama Lengkap (beserta gelar)', 'text', true);
    html += inputField('gtk-nip', 'nip', 'NIP', 'text');
    html += inputField('gtk-nuptk', 'nuptk', 'NUPTK', 'text');
    html += inputField('gtk-nik', 'nik', 'NIK', 'text');
    html += '<div class="field"><label for="gtk-jk">Jenis Kelamin</label><select id="gtk-jk" name="jk"><option value="L">Laki-laki (L)</option><option value="P">Perempuan (P)</option></select></div>';
    html += inputField('gtk-tempat', 'tempat_lahir', 'Tempat Lahir', 'text');
    html += inputField('gtk-tgl-lahir', 'tanggal_lahir', 'Tanggal Lahir', 'date');
    html += inputField('gtk-hp', 'no_hp', 'No. HP / WhatsApp', 'text');
    html += inputField('gtk-email', 'email', 'Email', 'email');
    html += '<div class="field"><label for="gtk-aktif">Status Aktif</label><select id="gtk-aktif" name="status_aktif"><option value="true">Aktif</option><option value="false">Nonaktif</option></select></div>';
    html += '</div>';

    html += '<div class="form-section-title">2. Kepegawaian, Pendidikan & Tugas Mengajar</div>';
    html += '<div class="form-grid-2">';
    html += '<div class="field"><label for="gtk-status-peg">Status Kepegawaian</label><select id="gtk-status-peg" name="status_kepegawaian">' +
      '<option value="PNS">PNS</option>' +
      '<option value="PPPK">PPPK</option>' +
      '<option value="PPPK Paruh Waktu">PPPK Paruh Waktu</option>' +
      '<option value="Non ASN">Non ASN</option>' +
      '<option value="Honorer">Honorer (Legacy)</option>' +
      '</select></div>';
    html += inputField('gtk-jenis', 'jenis_ptk', 'Jabatan / Jenis PTK', 'text');
    html += inputField('gtk-kualifikasi', 'kualifikasi_pendidikan', 'Kualifikasi Pendidikan (misal: S1 / S2 / D3)', 'text');
    html += inputField('gtk-jurusan', 'jurusan', 'Jurusan Pendidikan', 'text');
    html += inputField('gtk-mapel', 'mapel_ampu', 'Pembagian Tugas / Mapel Diampu', 'text');
    html += inputField('gtk-jabatan', 'jabatan_tugas_tambahan', 'Tugas Tambahan 1', 'text');
    html += inputField('gtk-tugas2', 'tugas_tambahan_2', 'Tugas Tambahan 2', 'text');
    html += inputField('gtk-jam', 'beban_jam_mengajar', 'Jumlah Jam Pelajaran (JP)', 'number');
    html += '<div class="field"><label for="gtk-serdik">Status Serdik / PPG</label><select id="gtk-serdik" name="status_serdik">' +
      '<option value="">-- Pilih Status Serdik --</option>' +
      '<option value="Belum PPG">Belum PPG</option>' +
      '<option value="Sedang PPG">Sedang PPG</option>' +
      '<option value="Sudah PPG">Sudah PPG</option>' +
      '</select></div>';
    html += '</div>';

    html += '<div class="form-section-title">3. Blok Pangkat, MKG, Gaji Pokok & KGB / SKMT</div>';
    html += '<div class="form-grid-2">';
    html += inputField('gtk-pangkat', 'pangkat_golongan', 'Pangkat / Golongan (misal: Penata Muda / III-a)', 'text');
    html += inputField('gtk-tmt-pangkat', 'tmt_pangkat', 'TMT Pangkat', 'date');
    html += inputField('gtk-mkg-thn', 'mkg_tahun', 'MKG (Tahun)', 'number');
    html += inputField('gtk-mkg-bln', 'mkg_bulan', 'MKG (Bulan)', 'number');
    html += inputField('gtk-gaji', 'gaji_pokok_terakhir', 'Gaji Pokok Terakhir (Rp)', 'text');
    html += inputField('gtk-tmt-kgb', 'tmt_kgb_terakhir', 'TMT KGB Terakhir', 'date');
    html += '</div>';

    html += '<div id="gtk-error" class="inline-alert inline-alert-danger" role="alert" hidden></div>';
    html += '<div class="modal-footer">';
    html += '<button id="gtk-cancel" type="button" class="btn btn-secondary">Batal</button>';
    html += '<button id="gtk-submit" type="submit" class="btn btn-primary">Simpan Data GTK</button>';
    html += '</div></form></div></div>';

    html += '</div>';
    container.innerHTML = html;
    bindEvents(container);
  }

  function inputField(id, name, label, type, required) {
    return '<div class="field"><label for="' + id + '">' + UI.escapeHtml(label) + '</label>' +
      '<input id="' + id + '" name="' + name + '" type="' + type + '"' + (required ? ' required' : '') + '></div>';
  }

  function bindEvents(container) {
    var modal = container.querySelector('#gtk-modal');
    var form = container.querySelector('#gtk-form');
    var errBox = container.querySelector('#gtk-error');
    var titleEl = container.querySelector('#gtk-modal-title');
    var submitBtn = container.querySelector('#gtk-submit');

    function closeModal() {
      if (modal) modal.hidden = true;
      if (form) form.reset();
      if (errBox) errBox.hidden = true;
    }

    function openModal(item) {
      if (!modal || !form) return;
      form.reset();
      errBox.hidden = true;
      titleEl.textContent = item ? 'Edit Data GTK' : 'Tambah Data GTK';
      var fields = [
        'id', 'nama_lengkap', 'nip', 'nuptk', 'nik', 'jk', 'tempat_lahir', 'tanggal_lahir',
        'status_kepegawaian', 'jenis_ptk', 'mapel_ampu', 'pangkat_golongan', 'tmt_pangkat',
        'mkg_tahun', 'mkg_bulan', 'gaji_pokok_terakhir', 'tmt_kgb_terakhir',
        'jabatan_tugas_tambahan', 'beban_jam_mengajar', 'no_hp', 'email',
        'kualifikasi_pendidikan', 'jurusan', 'tugas_tambahan_2', 'status_serdik'
      ];
      fields.forEach(function (key) {
        var el = form.elements[key];
        if (el) el.value = item ? (item[key] || '') : '';
      });
      if (!item) {
        form.elements.jk.value = 'L';
        form.elements.status_kepegawaian.value = 'PNS';
        form.elements.status_aktif.value = 'true';
      } else {
        form.elements.status_aktif.value = item.status_aktif ? 'true' : 'false';
      }
      modal.hidden = false;
      form.elements.nama_lengkap.focus();
    }

    var searchEl = container.querySelector('#gtk-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.search = searchEl.value;
        var pos = searchEl.selectionStart;
        render(container);
        var nextSearch = container.querySelector('#gtk-search');
        if (nextSearch) { nextSearch.focus(); nextSearch.setSelectionRange(pos, pos); }
      });
    }

    var filterEl = container.querySelector('#gtk-filter-status');
    if (filterEl) filterEl.addEventListener('change', function () { state.filterStatus = filterEl.value; render(container); });

    var refreshBtn = container.querySelector('#gtk-refresh-btn');
    if (refreshBtn) refreshBtn.addEventListener('click', function () { mount(container); });

    var tplBtn = container.querySelector('#gtk-tpl-btn');
    if (tplBtn) {
      tplBtn.addEventListener('click', async function () {
        tplBtn.disabled = true;
        try {
          var sch = UI.EXCEL_SCHEMAS.gtk;
          await UI.downloadExcelRows(sch.sheetName, 'Template_GTK_SIM004.xlsx', sch.headers, [sch.sampleRow]);
          UI.showToast('Template Excel GTK berhasil diunduh.', 'ok');
        } catch (err) {
          UI.showToast(err.message || 'Gagal mengunduh template.', 'danger');
        } finally {
          tplBtn.disabled = false;
        }
      });
    }

    var expBtn = container.querySelector('#gtk-export-btn');
    if (expBtn) {
      expBtn.addEventListener('click', async function () {
        expBtn.disabled = true;
        try {
          var sch = UI.EXCEL_SCHEMAS.gtk;
          var rows = state.items.map(function (g) {
            return sch.headers.map(function (h) { return g[h] !== undefined && g[h] !== null ? String(g[h]) : ''; });
          });
          var fname = 'Export_Edit_Massal_GTK_' + new Date().toISOString().slice(0, 10) + '.xlsx';
          await UI.downloadExcelRows(sch.sheetName, fname, sch.headers, rows);
          UI.showToast('Data GTK (' + rows.length + ' baris) diekspor untuk edit massal.', 'ok');
        } catch (err) {
          UI.showToast(err.message || 'Gagal mengekspor data GTK.', 'danger');
        } finally {
          expBtn.disabled = false;
        }
      });
    }

    var addBtn = container.querySelector('#gtk-add-btn');
    if (addBtn) addBtn.addEventListener('click', function () { openModal(null); });

    var emptyAddBtn = container.querySelector('#gtk-empty-add-btn');
    if (emptyAddBtn) emptyAddBtn.addEventListener('click', function () { openModal(null); });

    var closeBtn = container.querySelector('#gtk-modal-close');
    var cancelBtn = container.querySelector('#gtk-cancel');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    container.querySelectorAll('[data-gtk-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var found = state.items.find(function (x) { return x.id === btn.getAttribute('data-gtk-edit'); });
        if (found) openModal(found);
      });
    });

    container.querySelectorAll('[data-gtk-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var id = btn.getAttribute('data-gtk-del');
        if (!window.confirm('Hapus data GTK ini?')) return;
        btn.disabled = true;
        try {
          await window.SIM004_API.post('bisd.gtk.delete', { id: id });
          UI.showToast('Data GTK berhasil dihapus.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus data GTK.', 'danger');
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
        payload.status_aktif = payload.status_aktif === 'true';

        if (!payload.nama_lengkap) {
          errBox.textContent = 'Nama lengkap GTK wajib diisi.';
          errBox.hidden = false;
          return;
        }
        errBox.hidden = true;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Menyimpan...';
        try {
          await window.SIM004_API.post('bisd.gtk.save', payload);
          closeModal();
          UI.showToast('Data GTK berhasil disimpan.', 'ok');
          mount(container);
        } catch (err) {
          errBox.textContent = err.message || 'Gagal menyimpan data GTK.';
          errBox.hidden = false;
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Simpan Data GTK';
        }
      });
    }
  }

  return { mount: mount };
})();
