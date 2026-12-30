/**
 * Modul Kenaikan Kelas Massal - Fase 2B.
 * Pilih kelas asal -> centang siswa -> pilih kelas & tahun pelajaran tujuan -> proses massal.
 */
window.SIM004_KENAIKAN_KELAS = (function () {
  var UI = window.SIM004_UI;
  var state = {
    siswa: [],
    kelas: [],
    tahunPelajaran: [],
    kelasAsal: '',
    kelasTujuan: '',
    tpTujuan: '',
    aksi: 'Naik Kelas',
    selectedIds: {},
    result: null
  };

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
      var res = await Promise.all([
        window.SIM004_API.post('bisd.siswa.list', {}),
        window.SIM004_API.post('bisd.kelas.list', {})
      ]);
      state.siswa = (res[0] && res[0].items) || [];
      state.kelas = (res[1] && res[1].items) || [];
      state.tahunPelajaran = (res[1] && res[1].tahunPelajaran) || [];
      state.selectedIds = {};
      state.result = null;
      var activeTp = state.tahunPelajaran.find(function (t) { return t.status_aktif; });
      if (!state.tpTujuan && activeTp) state.tpTujuan = activeTp.id;
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Data Kenaikan Kelas',
        err.message || 'Tidak dapat memuat daftar siswa dan kelas.',
        function () { mount(container); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function getActiveStudentsInSource() {
    return state.siswa.filter(function (s) {
      if (s.status !== 'Aktif') return false;
      if (state.kelasAsal === '_UNASSIGNED') return !s.id_kelas_aktif;
      if (state.kelasAsal) return s.id_kelas_aktif === state.kelasAsal;
      return true;
    });
  }

  function render(container) {
    var list = getActiveStudentsInSource();
    var selectedCount = list.filter(function (s) { return Boolean(state.selectedIds[s.id]); }).length;

    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Kenaikan Kelas Massal</h1><p class="page-desc">Pindahkan rombongan belajar secara massal sekaligus mencatat riwayat Naik Kelas atau Tinggal Kelas.</p></div>';
    html += '<div class="row-actions"><button id="knk-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button></div>';
    html += '</div>';

    if (state.result) {
      html += '<div class="inline-alert inline-alert-ok">';
      html += '<strong>Proses Selesai:</strong> ' + state.result.processed + ' siswa berhasil diproses ke kelas ' + UI.escapeHtml(state.result.kelas_tujuan || '-') +
        (state.result.skipped ? ' (' + state.result.skipped + ' dilewati).' : '.');
      html += '</div>';
    }

    html += '<section class="card stack-md">';
    html += '<h2>1. Pilih Kelas Asal & Tujuan</h2>';
    html += '<div class="filter-bar">';
    html += '<div class="field"><label for="knk-asal">Kelas Asal</label><select id="knk-asal"><option value="">Semua Siswa Aktif</option><option value="_UNASSIGNED"' + (state.kelasAsal === '_UNASSIGNED' ? ' selected' : '') + '>Belum Ditempatkan</option>';
    state.kelas.forEach(function (k) {
      html += '<option value="' + UI.escapeHtml(k.id) + '"' + (state.kelasAsal === k.id ? ' selected' : '') + '>' + UI.escapeHtml(k.nama_kelas + ' (Tingkat ' + k.tingkat + ')') + '</option>';
    });
    html += '</select></div>';

    html += '<div class="field"><label for="knk-tujuan">Kelas Tujuan</label><select id="knk-tujuan"><option value="">-- Pilih Kelas Tujuan --</option>';
    state.kelas.forEach(function (k) {
      html += '<option value="' + UI.escapeHtml(k.id) + '"' + (state.kelasTujuan === k.id ? ' selected' : '') + '>' + UI.escapeHtml(k.nama_kelas + ' (Tingkat ' + k.tingkat + ')') + '</option>';
    });
    html += '</select></div>';

    html += '<div class="field"><label for="knk-tp">Tahun Pelajaran Tujuan</label><select id="knk-tp"><option value="">-- Pilih Tahun Pelajaran --</option>';
    state.tahunPelajaran.forEach(function (tp) {
      html += '<option value="' + UI.escapeHtml(tp.id) + '"' + (state.tpTujuan === tp.id ? ' selected' : '') + '>' + UI.escapeHtml(tp.tahun_pelajaran + ' (' + tp.semester + ')') + '</option>';
    });
    html += '</select></div>';

    html += '<div class="field"><label for="knk-aksi">Jenis Proses</label><select id="knk-aksi">';
    html += '<option value="Naik Kelas"' + (state.aksi === 'Naik Kelas' ? ' selected' : '') + '>Naik Kelas</option>';
    html += '<option value="Tinggal Kelas"' + (state.aksi === 'Tinggal Kelas' ? ' selected' : '') + '>Tinggal Kelas</option>';
    html += '</select></div>';
    html += '</div>';

    html += '<div class="card-header"><h3>2. Centang Siswa (' + selectedCount + ' / ' + list.length + ' dipilih)</h3>';
    html += '<div class="row-actions">';
    html += '<button id="knk-check-all" type="button" class="btn btn-secondary btn-sm">Pilih Semua</button>';
    html += '<button id="knk-uncheck-all" type="button" class="btn btn-ghost btn-sm">Batal Pilih</button>';
    html += '<button id="knk-submit-btn" type="button" class="btn btn-primary"' + (selectedCount === 0 ? ' disabled' : '') + '>Proses ' + UI.escapeHtml(state.aksi) + ' (' + selectedCount + ')</button>';
    html += '</div></div>';

    if (list.length === 0) {
      html += '<div class="empty-state"><h3>Tidak ada siswa aktif di kelas asal ini</h3><p>Pilih kelas asal lain atau pastikan siswa berstatus Aktif.</p></div>';
    } else {
      html += '<div class="table-wrap"><table class="data-table">';
      html += '<thead><tr><th style="width:44px;">Pilih</th><th>NIS / NISN</th><th>Nama Lengkap</th><th>L/P</th><th>Status</th></tr></thead><tbody>';
      list.forEach(function (s) {
        var checked = state.selectedIds[s.id] ? ' checked' : '';
        html += '<tr>';
        html += '<td><input type="checkbox" data-knk-cb="' + UI.escapeHtml(s.id) + '"' + checked + ' aria-label="Pilih ' + UI.escapeHtml(s.nama_lengkap) + '"></td>';
        html += '<td class="mono">' + UI.escapeHtml((s.nis || '-') + ' / ' + (s.nisn || '-')) + '</td>';
        html += '<td><strong>' + UI.escapeHtml(s.nama_lengkap) + '</strong></td>';
        html += '<td>' + UI.escapeHtml(s.jk || '-') + '</td>';
        html += '<td><span class="status-pill status-ok">' + UI.escapeHtml(s.status) + '</span></td>';
        html += '</tr>';
      });
      html += '</tbody></table></div>';
    }

    html += '</section></div>';
    container.innerHTML = html;
    bindEvents(container, list);
  }

  function bindEvents(container, list) {
    container.querySelector('#knk-refresh-btn').addEventListener('click', function () { mount(container); });
    container.querySelector('#knk-asal').addEventListener('change', function (e) {
      state.kelasAsal = e.target.value;
      state.selectedIds = {};
      render(container);
    });
    container.querySelector('#knk-tujuan').addEventListener('change', function (e) { state.kelasTujuan = e.target.value; });
    container.querySelector('#knk-tp').addEventListener('change', function (e) { state.tpTujuan = e.target.value; });
    container.querySelector('#knk-aksi').addEventListener('change', function (e) { state.aksi = e.target.value; render(container); });

    container.querySelector('#knk-check-all').addEventListener('click', function () {
      list.forEach(function (s) { state.selectedIds[s.id] = true; });
      render(container);
    });
    container.querySelector('#knk-uncheck-all').addEventListener('click', function () {
      state.selectedIds = {};
      render(container);
    });

    container.querySelectorAll('[data-knk-cb]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var id = cb.getAttribute('data-knk-cb');
        if (cb.checked) state.selectedIds[id] = true;
        else delete state.selectedIds[id];
        render(container);
      });
    });

    var submitBtn = container.querySelector('#knk-submit-btn');
    if (submitBtn) {
      submitBtn.addEventListener('click', async function () {
        var ids = list.filter(function (s) { return Boolean(state.selectedIds[s.id]); }).map(function (s) { return s.id; });
        if (ids.length === 0) return;
        if (!state.kelasTujuan) {
          UI.showToast('Pilih kelas tujuan terlebih dahulu.', 'danger');
          return;
        }
        if (!window.confirm('Proses ' + state.aksi + ' untuk ' + ids.length + ' siswa terpilih?')) return;

        submitBtn.disabled = true;
        submitBtn.textContent = 'Memproses...';
        try {
          var res = await window.SIM004_API.post('bisd.kenaikan.promoteBatch', {
            studentIds: ids,
            id_kelas_tujuan: state.kelasTujuan,
            id_tahun_pelajaran_tujuan: state.tpTujuan,
            aksi: state.aksi
          });
          state.result = res;
          UI.showToast('Berhasil memproses ' + res.processed + ' siswa.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal memproses kenaikan kelas.', 'danger');
          submitBtn.disabled = false;
          render(container);
        }
      });
    }
  }

  return { mount: mount };
})();
