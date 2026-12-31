/**
 * Modul Buku Agenda & Arsip Lama (2 Tab: Agenda Surat Keluar & Agenda Surat Masuk) - Paket B1.
 */
window.SIM004_BUKU_AGENDA = (function () {
  var UI = window.SIM004_UI;
  var state = {
    tab: 'keluar',
    skItems: [],
    smItems: [],
    search: '',
    filterTahun: '',
    filterSumber: ''
  };

  function renderSkeleton(container) {
    container.innerHTML =
      '<div class="stack-lg">' +
      '<div class="skeleton" style="width:240px;height:32px;"></div>' +
      '<div class="card"><div class="skeleton" style="width:100%;height:220px;"></div></div>' +
      '</div>';
  }

  async function mount(container, user) {
    renderSkeleton(container);
    var isBendahara = Boolean(user && user.peran === 'bendahara');
    state.isBendahara = isBendahara;
    if (isBendahara) state.tab = 'keluar';

    try {
      if (isBendahara) {
        var skRes = await window.SIM004_API.post('persuratan.sk.list', {});
        state.skItems = (skRes && skRes.items) || [];
        state.smItems = [];
      } else {
        var res = await Promise.all([
          window.SIM004_API.post('persuratan.sk.list', {}),
          window.SIM004_API.post('persuratan.sm.list', {})
        ]);
        state.skItems = (res[0] && res[0].items) || [];
        state.smItems = (res[1] && res[1].items) || [];
      }
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Buku Agenda',
        err.message || 'Tidak dapat membaca agenda surat dari server.',
        function () { mount(container, user); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function render(container) {
    var yearsMap = {};
    state.skItems.forEach(function (x) { if (x.tahun) yearsMap[String(x.tahun)] = true; });
    state.smItems.forEach(function (x) { var y = String(x.tanggal_diterima || '').substring(0, 4); if (y) yearsMap[y] = true; });
    var years = Object.keys(yearsMap).sort().reverse();

    var q = state.search.toLowerCase();

    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Buku Agenda & Arsip Lama</h1><p class="page-desc">Arsip terpadu seluruh Surat Keluar, Surat Masuk, dan pencatatan Arsip Lama sekolah.</p></div>';
    html += '<div class="row-actions">';
    html += '<button id="ag-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button>';
    if (!state.isBendahara) {
      html += '<button id="ag-arsip-btn" type="button" class="btn btn-primary">Catat Arsip Lama</button>';
    }
    html += '</div></div>';

    html += '<div class="tab-bar" role="tablist">';
    html += '<button type="button" class="tab-btn' + (state.tab === 'keluar' ? ' is-active' : '') + '" data-ag-tab="keluar" role="tab">Agenda Surat Keluar (' + state.skItems.length + ')</button>';
    if (!state.isBendahara) {
      html += '<button type="button" class="tab-btn' + (state.tab === 'masuk' ? ' is-active' : '') + '" data-ag-tab="masuk" role="tab">Agenda Surat Masuk (' + state.smItems.length + ')</button>';
    }
    html += '</div>';

    html += '<section class="card stack-md">';
    html += '<div class="filter-bar">';
    html += '<div class="field"><label for="ag-search">Pencarian Cepat</label><input id="ag-search" type="search" value="' + UI.escapeHtml(state.search) + '" placeholder="Nomor surat, perihal, tujuan/pengirim..."></div>';
    html += '<div class="field"><label for="ag-tahun">Filter Tahun</label><select id="ag-tahun"><option value="">Semua Tahun</option>';
    years.forEach(function (y) {
      html += '<option value="' + UI.escapeHtml(y) + '"' + (state.filterTahun === y ? ' selected' : '') + '>' + UI.escapeHtml(y) + '</option>';
    });
    html += '</select></div>';
    if (state.tab === 'keluar') {
      html += '<div class="field"><label for="ag-sumber">Sumber Modul</label><select id="ag-sumber"><option value="">Semua Modul</option>';
      ['SURAT_KELUAR', 'SURAT_BANK', 'DAFTAR_PIKET', 'SPPD', 'ARSIP_LAMA'].forEach(function (s) {
        html += '<option value="' + s + '"' + (state.filterSumber === s ? ' selected' : '') + '>' + s + '</option>';
      });
      html += '</select></div>';
    }
    html += '</div>';

    if (state.tab === 'keluar') {
      var filteredSk = state.skItems.filter(function (item) {
        if (state.filterTahun && String(item.tahun) !== state.filterTahun) return false;
        if (state.filterSumber && item.sumber_modul !== state.filterSumber) return false;
        if (q) {
          var hay = (item.nomor_surat_lengkap + ' ' + item.perihal + ' ' + item.tujuan + ' ' + item.sumber_modul).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      if (filteredSk.length === 0) {
        html += '<div class="empty-state"><h3>Belum ada arsip surat keluar</h3><p>Terbitkan surat melalui Generator Surat Keluar atau catat surat lama melalui tombol Catat Arsip Lama.</p></div>';
      } else {
        html += '<div class="table-wrap"><table class="data-table">';
        html += '<thead><tr><th>Nomor Surat</th><th>Tanggal</th><th>Perihal & Tujuan</th><th>Sumber / Mode TTD</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
        filteredSk.forEach(function (item) {
          html += '<tr>';
          html += '<td class="mono"><strong>' + UI.escapeHtml(item.nomor_surat_lengkap) + '</strong></td>';
          html += '<td class="tabular">' + UI.escapeHtml(item.tanggal_surat || '-') + '</td>';
          html += '<td><strong>' + UI.escapeHtml(item.perihal) + '</strong><div class="field-hint">Kepada: ' + UI.escapeHtml(item.tujuan || '-') + '</div></td>';
          html += '<td><span class="status-pill status-info">' + UI.escapeHtml(item.sumber_modul || '-') + '</span><div class="field-hint">' + UI.escapeHtml(item.mode_ttd || '-') + '</div></td>';
          html += '<td>' + UI.escapeHtml(item.status || 'Terbit') + '</td>';
          html += '<td><div class="table-actions">';
          if (item.file_id_pdf) {
            html += '<button type="button" class="btn btn-secondary btn-sm" data-ag-dl-sk="' + UI.escapeHtml(item.file_id_pdf) + '">Unduh PDF</button>';
          }
          if (!state.isBendahara) {
            html += '<button type="button" class="btn btn-danger btn-sm" data-ag-del-sk="' + UI.escapeHtml(item.id) + '">Hapus</button>';
          }
          html += '</div></td></tr>';
        });
        html += '</tbody></table></div>';
      }
    } else {
      var filteredSm = state.smItems.filter(function (item) {
        if (state.filterTahun && String(item.tanggal_diterima || '').substring(0, 4) !== state.filterTahun) return false;
        if (q) {
          var hay = (item.no_agenda + ' ' + item.nomor_surat_asal + ' ' + item.pengirim + ' ' + item.perihal).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      if (filteredSm.length === 0) {
        html += '<div class="empty-state"><h3>Belum ada arsip surat masuk</h3><p>Catat surat masuk melalui menu Surat Masuk & Analisis AI.</p></div>';
      } else {
        html += '<div class="table-wrap"><table class="data-table">';
        html += '<thead><tr><th>No. Agenda</th><th>Tanggal Terima</th><th>Pengirim & Nomor Asal</th><th>Perihal</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
        filteredSm.forEach(function (item) {
          html += '<tr>';
          html += '<td class="mono"><strong>' + UI.escapeHtml(item.no_agenda || '-') + '</strong></td>';
          html += '<td class="tabular">' + UI.escapeHtml(item.tanggal_diterima || '-') + '</td>';
          html += '<td><strong>' + UI.escapeHtml(item.pengirim) + '</strong><div class="field-hint mono">' + UI.escapeHtml(item.nomor_surat_asal || '-') + '</div></td>';
          html += '<td>' + UI.escapeHtml(item.perihal) + '</td>';
          html += '<td>' + UI.escapeHtml(item.status_disposisi || 'Menunggu') + '</td>';
          html += '<td>';
          if (item.file_id_scan) {
            html += '<button type="button" class="btn btn-secondary btn-sm" data-ag-dl-sm="' + UI.escapeHtml(item.file_id_scan) + '">Unduh Scan</button>';
          } else {
            html += '<span class="text-muted">Tanpa scan</span>';
          }
          html += '</td></tr>';
        });
        html += '</tbody></table></div>';
      }
    }
    html += '</section>';

    // Modal Catat Arsip Lama
    html += '<div id="ag-arsip-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="ag-arsip-title" hidden>';
    html += '<div class="modal-dialog">';
    html += '<div class="modal-header"><h2 id="ag-arsip-title">Catat Arsip Lama (Surat Keluar)</h2>';
    html += '<button id="ag-arsip-close" type="button" class="btn btn-ghost icon-btn" aria-label="Tutup modal"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>';
    html += '<form id="ag-arsip-form" class="modal-body stack-md" novalidate>';
    html += '<div class="form-grid-2">';
    html += '<div class="field"><label for="ar-no">Nomor Surat Lengkap</label><input id="ar-no" name="nomor_surat_lengkap" type="text" placeholder="421.3/012/SMPN.004-SL/III/2025" required></div>';
    html += '<div class="field"><label for="ar-tgl">Tanggal Surat</label><input id="ar-tgl" name="tanggal_surat" type="date" required></div>';
    html += '<div class="field"><label for="ar-kode">Kode Klasifikasi</label><input id="ar-kode" name="kode_klasifikasi" type="text" placeholder="421.3 / 800 / 900"></div>';
    html += '<div class="field"><label for="ar-urut">Nomor Urut (angka, opsional)</label><input id="ar-urut" name="nomor_urut" type="number" min="0"></div>';
    html += '</div>';
    html += '<div class="field"><label for="ar-perihal">Perihal</label><input id="ar-perihal" name="perihal" type="text" required></div>';
    html += '<div class="field"><label for="ar-tujuan">Tujuan</label><input id="ar-tujuan" name="tujuan" type="text"></div>';
    html += '<div class="field"><label for="ar-file">Unggah Scan PDF Arsip (Opsional, maks 5 MB)</label><input id="ar-file" type="file" accept="application/pdf,image/jpeg,image/png"></div>';
    html += '<div id="ar-error" class="inline-alert inline-alert-danger" role="alert" hidden></div>';
    html += '<div class="modal-footer"><button id="ar-cancel" type="button" class="btn btn-secondary">Batal</button><button id="ar-submit" type="submit" class="btn btn-primary">Simpan Arsip Lama</button></div>';
    html += '</form></div></div>';

    html += '</div>';
    container.innerHTML = html;
    bindEvents(container);
  }

  function bindEvents(container) {
    container.querySelector('#ag-refresh-btn').addEventListener('click', function () { mount(container); });

    container.querySelectorAll('[data-ag-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () { state.tab = btn.getAttribute('data-ag-tab'); render(container); });
    });

    var searchEl = container.querySelector('#ag-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.search = searchEl.value;
        var pos = searchEl.selectionStart;
        render(container);
        var next = container.querySelector('#ag-search');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }

    container.querySelector('#ag-tahun').addEventListener('change', function (e) { state.filterTahun = e.target.value; render(container); });
    var sumEl = container.querySelector('#ag-sumber');
    if (sumEl) sumEl.addEventListener('change', function (e) { state.filterSumber = e.target.value; render(container); });

    container.querySelectorAll('[data-ag-dl-sk]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        btn.disabled = true;
        try {
          var res = await window.SIM004_API.post('persuratan.sk.getPdf', { file_id: btn.getAttribute('data-ag-dl-sk') });
          if (res && res.data_url) {
            var a = document.createElement('a');
            a.href = res.data_url;
            a.download = res.file_name || 'surat_keluar.pdf';
            a.click();
          }
        } catch (err) {
          UI.showToast(err.message || 'Gagal mengunduh PDF.', 'danger');
        } finally {
          btn.disabled = false;
        }
      });
    });

    container.querySelectorAll('[data-ag-dl-sm]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        btn.disabled = true;
        try {
          var res = await window.SIM004_API.post('persuratan.sm.getFile', { file_id: btn.getAttribute('data-ag-dl-sm') });
          if (res && res.data_url) {
            var a = document.createElement('a');
            a.href = res.data_url;
            a.download = res.file_name || 'scan_surat_masuk';
            a.click();
          }
        } catch (err) {
          UI.showToast(err.message || 'Gagal mengunduh berkas scan.', 'danger');
        } finally {
          btn.disabled = false;
        }
      });
    });

    container.querySelectorAll('[data-ag-del-sk]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        if (!window.confirm('Hapus catatan agenda surat keluar ini?')) return;
        btn.disabled = true;
        try {
          await window.SIM004_API.post('persuratan.sk.delete', { id: btn.getAttribute('data-ag-del-sk') });
          UI.showToast('Catatan agenda surat keluar dihapus.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus agenda.', 'danger');
          btn.disabled = false;
        }
      });
    });

    // Modal Catat Arsip Lama
    var modal = container.querySelector('#ag-arsip-modal');
    var form = container.querySelector('#ag-arsip-form');
    var errBox = container.querySelector('#ar-error');
    var submitBtn = container.querySelector('#ar-submit');
    var fileInp = container.querySelector('#ar-file');
    var pendingFile = { base64: '', mimeType: '', fileName: '' };

    function closeModal() { modal.hidden = true; form.reset(); errBox.hidden = true; pendingFile = { base64: '', mimeType: '', fileName: '' }; }
    var openArsipBtn = container.querySelector('#ag-arsip-btn');
    if (openArsipBtn) {
      openArsipBtn.addEventListener('click', function () {
        form.reset();
        errBox.hidden = true;
        modal.hidden = false;
      });
    }
    container.querySelector('#ag-arsip-close').addEventListener('click', closeModal);
    container.querySelector('#ar-cancel').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    fileInp.addEventListener('change', function () {
      var f = fileInp.files && fileInp.files[0];
      if (!f) { pendingFile = { base64: '', mimeType: '', fileName: '' }; return; }
      if (f.size > 5 * 1024 * 1024) { UI.showToast('Ukuran arsip maksimal 5 MB.', 'danger'); fileInp.value = ''; return; }
      var reader = new FileReader();
      reader.onload = function () {
        pendingFile = { base64: String(reader.result || ''), mimeType: f.type || 'application/pdf', fileName: f.name };
      };
      reader.readAsDataURL(f);
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      var payload = {};
      fd.forEach(function (v, k) { payload[k] = String(v).trim(); });
      if (!payload.nomor_surat_lengkap || !payload.perihal) {
        errBox.textContent = 'Nomor surat lengkap dan perihal wajib diisi.';
        errBox.hidden = false;
        return;
      }
      if (pendingFile.base64) {
        payload.fileBase64 = pendingFile.base64;
        payload.fileMimeType = pendingFile.mimeType;
        payload.fileName = pendingFile.fileName;
      }
      errBox.hidden = true;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Menyimpan...';
      try {
        await window.SIM004_API.post('persuratan.sk.saveArsipLama', payload);
        closeModal();
        UI.showToast('Arsip lama berhasil dicatat ke Buku Agenda.', 'ok');
        mount(container);
      } catch (err) {
        errBox.textContent = err.message || 'Gagal mencatat arsip lama.';
        errBox.hidden = false;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Simpan Arsip Lama';
      }
    });
  }

  return { mount: mount };
})();
