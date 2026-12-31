/**
 * Modul Data Induk Siswa (Tabel + Pencarian + Filter + Form Lengkap dengan Tab Ayah/Ibu/Wali) - Fase 2A.
 */
window.SIM004_SISWA = (function () {
  var UI = window.SIM004_UI;
  var state = { items: [], kelas: [], search: '', filterKelas: '', filterStatus: '' };

  function renderSkeleton(container) {
    container.innerHTML =
      '<div class="stack-lg">' +
      '<div class="skeleton" style="width:230px;height:32px;"></div>' +
      '<div class="card"><div class="skeleton" style="width:100%;height:220px;"></div></div>' +
      '</div>';
  }

  async function mount(container) {
    renderSkeleton(container);
    try {
      var res = await window.SIM004_API.post('bisd.siswa.list', {});
      state.items = (res && res.items) || [];
      state.kelas = (res && res.kelas) || [];
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Data Induk Siswa',
        err.message || 'Tidak dapat membaca Master_Siswa.',
        function () { mount(container); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function getKelasLabel(id) {
    var k = state.kelas.find(function (x) { return x.id === id; });
    return k ? k.nama_kelas : '-';
  }

  function statusBadge(st) {
    if (st === 'Aktif') return '<span class="status-pill status-ok">Aktif</span>';
    if (st === 'Lulus') return '<span class="status-pill status-info">Lulus</span>';
    if (st === 'Mutasi') return '<span class="status-pill status-warn">Mutasi</span>';
    return '<span class="status-pill status-danger">' + UI.escapeHtml(st || '-') + '</span>';
  }

  function render(container) {
    var q = state.search.toLowerCase();
    var filtered = state.items.filter(function (s) {
      if (state.filterKelas && s.id_kelas_aktif !== state.filterKelas) return false;
      if (state.filterStatus && s.status !== state.filterStatus) return false;
      if (q) {
        var hay = (s.nama_lengkap + ' ' + s.nis + ' ' + s.nisn + ' ' + s.nik + ' ' + s.asal_sekolah).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Data Induk Siswa</h1><p class="page-desc">Kelola biodata lengkap peserta didik beserta relasi Ayah, Ibu, dan Wali.</p></div>';
    html += '<div class="row-actions">';
    html += '<button id="sis-tpl-btn" type="button" class="btn btn-secondary btn-sm">Unduh Template Excel (.xlsx)</button>';
    html += '<button id="sis-export-btn" type="button" class="btn btn-secondary btn-sm">Ekspor Excel untuk Edit Massal (.xlsx)</button>';
    html += '<button id="sis-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button>';
    html += '<button id="sis-add-btn" type="button" class="btn btn-primary">Tambah Siswa</button>';
    html += '</div></div>';

    html += '<section class="card stack-md">';
    html += '<div class="filter-bar">';
    html += '<div class="field"><label for="sis-search">Cari Siswa</label><input id="sis-search" type="search" value="' + UI.escapeHtml(state.search) + '" placeholder="Nama, NIS, NISN, atau NIK..."></div>';
    html += '<div class="field"><label for="sis-filter-kelas">Filter Kelas</label><select id="sis-filter-kelas"><option value="">Semua Kelas</option>';
    state.kelas.forEach(function (k) {
      html += '<option value="' + UI.escapeHtml(k.id) + '"' + (state.filterKelas === k.id ? ' selected' : '') + '>' + UI.escapeHtml(k.nama_kelas) + '</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label for="sis-filter-status">Filter Status</label><select id="sis-filter-status"><option value="">Semua Status</option>';
    ['Aktif', 'Mutasi', 'Lulus', 'DO'].forEach(function (st) {
      html += '<option value="' + st + '"' + (state.filterStatus === st ? ' selected' : '') + '>' + st + '</option>';
    });
    html += '</select></div>';
    html += '</div>';

    if (filtered.length === 0) {
      html += '<div class="empty-state">';
      html += '<h3>Belum ada data siswa</h3>';
      html += '<p>Tambahkan siswa pertama secara manual atau impor massal dari berkas Excel Dapodik.</p>';
      html += '<button id="sis-empty-add-btn" type="button" class="btn btn-primary">Tambah Siswa</button>';
      html += '</div>';
    } else {
      html += '<div class="field-hint">Menampilkan <strong class="tabular">' + filtered.length + '</strong> dari <strong class="tabular">' + state.items.length + '</strong> siswa.</div>';
      html += '<div class="table-wrap"><table class="data-table">';
      html += '<thead><tr><th>NIS / NISN</th><th>Nama Lengkap</th><th>L/P</th><th>Kelas</th><th>Status</th><th>No. HP</th><th>Aksi</th></tr></thead>';
      html += '<tbody>';
      filtered.forEach(function (s) {
        html += '<tr>';
        html += '<td class="mono">' + UI.escapeHtml(s.nis || '-') + '<div class="field-hint">' + UI.escapeHtml(s.nisn || '-') + '</div></td>';
        html += '<td><strong>' + UI.escapeHtml(s.nama_lengkap) + '</strong><div class="field-hint">' + UI.escapeHtml((s.tempat_lahir || '') + (s.tanggal_lahir ? ', ' + s.tanggal_lahir : '')) + '</div></td>';
        html += '<td>' + UI.escapeHtml(s.jk || '-') + '</td>';
        html += '<td>' + UI.escapeHtml(getKelasLabel(s.id_kelas_aktif)) + '</td>';
        html += '<td>' + statusBadge(s.status) + '</td>';
        html += '<td class="mono">' + UI.escapeHtml(s.no_hp || '-') + '</td>';
        html += '<td><div class="table-actions">';
        html += '<button type="button" class="btn btn-secondary btn-sm" data-sis-edit="' + UI.escapeHtml(s.id) + '">Edit</button>';
        html += '<button type="button" class="btn btn-danger btn-sm" data-sis-del="' + UI.escapeHtml(s.id) + '">Hapus</button>';
        html += '</div></td>';
        html += '</tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</section>';

    // Modal Form Siswa + Tab Ayah / Ibu / Wali
    html += '<div id="sis-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="sis-modal-title" hidden>';
    html += '<div class="modal-dialog modal-dialog-lg">';
    html += '<div class="modal-header"><h2 id="sis-modal-title">Tambah Data Siswa</h2>';
    html += '<button id="sis-modal-close" type="button" class="btn btn-ghost icon-btn" aria-label="Tutup modal"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>';
    html += '<form id="sis-form" class="modal-body stack-md" novalidate>';
    html += '<input id="sis-id" name="id" type="hidden">';

    html += '<div class="tab-bar" role="tablist">';
    html += '<button type="button" class="tab-btn is-active" data-sis-tab="biodata" role="tab" aria-selected="true">Data Siswa</button>';
    html += '<button type="button" class="tab-btn" data-sis-tab="ayah" role="tab" aria-selected="false">Ayah</button>';
    html += '<button type="button" class="tab-btn" data-sis-tab="ibu" role="tab" aria-selected="false">Ibu</button>';
    html += '<button type="button" class="tab-btn" data-sis-tab="wali" role="tab" aria-selected="false">Wali</button>';
    html += '</div>';

    // Tab Biodata Siswa
    html += '<div data-sis-panel="biodata" class="stack-md">';
    html += '<div class="photo-upload-row">';
    html += '<div class="student-photo-box"><img id="sis-photo-preview" src="" alt="Pas Foto Siswa" hidden><span id="sis-photo-empty" class="field-hint">Belum ada foto</span></div>';
    html += '<div class="stack-sm" style="flex:1;min-width:0;">';
    html += '<div class="field"><label for="sis-photo-input">Pas Foto Siswa (Unggah / Kamera)</label>';
    html += '<input id="sis-photo-input" type="file" accept="image/*" capture="environment"></div>';
    html += '<span id="sis-photo-hint" class="field-hint">Kompres otomatis ke JPEG maks lebar 500 px (~50-120 KB), disimpan privat di Google Drive sekolah.</span>';
    html += '</div></div>';
    html += '<div class="form-grid-2">';
    html += field('sis-nama', 'nama_lengkap', 'Nama Lengkap Siswa', 'text', true);
    html += field('sis-nis', 'nis', 'NIS', 'text');
    html += field('sis-nisn', 'nisn', 'NISN', 'text');
    html += field('sis-nik', 'nik', 'NIK', 'text');
    html += '<div class="field"><label for="sis-jk">Jenis Kelamin</label><select id="sis-jk" name="jk"><option value="L">Laki-laki (L)</option><option value="P">Perempuan (P)</option></select></div>';
    html += field('sis-agama', 'agama', 'Agama', 'text');
    html += field('sis-tempat', 'tempat_lahir', 'Tempat Lahir', 'text');
    html += field('sis-tgl-lahir', 'tanggal_lahir', 'Tanggal Lahir', 'date');
    html += field('sis-hp', 'no_hp', 'No. HP', 'text');
    html += '<div class="field"><label for="sis-kelas">Kelas Aktif</label><select id="sis-kelas" name="id_kelas_aktif"><option value="">-- Belum Ditempatkan --</option>';
    state.kelas.forEach(function (k) {
      html += '<option value="' + UI.escapeHtml(k.id) + '">' + UI.escapeHtml(k.nama_kelas) + '</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label for="sis-status">Status Siswa</label><select id="sis-status" name="status"><option value="Aktif">Aktif</option><option value="Mutasi">Mutasi</option><option value="Lulus">Lulus</option><option value="DO">DO</option></select></div>';
    html += field('sis-asal', 'asal_sekolah', 'Asal Sekolah (SD/MI)', 'text');
    html += field('sis-tgl-terima', 'tanggal_diterima', 'Tanggal Diterima', 'date');
    html += '</div>';
    html += '<div class="field"><label for="sis-alamat">Alamat Lengkap</label><textarea id="sis-alamat" name="alamat"></textarea></div>';
    html += '</div>';

    // Tab Ayah, Ibu, Wali
    html += renderOrtuTabPanel('ayah', 'Ayah');
    html += renderOrtuTabPanel('ibu', 'Ibu');
    html += renderOrtuTabPanel('wali', 'Wali');

    html += '<div id="sis-error" class="inline-alert inline-alert-danger" role="alert" hidden></div>';
    html += '<div class="modal-footer">';
    html += '<button id="sis-cancel" type="button" class="btn btn-secondary">Batal</button>';
    html += '<button id="sis-submit" type="submit" class="btn btn-primary">Simpan Data Siswa</button>';
    html += '</div></form></div></div>';

    html += '</div>';
    container.innerHTML = html;
    bindEvents(container);
  }

  function field(id, name, label, type, required) {
    return '<div class="field"><label for="' + id + '">' + UI.escapeHtml(label) + '</label>' +
      '<input id="' + id + '" name="' + name + '" type="' + type + '"' + (required ? ' required' : '') + '></div>';
  }

  function renderOrtuTabPanel(prefix, label) {
    var html = '<div data-sis-panel="' + prefix + '" class="stack-md" hidden>';
    html += '<div class="form-section-title">Data ' + label + ' Kandung / Wali</div>';
    html += '<div class="form-grid-2">';
    html += field('sis-' + prefix + '-nama', prefix + '_nama', 'Nama ' + label, 'text');
    html += field('sis-' + prefix + '-nik', prefix + '_nik', 'NIK ' + label, 'text');
    html += field('sis-' + prefix + '-thn', prefix + '_tahun_lahir', 'Tahun Lahir', 'text');
    html += field('sis-' + prefix + '-pend', prefix + '_pendidikan', 'Pendidikan Terakhir', 'text');
    html += field('sis-' + prefix + '-pek', prefix + '_pekerjaan', 'Pekerjaan', 'text');
    html += field('sis-' + prefix + '-peng', prefix + '_penghasilan', 'Penghasilan', 'text');
    html += field('sis-' + prefix + '-hp', prefix + '_no_hp', 'No. HP ' + label, 'text');
    html += '</div>';
    html += '<div class="field"><label for="sis-' + prefix + '-alamat">Alamat ' + label + '</label><textarea id="sis-' + prefix + '-alamat" name="' + prefix + '_alamat"></textarea></div>';
    html += '</div>';
    return html;
  }

  function bindEvents(container) {
    var modal = container.querySelector('#sis-modal');
    var form = container.querySelector('#sis-form');
    var errBox = container.querySelector('#sis-error');
    var titleEl = container.querySelector('#sis-modal-title');
    var submitBtn = container.querySelector('#sis-submit');
    var photoInput = container.querySelector('#sis-photo-input');
    var photoPreview = container.querySelector('#sis-photo-preview');
    var photoEmpty = container.querySelector('#sis-photo-empty');
    var photoHint = container.querySelector('#sis-photo-hint');
    var pendingPhotoBase64 = '';

    function resetPhotoUi() {
      pendingPhotoBase64 = '';
      if (photoInput) photoInput.value = '';
      if (photoPreview) { photoPreview.src = ''; photoPreview.hidden = true; }
      if (photoEmpty) { photoEmpty.textContent = 'Belum ada foto'; photoEmpty.hidden = false; }
      if (photoHint) photoHint.textContent = 'Kompres otomatis ke JPEG maks lebar 500 px (~50-120 KB), disimpan privat di Google Drive sekolah.';
    }

    function compressImageToJpeg(file) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onerror = function () { reject(new Error('Gagal membaca file gambar.')); };
        reader.onload = function () {
          var img = new Image();
          img.onerror = function () { reject(new Error('Format gambar tidak didukung browser.')); };
          img.onload = function () {
            var maxW = 500;
            var w = img.width;
            var h = img.height;
            if (w > maxW) {
              h = Math.round((h * maxW) / w);
              w = maxW;
            }
            var canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            var ctx = canvas.getContext('2d');
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            var dataUrl = canvas.toDataURL('image/jpeg', 0.78);
            var approxKb = Math.round((dataUrl.length * 3) / 4 / 1024);
            resolve({ dataUrl: dataUrl, approxKb: approxKb });
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    if (photoInput) {
      photoInput.addEventListener('change', async function () {
        var file = photoInput.files && photoInput.files[0];
        if (!file) return;
        try {
          if (photoHint) photoHint.textContent = 'Mengompres foto di browser...';
          var compressed = await compressImageToJpeg(file);
          pendingPhotoBase64 = compressed.dataUrl;
          if (photoPreview) {
            photoPreview.src = compressed.dataUrl;
            photoPreview.hidden = false;
          }
          if (photoEmpty) photoEmpty.hidden = true;
          if (photoHint) photoHint.textContent = 'Siap diunggah (~' + compressed.approxKb + ' KB, JPEG). Klik Simpan Data Siswa untuk menyimpan.';
        } catch (err) {
          UI.showToast(err.message || 'Gagal memproses foto.', 'danger');
          resetPhotoUi();
        }
      });
    }

    function switchTab(tabName) {
      container.querySelectorAll('[data-sis-tab]').forEach(function (btn) {
        var active = btn.getAttribute('data-sis-tab') === tabName;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      container.querySelectorAll('[data-sis-panel]').forEach(function (panel) {
        panel.hidden = panel.getAttribute('data-sis-panel') !== tabName;
      });
    }

    function closeModal() {
      if (modal) modal.hidden = true;
      if (form) form.reset();
      if (errBox) errBox.hidden = true;
      resetPhotoUi();
      switchTab('biodata');
    }

    function fillOrtu(prefix, data) {
      var keys = ['nama', 'nik', 'tahun_lahir', 'pendidikan', 'pekerjaan', 'penghasilan', 'no_hp', 'alamat'];
      keys.forEach(function (k) {
        var el = form.elements[prefix + '_' + k];
        if (el) el.value = data ? (data[k] || '') : '';
      });
    }

    function openAddModal() {
      if (!modal || !form) return;
      form.reset();
      resetPhotoUi();
      errBox.hidden = true;
      titleEl.textContent = 'Tambah Data Siswa';
      form.elements.id.value = '';
      form.elements.jk.value = 'L';
      form.elements.status.value = 'Aktif';
      switchTab('biodata');
      modal.hidden = false;
      form.elements.nama_lengkap.focus();
    }

    async function openEditModal(id) {
      if (!modal || !form) return;
      form.reset();
      resetPhotoUi();
      errBox.hidden = true;
      titleEl.textContent = 'Memuat Detail Siswa...';
      switchTab('biodata');
      modal.hidden = false;
      submitBtn.disabled = true;

      try {
        var detail = await window.SIM004_API.post('bisd.siswa.getDetail', { id: id });
        var s = detail.siswa || {};
        var ot = detail.orangTua || {};
        titleEl.textContent = 'Edit Data Siswa';
        var sKeys = [
          'id', 'nis', 'nisn', 'nik', 'nama_lengkap', 'jk', 'tempat_lahir',
          'tanggal_lahir', 'agama', 'alamat', 'no_hp', 'id_kelas_aktif',
          'status', 'asal_sekolah', 'tanggal_diterima'
        ];
        sKeys.forEach(function (k) {
          if (form.elements[k]) form.elements[k].value = s[k] || '';
        });
        fillOrtu('ayah', ot.Ayah);
        fillOrtu('ibu', ot.Ibu);
        fillOrtu('wali', ot.Wali);

        if (s.foto_file_id) {
          if (photoEmpty) photoEmpty.textContent = 'Memuat foto...';
          window.SIM004_API.post('bisd.siswa.getFoto', { id_siswa: s.id, foto_file_id: s.foto_file_id })
            .then(function (fRes) {
              if (fRes && fRes.hasPhoto && fRes.dataUrl && photoPreview) {
                photoPreview.src = fRes.dataUrl;
                photoPreview.hidden = false;
                if (photoEmpty) photoEmpty.hidden = true;
              } else if (photoEmpty) {
                photoEmpty.textContent = 'Belum ada foto';
              }
            })
            .catch(function () {
              if (photoEmpty) photoEmpty.textContent = 'Gagal memuat foto';
            });
        }
      } catch (err) {
        errBox.textContent = err.message || 'Gagal memuat detail siswa.';
        errBox.hidden = false;
      } finally {
        submitBtn.disabled = false;
      }
    }

    container.querySelectorAll('[data-sis-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-sis-tab'));
      });
    });

    var searchEl = container.querySelector('#sis-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.search = searchEl.value;
        var pos = searchEl.selectionStart;
        render(container);
        var next = container.querySelector('#sis-search');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }

    var filterKelas = container.querySelector('#sis-filter-kelas');
    if (filterKelas) filterKelas.addEventListener('change', function () { state.filterKelas = filterKelas.value; render(container); });

    var filterStatus = container.querySelector('#sis-filter-status');
    if (filterStatus) filterStatus.addEventListener('change', function () { state.filterStatus = filterStatus.value; render(container); });

    var refreshBtn = container.querySelector('#sis-refresh-btn');
    if (refreshBtn) refreshBtn.addEventListener('click', function () { mount(container); });

    var tplBtn = container.querySelector('#sis-tpl-btn');
    if (tplBtn) {
      tplBtn.addEventListener('click', async function () {
        tplBtn.disabled = true;
        try {
          var sch = UI.EXCEL_SCHEMAS.siswa;
          await UI.downloadExcelRows(sch.sheetName, 'Template_Siswa_SIM004.xlsx', sch.headers, [sch.sampleRow]);
          UI.showToast('Template Excel Siswa berhasil diunduh.', 'ok');
        } catch (err) {
          UI.showToast(err.message || 'Gagal mengunduh template.', 'danger');
        } finally {
          tplBtn.disabled = false;
        }
      });
    }

    var expBtn = container.querySelector('#sis-export-btn');
    if (expBtn) {
      expBtn.addEventListener('click', async function () {
        expBtn.disabled = true;
        try {
          var sch = UI.EXCEL_SCHEMAS.siswa;
          var ortuRes = await window.SIM004_API.post('bisd.ortu.list', {});
          var oItems = (ortuRes && ortuRes.items) || [];
          var oMap = {};
          oItems.forEach(function (o) { oMap[o.id_siswa + '|' + o.hubungan] = o; });
          var rows = state.items.map(function (s) {
            var ay = oMap[s.id + '|Ayah'] || {};
            var ib = oMap[s.id + '|Ibu'] || {};
            var wl = oMap[s.id + '|Wali'] || {};
            var flat = Object.assign({}, s, {
              kelas_nama: getKelasLabel(s.id_kelas_aktif) === '-' ? '' : getKelasLabel(s.id_kelas_aktif),
              ayah_nama: ay.nama || '', ayah_nik: ay.nik || '', ayah_tahun_lahir: ay.tahun_lahir || '', ayah_pendidikan: ay.pendidikan || '', ayah_pekerjaan: ay.pekerjaan || '', ayah_penghasilan: ay.penghasilan || '',
              ibu_nama: ib.nama || '', ibu_nik: ib.nik || '', ibu_tahun_lahir: ib.tahun_lahir || '', ibu_pendidikan: ib.pendidikan || '', ibu_pekerjaan: ib.pekerjaan || '', ibu_penghasilan: ib.penghasilan || '',
              wali_nama: wl.nama || '', wali_nik: wl.nik || '', wali_tahun_lahir: wl.tahun_lahir || '', wali_pendidikan: wl.pendidikan || '', wali_pekerjaan: wl.pekerjaan || '', wali_penghasilan: wl.penghasilan || ''
            });
            return sch.headers.map(function (h) { return flat[h] !== undefined && flat[h] !== null ? String(flat[h]) : ''; });
          });
          var fname = 'Export_Edit_Massal_SISWA_' + new Date().toISOString().slice(0, 10) + '.xlsx';
          await UI.downloadExcelRows(sch.sheetName, fname, sch.headers, rows);
          UI.showToast('Data Siswa (' + rows.length + ' baris) diekspor untuk edit massal.', 'ok');
        } catch (err) {
          UI.showToast(err.message || 'Gagal mengekspor data siswa.', 'danger');
        } finally {
          expBtn.disabled = false;
        }
      });
    }

    var addBtn = container.querySelector('#sis-add-btn');
    if (addBtn) addBtn.addEventListener('click', openAddModal);

    var emptyAddBtn = container.querySelector('#sis-empty-add-btn');
    if (emptyAddBtn) emptyAddBtn.addEventListener('click', openAddModal);

    var closeBtn = container.querySelector('#sis-modal-close');
    var cancelBtn = container.querySelector('#sis-cancel');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    container.querySelectorAll('[data-sis-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openEditModal(btn.getAttribute('data-sis-edit'));
      });
    });

    container.querySelectorAll('[data-sis-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var id = btn.getAttribute('data-sis-del');
        if (!window.confirm('Hapus data siswa ini beserta data orang tua terkait?')) return;
        btn.disabled = true;
        try {
          await window.SIM004_API.post('bisd.siswa.delete', { id: id });
          UI.showToast('Data siswa berhasil dihapus.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus siswa.', 'danger');
          btn.disabled = false;
        }
      });
    });

    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        var readOrtu = function (prefix) {
          return {
            nama: form.elements[prefix + '_nama'].value.trim(),
            nik: form.elements[prefix + '_nik'].value.trim(),
            tahun_lahir: form.elements[prefix + '_tahun_lahir'].value.trim(),
            pendidikan: form.elements[prefix + '_pendidikan'].value.trim(),
            pekerjaan: form.elements[prefix + '_pekerjaan'].value.trim(),
            penghasilan: form.elements[prefix + '_penghasilan'].value.trim(),
            no_hp: form.elements[prefix + '_no_hp'].value.trim(),
            alamat: form.elements[prefix + '_alamat'].value.trim()
          };
        };

        var payload = {
          id: form.elements.id.value.trim(),
          nis: form.elements.nis.value.trim(),
          nisn: form.elements.nisn.value.trim(),
          nik: form.elements.nik.value.trim(),
          nama_lengkap: form.elements.nama_lengkap.value.trim(),
          jk: form.elements.jk.value,
          tempat_lahir: form.elements.tempat_lahir.value.trim(),
          tanggal_lahir: form.elements.tanggal_lahir.value,
          agama: form.elements.agama.value.trim(),
          alamat: form.elements.alamat.value.trim(),
          no_hp: form.elements.no_hp.value.trim(),
          id_kelas_aktif: form.elements.id_kelas_aktif.value,
          status: form.elements.status.value,
          asal_sekolah: form.elements.asal_sekolah.value.trim(),
          tanggal_diterima: form.elements.tanggal_diterima.value,
          orangTua: {
            Ayah: readOrtu('ayah'),
            Ibu: readOrtu('ibu'),
            Wali: readOrtu('wali')
          }
        };

        if (!payload.nama_lengkap) {
          switchTab('biodata');
          errBox.textContent = 'Nama lengkap siswa wajib diisi.';
          errBox.hidden = false;
          return;
        }

        errBox.hidden = true;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Menyimpan...';
        try {
          var saveRes = await window.SIM004_API.post('bisd.siswa.save', payload);
          if (pendingPhotoBase64 && saveRes && saveRes.id) {
            submitBtn.textContent = 'Mengunggah Foto...';
            await window.SIM004_API.post('bisd.siswa.uploadFoto', {
              id_siswa: saveRes.id,
              base64: pendingPhotoBase64,
              mimeType: 'image/jpeg'
            });
          }
          closeModal();
          UI.showToast('Data siswa' + (pendingPhotoBase64 ? ', foto,' : '') + ' dan orang tua berhasil disimpan.', 'ok');
          mount(container);
        } catch (err) {
          errBox.textContent = err.message || 'Gagal menyimpan data siswa.';
          errBox.hidden = false;
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Simpan Data Siswa';
        }
      });
    }
  }

  return { mount: mount };
})();
