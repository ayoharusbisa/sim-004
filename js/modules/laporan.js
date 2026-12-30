/**
 * Modul Laporan & Rekapitulasi BISD + GTK (Ekspor Excel SheetJS CDN & Cetak Rapi) - Fase 2C.
 */
window.SIM004_LAPORAN = (function () {
  var UI = window.SIM004_UI;
  var SHEETJS_URLS = [
    'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
  ];
  var state = { data: null };

  function loadSheetJs() {
    if (window.XLSX) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var tryNext = function (idx) {
        if (idx >= SHEETJS_URLS.length) {
          reject(new Error('Gagal memuat SheetJS dari CDN.'));
          return;
        }
        var sc = document.createElement('script');
        sc.src = SHEETJS_URLS[idx];
        sc.async = true;
        sc.onload = function () { if (window.XLSX) resolve(); else tryNext(idx + 1); };
        sc.onerror = function () { tryNext(idx + 1); };
        document.head.appendChild(sc);
      };
      tryNext(0);
    });
  }

  function renderSkeleton(container) {
    container.innerHTML =
      '<div class="stack-lg">' +
      '<div class="skeleton" style="width:240px;height:32px;"></div>' +
      '<div class="stats-grid">' +
      '<div class="card"><div class="skeleton" style="width:100%;height:70px;"></div></div>' +
      '<div class="card"><div class="skeleton" style="width:100%;height:70px;"></div></div>' +
      '<div class="card"><div class="skeleton" style="width:100%;height:70px;"></div></div>' +
      '<div class="card"><div class="skeleton" style="width:100%;height:70px;"></div></div>' +
      '</div></div>';
  }

  async function mount(container) {
    renderSkeleton(container);
    try {
      var res = await window.SIM004_API.post('bisd.laporan.getRekap', {});
      state.data = res || {};
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Laporan Rekapitulasi',
        err.message || 'Tidak dapat menghitung rekap dari server.',
        function () { mount(container); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function render(container) {
    var d = state.data || {};
    var st = d.perStatus || {};
    var mut = d.mutasiSummary || {};

    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Laporan & Rekapitulasi BISD</h1><p class="page-desc">Ringkasan data siswa per kelas, agama, status, mutasi, kelulusan, dan GTK. Diperbarui: ' + UI.escapeHtml(d.generatedAtWib || '-') + ' WIB.</p></div>';
    html += '<div class="row-actions no-print">';
    html += '<button id="lap-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button>';
    html += '<button id="lap-export-btn" type="button" class="btn btn-secondary">Ekspor Excel (.xlsx)</button>';
    html += '<button id="lap-print-btn" type="button" class="btn btn-primary">Cetak Laporan</button>';
    html += '</div></div>';

    // Kartu KPI Ringkas
    html += '<div class="stats-grid">';
    html += kpiCard('Siswa Aktif', st.Aktif || 0, 'Total seluruh record: ' + (st.total || 0));
    html += kpiCard('Siswa Mutasi', mut.total || 0, 'Masuk: ' + (mut.masuk || 0) + ' | Keluar: ' + (mut.keluar || 0));
    html += kpiCard('Siswa Lulus', st.Lulus || 0, 'DO tercatat: ' + (st.DO || 0));
    html += kpiCard('GTK Aktif', d.gtkAktif || 0, 'Guru & Tenaga Kependidikan');
    html += '</div>';

    // Tabel 1: Siswa Aktif per Kelas & L/P
    html += '<section class="card stack-md">';
    html += '<h2>1. Rekap Siswa Aktif per Kelas & Jenis Kelamin</h2>';
    html += renderSimpleTable(
      ['Kelas', 'Tingkat', 'Laki-laki (L)', 'Perempuan (P)', 'Total'],
      (d.perKelas || []).map(function (r) { return [r.nama_kelas, r.tingkat, r.L, r.P, r.total]; }),
      'Belum ada siswa aktif tercatat.'
    );
    html += '</section>';

    // Tabel 2: Siswa Aktif per Agama
    html += '<section class="card stack-md">';
    html += '<h2>2. Rekap Siswa Aktif per Agama</h2>';
    html += renderSimpleTable(
      ['Agama', 'Laki-laki (L)', 'Perempuan (P)', 'Total'],
      (d.perAgama || []).map(function (r) { return [r.agama, r.L, r.P, r.total]; }),
      'Belum ada data agama siswa.'
    );
    html += '</section>';

    // Tabel 3: Ringkasan Mutasi & Kelulusan
    html += '<div class="form-grid-2">';
    html += '<section class="card stack-md"><h2>3. Ringkasan Mutasi per Tahun</h2>';
    html += renderSimpleTable(
      ['Tahun', 'Masuk', 'Keluar', 'Total'],
      (d.mutasiPerTahun || []).map(function (r) { return [r.tahun, r.masuk, r.keluar, r.total]; }),
      'Belum ada catatan mutasi.'
    );
    html += '</section>';

    html += '<section class="card stack-md"><h2>4. Ringkasan Kelulusan per Tahun Pelajaran</h2>';
    html += renderSimpleTable(
      ['Tahun Pelajaran', 'Lulus', 'Belum Lulus', 'Total'],
      (d.kelulusanPerTp || []).map(function (r) { return [r.tahun_pelajaran, r.lulus, r.belum_lulus, r.total]; }),
      'Belum ada data kelulusan.'
    );
    html += '</section>';
    html += '</div>';

    // Tabel 4: Rekap GTK per Status Kepegawaian & Golongan
    html += '<div class="form-grid-2">';
    html += '<section class="card stack-md"><h2>5. Rekap GTK per Status Kepegawaian</h2>';
    html += renderSimpleTable(
      ['Status Kepegawaian', 'L', 'P', 'Total'],
      (d.gtkPerStatus || []).map(function (r) { return [r.status_kepegawaian, r.L, r.P, r.total]; }),
      'Belum ada GTK aktif.'
    );
    html += '</section>';

    html += '<section class="card stack-md"><h2>6. Rekap GTK per Pangkat / Golongan</h2>';
    html += renderSimpleTable(
      ['Pangkat / Golongan', 'Jumlah'],
      (d.gtkPerGolongan || []).map(function (r) { return [r.pangkat_golongan, r.total]; }),
      'Belum ada data golongan GTK.'
    );
    html += '</section>';
    html += '</div>';

    html += '</div>';
    container.innerHTML = html;

    container.querySelector('#lap-refresh-btn').addEventListener('click', function () { mount(container); });
    container.querySelector('#lap-print-btn').addEventListener('click', function () { window.print(); });
    container.querySelector('#lap-export-btn').addEventListener('click', async function (e) {
      var btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = 'Menyiapkan Excel...';
      try {
        await loadSheetJs();
        var wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(d.perKelas || []), 'Siswa_Per_Kelas');
        window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(d.perAgama || []), 'Siswa_Per_Agama');
        window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet([st]), 'Status_Siswa');
        window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(d.mutasiPerTahun || []), 'Mutasi');
        window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(d.kelulusanPerTp || []), 'Kelulusan');
        window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(d.gtkPerStatus || []), 'GTK_Status');
        window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(d.gtkPerGolongan || []), 'GTK_Golongan');
        var fileName = 'Rekap_BISD_SIM004_' + new Date().toISOString().slice(0, 10) + '.xlsx';
        window.XLSX.writeFile(wb, fileName);
        UI.showToast('Berkas ' + fileName + ' berhasil diunduh.', 'ok');
      } catch (err) {
        UI.showToast(err.message || 'Gagal mengekspor Excel.', 'danger');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Ekspor Excel (.xlsx)';
      }
    });
  }

  function kpiCard(label, val, meta) {
    return '<div class="card"><div class="stat-label">' + UI.escapeHtml(label) + '</div><div class="stat-value">' + UI.escapeHtml(String(val)) + '</div><div class="stat-meta">' + UI.escapeHtml(meta) + '</div></div>';
  }

  function renderSimpleTable(headers, rows, emptyText) {
    if (!rows || rows.length === 0) {
      return '<p class="text-secondary">' + UI.escapeHtml(emptyText) + '</p>';
    }
    var html = '<div class="table-wrap"><table class="data-table"><thead><tr>';
    headers.forEach(function (h) { html += '<th>' + UI.escapeHtml(h) + '</th>'; });
    html += '</tr></thead><tbody>';
    rows.forEach(function (r) {
      html += '<tr>';
      r.forEach(function (c, idx) {
        html += '<td' + (idx > 0 ? ' class="tabular"' : '') + '>' + UI.escapeHtml(String(c === undefined || c === null ? '' : c)) + '</td>';
      });
      html += '</tr>';
    });
    html += '</tbody></table></div>';
    return html;
  }

  return { mount: mount };
})();
