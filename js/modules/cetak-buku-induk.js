/**
 * Modul Cetak Buku Induk Siswa A4 PDF (1 Siswa & Batch maks 20, Mode TTD Digital / TTD Basah) - Fase 2C.
 */
window.SIM004_CETAK_BUKU_INDUK = (function () {
  var UI = window.SIM004_UI;
  var state = {
    siswa: [],
    kelas: [],
    search: '',
    filterKelas: '',
    modeTtd: 'TTD_Digital',
    selectedIds: {},
    lastPdf: null,
    printing: false
  };

  function renderSkeleton(container) {
    container.innerHTML =
      '<div class="stack-lg">' +
      '<div class="skeleton" style="width:240px;height:32px;"></div>' +
      '<div class="card"><div class="skeleton" style="width:100%;height:220px;"></div></div>' +
      '</div>';
  }

  async function mount(container) {
    renderSkeleton(container);
    try {
      var res = await window.SIM004_API.post('bisd.siswa.list', {});
      state.siswa = (res && res.items) || [];
      state.kelas = (res && res.kelas) || [];
      state.selectedIds = {};
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Daftar Cetak Buku Induk',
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

  function render(container) {
    var q = state.search.toLowerCase();
    var filtered = state.siswa.filter(function (s) {
      if (state.filterKelas && s.id_kelas_aktif !== state.filterKelas) return false;
      if (q) {
        var hay = (s.nama_lengkap + ' ' + s.nis + ' ' + s.nisn).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var selectedIdsArr = Object.keys(state.selectedIds).filter(function (id) { return state.selectedIds[id]; });

    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Cetak Buku Induk Siswa (A4 PDF)</h1><p class="page-desc">Buat lembar Buku Induk lengkap (Identitas, Foto, Orang Tua, Riwayat) dalam format PDF A4 di Google Drive.</p></div>';
    html += '<div class="row-actions"><button id="cbi-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button></div>';
    html += '</div>';

    if (state.lastPdf) {
      html += '<div class="inline-alert inline-alert-ok">';
      html += 'PDF Buku Induk A4 siap dibuka (' + state.lastPdf.count + ' siswa, mode ' + UI.escapeHtml(state.lastPdf.modeTtd) + '): ';
      html += '<a href="' + UI.escapeHtml(state.lastPdf.url_pdf) + '" target="_blank" rel="noopener noreferrer"><strong>Buka / Unduh ' + UI.escapeHtml(state.lastPdf.file_name) + '</strong></a>';
      html += '</div>';
    }

    html += '<section class="card stack-md">';
    html += '<div class="filter-bar">';
    html += '<div class="field"><label for="cbi-search">Cari Siswa</label><input id="cbi-search" type="search" value="' + UI.escapeHtml(state.search) + '" placeholder="Nama, NIS, atau NISN..."></div>';
    html += '<div class="field"><label for="cbi-kelas">Filter Kelas</label><select id="cbi-kelas"><option value="">Semua Kelas</option>';
    state.kelas.forEach(function (k) {
      html += '<option value="' + UI.escapeHtml(k.id) + '"' + (state.filterKelas === k.id ? ' selected' : '') + '>' + UI.escapeHtml(k.nama_kelas) + '</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label for="cbi-mode">Mode Pengesahan Kepala Sekolah</label><select id="cbi-mode"' + (state.printing ? ' disabled' : '') + '>';
    html += '<option value="TTD_Digital"' + (state.modeTtd === 'TTD_Digital' ? ' selected' : '') + '>TTD Digital & Stempel (Kalibrasi Fase 1)</option>';
    html += '<option value="TTD_Basah"' + (state.modeTtd === 'TTD_Basah' ? ' selected' : '') + '>TTD Basah (Ruang Kosong Tanda Tangan)</option>';
    html += '</select></div>';
    html += '</div>';

    html += '<div class="card-header"><span class="field-hint">Terpilih untuk cetak batch: <strong class="tabular">' + selectedIdsArr.length + '</strong> / maks 20 siswa.</span>';
    html += '<div class="row-actions">';
    html += '<button id="cbi-batch-btn" type="button" class="btn btn-primary"' + (selectedIdsArr.length === 0 || state.printing ? ' disabled' : '') + '>' +
      (state.printing ? 'Membuat PDF A4...' : 'Cetak Batch Terpilih (' + selectedIdsArr.length + ')') + '</button>';
    html += '</div></div>';

    if (filtered.length === 0) {
      html += '<div class="empty-state"><h3>Belum ada data siswa</h3><p>Tambahkan atau impor data siswa terlebih dahulu pada menu Data Induk Siswa atau Import Dapodik.</p></div>';
    } else {
      html += '<div class="table-wrap"><table class="data-table">';
      html += '<thead><tr><th style="width:44px;">Batch</th><th>NIS / NISN</th><th>Nama Lengkap</th><th>Kelas</th><th>Status</th><th>Foto</th><th>Aksi</th></tr></thead><tbody>';
      filtered.forEach(function (s) {
        var checked = state.selectedIds[s.id] ? ' checked' : '';
        html += '<tr>';
        html += '<td><input type="checkbox" data-cbi-cb="' + UI.escapeHtml(s.id) + '"' + checked + ' aria-label="Pilih ' + UI.escapeHtml(s.nama_lengkap) + '"></td>';
        html += '<td class="mono">' + UI.escapeHtml((s.nis || '-') + ' / ' + (s.nisn || '-')) + '</td>';
        html += '<td><strong>' + UI.escapeHtml(s.nama_lengkap) + '</strong></td>';
        html += '<td>' + UI.escapeHtml(getKelasLabel(s.id_kelas_aktif)) + '</td>';
        html += '<td>' + UI.escapeHtml(s.status || 'Aktif') + '</td>';
        html += '<td>' + (s.foto_file_id ? '<span class="status-pill status-ok">Ada</span>' : '<span class="text-muted">Belum</span>') + '</td>';
        html += '<td><button type="button" class="btn btn-secondary btn-sm" data-cbi-single="' + UI.escapeHtml(s.id) + '"' + (state.printing ? ' disabled' : '') + '>Cetak PDF A4</button></td>';
        html += '</tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</section></div>';

    container.innerHTML = html;
    bindEvents(container);
  }

  function bindEvents(container) {
    container.querySelector('#cbi-refresh-btn').addEventListener('click', function () { mount(container); });

    var searchEl = container.querySelector('#cbi-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.search = searchEl.value;
        var pos = searchEl.selectionStart;
        render(container);
        var next = container.querySelector('#cbi-search');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }

    container.querySelector('#cbi-kelas').addEventListener('change', function (e) { state.filterKelas = e.target.value; render(container); });
    container.querySelector('#cbi-mode').addEventListener('change', function (e) { state.modeTtd = e.target.value; });

    container.querySelectorAll('[data-cbi-cb]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var id = cb.getAttribute('data-cbi-cb');
        if (cb.checked) {
          var currentCount = Object.keys(state.selectedIds).filter(function (k) { return state.selectedIds[k]; }).length;
          if (currentCount >= 20) {
            cb.checked = false;
            UI.showToast('Maksimal 20 siswa per cetak batch agar tidak timeout.', 'warn');
            return;
          }
          state.selectedIds[id] = true;
        } else {
          delete state.selectedIds[id];
        }
        render(container);
      });
    });

    container.querySelectorAll('[data-cbi-single]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var sid = btn.getAttribute('data-cbi-single');
        state.printing = true;
        render(container);
        try {
          var res = await window.SIM004_API.post('bisd.bukuInduk.generatePdf', {
            id_siswa: sid,
            modeTtd: state.modeTtd
          });
          state.lastPdf = res;
          UI.showToast('PDF Buku Induk A4 berhasil dibuat.', 'ok');
        } catch (err) {
          UI.showToast(err.message || 'Gagal membuat PDF Buku Induk.', 'danger');
        } finally {
          state.printing = false;
          render(container);
        }
      });
    });

    var batchBtn = container.querySelector('#cbi-batch-btn');
    if (batchBtn) {
      batchBtn.addEventListener('click', async function () {
        var ids = Object.keys(state.selectedIds).filter(function (k) { return state.selectedIds[k]; });
        if (ids.length === 0) return;
        state.printing = true;
        render(container);
        try {
          var res = await window.SIM004_API.post('bisd.bukuInduk.generateBatchPdf', {
            studentIds: ids,
            modeTtd: state.modeTtd
          });
          state.lastPdf = res;
          UI.showToast('PDF Batch Buku Induk (' + res.count + ' siswa) berhasil dibuat.', 'ok');
        } catch (err) {
          UI.showToast(err.message || 'Gagal membuat PDF batch Buku Induk.', 'danger');
        } finally {
          state.printing = false;
          render(container);
        }
      });
    }
  }

  return { mount: mount };
})();
