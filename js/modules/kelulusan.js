/**
 * Modul Kelulusan Massal (Tingkat 9 -> Lulus + Alumni + Riwayat) - Fase 2B.
 */
window.SIM004_KELULUSAN = (function () {
  var UI = window.SIM004_UI;
  var state = {
    items: [],
    siswa: [],
    kelas: [],
    tahunPelajaran: [],
    selectedKelas: '',
    selectedTp: '',
    tanggalLulus: '',
    selectedIds: {},
    rowInputs: {}
  };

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
      var res = await window.SIM004_API.post('bisd.kelulusan.list', {});
      state.items = (res && res.items) || [];
      state.siswa = (res && res.siswa) || [];
      state.kelas = (res && res.kelas) || [];
      state.tahunPelajaran = (res && res.tahunPelajaran) || [];
      state.selectedIds = {};
      state.rowInputs = {};
      var activeTp = state.tahunPelajaran.find(function (t) { return t.status_aktif; });
      if (!state.selectedTp && activeTp) state.selectedTp = activeTp.id;
      if (!state.tanggalLulus) state.tanggalLulus = new Date().toISOString().slice(0, 10);
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Data Kelulusan',
        err.message || 'Tidak dapat membaca Data_Kelulusan.',
        function () { mount(container); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function getCandidates() {
    var kelas9Ids = {};
    state.kelas.forEach(function (k) {
      if (String(k.tingkat) === '9') kelas9Ids[k.id] = true;
    });
    return state.siswa.filter(function (s) {
      if (s.status !== 'Aktif') return false;
      if (state.selectedKelas) return s.id_kelas_aktif === state.selectedKelas;
      if (Object.keys(kelas9Ids).length > 0) return Boolean(kelas9Ids[s.id_kelas_aktif]);
      return true;
    });
  }

  function render(container) {
    var candidates = getCandidates();
    var selectedCount = candidates.filter(function (s) { return Boolean(state.selectedIds[s.id]); }).length;

    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Kelulusan Siswa</h1><p class="page-desc">Luluskan siswa tingkat 9 secara massal, otomatis membentuk Data Alumni dan Riwayat Lulus.</p></div>';
    html += '<div class="row-actions"><button id="lls-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button></div>';
    html += '</div>';

    // Bagian 1: Proses Kelulusan Massal
    html += '<section class="card stack-md">';
    html += '<h2>1. Proses Kelulusan Massal (Kelas 9)</h2>';
    html += '<div class="filter-bar">';
    html += '<div class="field"><label for="lls-kelas">Filter Kelas</label><select id="lls-kelas"><option value="">Semua Kelas Tingkat 9</option>';
    state.kelas.forEach(function (k) {
      html += '<option value="' + UI.escapeHtml(k.id) + '"' + (state.selectedKelas === k.id ? ' selected' : '') + '>' + UI.escapeHtml(k.nama_kelas + ' (Tingkat ' + k.tingkat + ')') + '</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label for="lls-tp">Tahun Pelajaran</label><select id="lls-tp"><option value="">-- Pilih TP --</option>';
    state.tahunPelajaran.forEach(function (tp) {
      html += '<option value="' + UI.escapeHtml(tp.id) + '"' + (state.selectedTp === tp.id ? ' selected' : '') + '>' + UI.escapeHtml(tp.tahun_pelajaran + ' (' + tp.semester + ')') + '</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label for="lls-tgl">Tanggal Kelulusan</label><input id="lls-tgl" type="date" value="' + UI.escapeHtml(state.tanggalLulus) + '"></div>';
    html += '</div>';

    html += '<div class="card-header"><h3>Daftar Calon Lulus (' + selectedCount + ' / ' + candidates.length + ' dipilih)</h3>';
    html += '<div class="row-actions">';
    html += '<button id="lls-check-all" type="button" class="btn btn-secondary btn-sm">Pilih Semua</button>';
    html += '<button id="lls-uncheck-all" type="button" class="btn btn-ghost btn-sm">Batal Pilih</button>';
    html += '<button id="lls-process-btn" type="button" class="btn btn-primary"' + (selectedCount === 0 ? ' disabled' : '') + '>Proses Lulus (' + selectedCount + ')</button>';
    html += '</div></div>';

    if (candidates.length === 0) {
      html += '<div class="empty-state"><h3>Tidak ada siswa aktif pada filter kelas ini</h3><p>Pilih kelas lain atau pastikan siswa tingkat 9 masih berstatus Aktif.</p></div>';
    } else {
      html += '<div class="table-wrap"><table class="data-table">';
      html += '<thead><tr><th style="width:44px;">Pilih</th><th>Siswa</th><th>No. SKL</th><th>No. Ijazah</th><th>Rata-rata</th></tr></thead><tbody>';
      candidates.forEach(function (s) {
        var inp = state.rowInputs[s.id] || {};
        var checked = state.selectedIds[s.id] ? ' checked' : '';
        html += '<tr>';
        html += '<td><input type="checkbox" data-lls-cb="' + UI.escapeHtml(s.id) + '"' + checked + ' aria-label="Pilih ' + UI.escapeHtml(s.nama_lengkap) + '"></td>';
        html += '<td><strong>' + UI.escapeHtml(s.nama_lengkap) + '</strong><div class="field-hint mono">' + UI.escapeHtml(s.nisn || '-') + '</div></td>';
        html += '<td><input type="text" data-lls-field="no_skl" data-lls-sid="' + UI.escapeHtml(s.id) + '" value="' + UI.escapeHtml(inp.no_skl || '') + '" placeholder="No. SKL" style="min-width:130px;"></td>';
        html += '<td><input type="text" data-lls-field="no_ijazah" data-lls-sid="' + UI.escapeHtml(s.id) + '" value="' + UI.escapeHtml(inp.no_ijazah || '') + '" placeholder="No. Ijazah" style="min-width:130px;"></td>';
        html += '<td><input type="text" data-lls-field="nilai_rata_rata" data-lls-sid="' + UI.escapeHtml(s.id) + '" value="' + UI.escapeHtml(inp.nilai_rata_rata || '') + '" placeholder="85.5" style="width:80px;"></td>';
        html += '</tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</section>';

    // Bagian 2: Daftar Kelulusan Tercatat
    html += '<section class="card stack-md">';
    html += '<div class="card-header"><h2>2. Riwayat Kelulusan Tercatat</h2><span class="status-pill status-info">' + state.items.length + ' Siswa</span></div>';
    if (state.items.length === 0) {
      html += '<div class="empty-state"><h3>Belum ada data kelulusan tercatat</h3><p>Gunakan panel di atas untuk meluluskan siswa kelas 9.</p></div>';
    } else {
      html += '<div class="table-wrap"><table class="data-table">';
      html += '<thead><tr><th>Tanggal</th><th>Siswa</th><th>Tahun Pelajaran</th><th>No. SKL / Ijazah</th><th>Nilai</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
      state.items.forEach(function (item) {
        html += '<tr>';
        html += '<td class="tabular">' + UI.escapeHtml(item.tanggal_lulus || '-') + '</td>';
        html += '<td><strong>' + UI.escapeHtml(item.nama_siswa) + '</strong><div class="field-hint mono">' + UI.escapeHtml(item.nisn_siswa || '-') + '</div></td>';
        html += '<td>' + UI.escapeHtml(item.nama_tp || '-') + '</td>';
        html += '<td class="mono">' + UI.escapeHtml(item.no_skl || '-') + '<div class="field-hint">' + UI.escapeHtml(item.no_ijazah || '-') + '</div></td>';
        html += '<td class="tabular">' + UI.escapeHtml(item.nilai_rata_rata || '-') + '</td>';
        html += '<td><span class="status-pill status-ok">' + UI.escapeHtml(item.status_lulus || 'Lulus') + '</span></td>';
        html += '<td><button type="button" class="btn btn-danger btn-sm" data-lls-del="' + UI.escapeHtml(item.id) + '">Hapus</button></td>';
        html += '</tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</section></div>';

    container.innerHTML = html;
    bindEvents(container, candidates);
  }

  function bindEvents(container, candidates) {
    container.querySelector('#lls-refresh-btn').addEventListener('click', function () { mount(container); });
    container.querySelector('#lls-kelas').addEventListener('change', function (e) { state.selectedKelas = e.target.value; state.selectedIds = {}; render(container); });
    container.querySelector('#lls-tp').addEventListener('change', function (e) { state.selectedTp = e.target.value; });
    container.querySelector('#lls-tgl').addEventListener('change', function (e) { state.tanggalLulus = e.target.value; });

    container.querySelector('#lls-check-all').addEventListener('click', function () {
      candidates.forEach(function (s) { state.selectedIds[s.id] = true; });
      render(container);
    });
    container.querySelector('#lls-uncheck-all').addEventListener('click', function () {
      state.selectedIds = {};
      render(container);
    });

    container.querySelectorAll('[data-lls-cb]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var id = cb.getAttribute('data-lls-cb');
        if (cb.checked) state.selectedIds[id] = true;
        else delete state.selectedIds[id];
        render(container);
      });
    });

    container.querySelectorAll('[data-lls-field]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var sid = inp.getAttribute('data-lls-sid');
        var field = inp.getAttribute('data-lls-field');
        if (!state.rowInputs[sid]) state.rowInputs[sid] = {};
        state.rowInputs[sid][field] = inp.value;
      });
    });

    var processBtn = container.querySelector('#lls-process-btn');
    if (processBtn) {
      processBtn.addEventListener('click', async function () {
        var selected = candidates.filter(function (s) { return Boolean(state.selectedIds[s.id]); });
        if (selected.length === 0) return;
        if (!window.confirm('Luluskan ' + selected.length + ' siswa terpilih dan pindahkan otomatis ke Data Alumni?')) return;

        var itemsPayload = selected.map(function (s) {
          var inp = state.rowInputs[s.id] || {};
          return {
            id_siswa: s.id,
            no_skl: inp.no_skl || '',
            no_ijazah: inp.no_ijazah || '',
            nilai_rata_rata: inp.nilai_rata_rata || '',
            status_lulus: 'Lulus'
          };
        });

        processBtn.disabled = true;
        processBtn.textContent = 'Memproses Kelulusan...';
        try {
          var res = await window.SIM004_API.post('bisd.kelulusan.graduateBatch', {
            items: itemsPayload,
            id_tahun_pelajaran: state.selectedTp,
            tanggal_lulus: state.tanggalLulus
          });
          UI.showToast('Berhasil meluluskan ' + res.processed + ' siswa dan mencatat Alumni.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal memproses kelulusan.', 'danger');
          processBtn.disabled = false;
          render(container);
        }
      });
    }

    container.querySelectorAll('[data-lls-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        if (!window.confirm('Hapus catatan kelulusan ini?')) return;
        btn.disabled = true;
        try {
          await window.SIM004_API.post('bisd.kelulusan.delete', { id: btn.getAttribute('data-lls-del') });
          UI.showToast('Catatan kelulusan dihapus.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus kelulusan.', 'danger');
          btn.disabled = false;
        }
      });
    });
  }

  return { mount: mount };
})();
