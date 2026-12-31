/**
 * Modul Dashboard SIM-004 (Fase 1).
 * Menampilkan 4 kartu ringkasan nyata, pintasan cepat, status antrean,
 * dan Kartu Audit TTD Digital khusus peran kepsek.
 */
window.SIM004_DASHBOARD = (function () {
  var UI = window.SIM004_UI;

  function renderSkeleton(container) {
    container.innerHTML =
      '<div class="stack-lg">' +
      '<div class="page-header"><div><div class="skeleton" style="width:180px;height:32px;"></div><div class="skeleton" style="width:280px;height:18px;margin-top:8px;"></div></div></div>' +
      '<div class="stats-grid">' +
      '<div class="card"><div class="skeleton" style="width:90px;height:14px;"></div><div class="skeleton" style="width:60px;height:32px;margin-top:10px;"></div></div>' +
      '<div class="card"><div class="skeleton" style="width:90px;height:14px;"></div><div class="skeleton" style="width:60px;height:32px;margin-top:10px;"></div></div>' +
      '<div class="card"><div class="skeleton" style="width:110px;height:14px;"></div><div class="skeleton" style="width:60px;height:32px;margin-top:10px;"></div></div>' +
      '<div class="card"><div class="skeleton" style="width:110px;height:14px;"></div><div class="skeleton" style="width:60px;height:32px;margin-top:10px;"></div></div>' +
      '</div>' +
      '<div class="card"><div class="skeleton" style="width:220px;height:20px;"></div><div class="skeleton" style="width:100%;height:110px;margin-top:12px;"></div></div>' +
      '</div>';
  }

  async function mount(container, user, navigate) {
    renderSkeleton(container);

    try {
      var data = await window.SIM004_API.post('dashboard.getSummary', {});
      renderContent(container, user, data, navigate);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Ringkasan Dashboard',
        err.message || 'Tidak dapat mengambil data dari server.',
        function () { mount(container, user, navigate); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function renderContent(container, user, data, navigate) {
    var stats = (data && data.stats) || {};
    var auditList = (data && data.auditTtdDigital) || [];
    var isKepsek = user && user.peran === 'kepsek';
    var isBendahara = user && user.peran === 'bendahara';

    var html = '<div class="stack-lg">';

    // Header
    html += '<div class="page-header">';
    html += '<div>';
    html += '<h1>Dashboard</h1>';
    html += '<p class="page-desc">Ringkasan operasional administrasi sekolah. Masuk sebagai <strong>' +
      UI.escapeHtml(user.nama_lengkap || user.username) + '</strong> (' + UI.escapeHtml(user.peran) + ').</p>';
    html += '</div>';
    html += '<div class="row-actions">';
    html += '<button id="dash-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang Ringkasan</button>';
    if (isKepsek) {
      html += '<button id="dash-goto-settings-btn" type="button" class="btn btn-primary">Buka Pengaturan Sekolah</button>';
    }
    if (isBendahara) {
      html += '<button id="dash-goto-sppd-btn" type="button" class="btn btn-primary">Buka SPPD Digital</button>';
      html += '<button id="dash-goto-bank-btn" type="button" class="btn btn-secondary">Buat Surat Bank</button>';
    }
    html += '</div>';
    html += '</div>';

    // Kartu Statistik sesuai hak akses peran
    html += '<div class="stats-grid">';
    if (isBendahara) {
      html += renderStatCard('SPPD (' + (stats.tahun_berjalan || 2027) + ')', stats.sppd_tahun_ini || 0, 'Perjalanan dinas tercatat tahun berjalan');
      html += renderStatCard('Surat Keluar (' + (stats.tahun_berjalan || 2027) + ')', stats.surat_keluar_tahun_ini || 0, 'Nomor urut terpadu tahun berjalan');
    } else {
      html += renderStatCard('Siswa Aktif', stats.siswa_aktif || 0, 'Status Aktif di Master_Siswa');
      html += renderStatCard('Siswa Mutasi', stats.siswa_mutasi || 0, 'Tercatat di Data_Mutasi');
      html += renderStatCard('GTK Aktif', stats.gtk_aktif || 0, 'Guru & Tenaga Kependidikan aktif');
      html += renderStatCard('Surat Masuk Menunggu', stats.surat_masuk_menunggu || 0, 'Status Menunggu / Diproses');
      html += renderStatCard('Surat Keluar (' + (stats.tahun_berjalan || 2027) + ')', stats.surat_keluar_tahun_ini || 0, 'Nomor urut tahun berjalan');
      html += renderStatCard('SPPD (' + (stats.tahun_berjalan || 2027) + ')', stats.sppd_tahun_ini || 0, 'Paket SPT + SPD tahun berjalan');
    }
    html += '</div>';

    // Kartu Audit TTD Digital (Khusus kepsek)
    if (isKepsek) {
      html += '<section class="card" aria-labelledby="audit-ttd-heading">';
      html += '<div class="card-header">';
      html += '<div><h2 id="audit-ttd-heading">Audit Surat TTD Digital Terbaru</h2>';
      html += '<p class="field-hint">Menampilkan maksimal 5 penerbitan surat dengan mode TTD Digital terbaru.</p></div>';
      html += '<span class="audit-badge">Khusus Kepala Sekolah</span>';
      html += '</div>';

      if (auditList.length === 0) {
        html += '<div class="empty-state">';
        html += '<h3>Belum ada penerbitan TTD Digital</h3>';
        html += '<p>Riwayat audit akan muncul otomatis setiap kali surat diterbitkan dengan mode TTD Digital pada modul Generator Surat Keluar.</p>';
        html += '<button id="dash-empty-settings-btn" type="button" class="btn btn-secondary">Kalibrasi TTD & Stempel</button>';
        html += '</div>';
      } else {
        html += '<div class="table-wrap"><table class="data-table">';
        html += '<thead><tr><th>Nomor Surat</th><th>Perihal</th><th>Penerbit</th><th>Waktu Terbit (WIB)</th><th>Pertinggal PDF</th></tr></thead>';
        html += '<tbody>';
        auditList.forEach(function (item) {
          html += '<tr>';
          html += '<td class="mono">' + UI.escapeHtml(item.nomor_surat_lengkap) + '</td>';
          html += '<td>' + UI.escapeHtml(item.perihal) + '</td>';
          html += '<td>' + UI.escapeHtml(item.dibuat_oleh) + '</td>';
          html += '<td class="tabular">' + UI.escapeHtml(item.waktu_terbit) + '</td>';
          html += '<td>';
          if (item.url_pdf_drive) {
            html += '<a href="' + UI.escapeHtml(item.url_pdf_drive) + '" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">Buka PDF</a>';
          } else {
            html += '<span class="text-muted">Tidak tersedia</span>';
          }
          html += '</td>';
          html += '</tr>';
        });
        html += '</tbody></table></div>';
      }

      html += '</section>';
    }

    // Status Antrean Offline Lokal
    html += '<section class="card">';
    html += '<div class="card-header"><h2>Status Sinkronisasi Lokal</h2><span class="status-pill status-ok">Siap</span></div>';
    html += '<p class="text-secondary">Antrean draf offline (outbox) saat ini: <strong class="tabular">0</strong> item menunggu sinkronisasi. Penyimpanan offline penuh aktif pada Fase 4.</p>';
    html += '</section>';

    html += '</div>';
    container.innerHTML = html;

    var refreshBtn = container.querySelector('#dash-refresh-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', function () {
        mount(container, user, navigate);
      });
    }

    var settingsBtn = container.querySelector('#dash-goto-settings-btn');
    if (settingsBtn && typeof navigate === 'function') {
      settingsBtn.addEventListener('click', function () {
        navigate('pengaturan');
      });
    }

    var emptySettingsBtn = container.querySelector('#dash-empty-settings-btn');
    if (emptySettingsBtn && typeof navigate === 'function') {
      emptySettingsBtn.addEventListener('click', function () {
        navigate('pengaturan');
      });
    }

    var gotoSppdBtn = container.querySelector('#dash-goto-sppd-btn');
    if (gotoSppdBtn && typeof navigate === 'function') {
      gotoSppdBtn.addEventListener('click', function () {
        navigate('sppd');
      });
    }

    var gotoBankBtn = container.querySelector('#dash-goto-bank-btn');
    if (gotoBankBtn && typeof navigate === 'function') {
      gotoBankBtn.addEventListener('click', function () {
        navigate('surat-keluar');
      });
    }
  }

  function renderStatCard(label, value, meta) {
    return (
      '<div class="card">' +
      '<div class="stat-label">' + UI.escapeHtml(label) + '</div>' +
      '<div class="stat-value">' + UI.escapeHtml(String(value)) + '</div>' +
      '<div class="stat-meta">' + UI.escapeHtml(meta) + '</div>' +
      '</div>'
    );
  }

  return {
    mount: mount
  };
})();
