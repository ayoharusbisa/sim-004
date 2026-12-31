/**
 * Modul Surat Masuk & Analisis AI (Gemini REST API) - Paket B1 (Fase 3A).
 */
window.SIM004_SURAT_MASUK = (function () {
  var UI = window.SIM004_UI;
  var state = { items: [], search: '', filterStatus: '' };

  function renderSkeleton(container) {
    container.innerHTML =
      '<div class="stack-lg">' +
      '<div class="skeleton" style="width:260px;height:32px;"></div>' +
      '<div class="card"><div class="skeleton" style="width:100%;height:220px;"></div></div>' +
      '</div>';
  }

  async function mount(container) {
    renderSkeleton(container);
    try {
      var res = await window.SIM004_API.post('persuratan.sm.list', {});
      state.items = (res && res.items) || [];
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Agenda Surat Masuk',
        err.message || 'Tidak dapat membaca Agenda_Surat_Masuk.',
        function () { mount(container); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function statusBadge(st) {
    if (st === 'Selesai') return '<span class="status-pill status-ok">Selesai</span>';
    if (st === 'Diproses') return '<span class="status-pill status-info">Diproses</span>';
    return '<span class="status-pill status-warn">' + UI.escapeHtml(st || 'Menunggu') + '</span>';
  }

  function render(container) {
    var q = state.search.toLowerCase();
    var filtered = state.items.filter(function (sm) {
      if (state.filterStatus && sm.status_disposisi !== state.filterStatus) return false;
      if (q) {
        var hay = (sm.no_agenda + ' ' + sm.nomor_surat_asal + ' ' + sm.pengirim + ' ' + sm.perihal + ' ' + sm.ringkasan_ai).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Surat Masuk & Analisis AI</h1><p class="page-desc">Catat surat masuk, unggah scan privat ke Drive, dan ekstrak ringkasan serta saran disposisi otomatis dengan Gemini AI.</p></div>';
    html += '<div class="row-actions">';
    html += '<button id="sm-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button>';
    html += '<button id="sm-add-btn" type="button" class="btn btn-primary">Catat Surat Masuk</button>';
    html += '</div></div>';

    html += '<section class="card stack-md">';
    html += '<div class="filter-bar">';
    html += '<div class="field"><label for="sm-search">Cari Surat Masuk</label><input id="sm-search" type="search" value="' + UI.escapeHtml(state.search) + '" placeholder="No. agenda, nomor surat, pengirim, perihal..."></div>';
    html += '<div class="field"><label for="sm-filter-st">Status Disposisi</label><select id="sm-filter-st"><option value="">Semua Status</option>';
    ['Menunggu', 'Diproses', 'Selesai'].forEach(function (st) {
      html += '<option value="' + st + '"' + (state.filterStatus === st ? ' selected' : '') + '>' + st + '</option>';
    });
    html += '</select></div>';
    html += '</div>';

    if (filtered.length === 0) {
      html += '<div class="empty-state"><h3>Belum ada surat masuk</h3><p>Klik Catat Surat Masuk untuk mengunggah scan surat dan menjalankan Analisis AI Otomatis.</p><button id="sm-empty-add-btn" type="button" class="btn btn-primary">Catat Surat Masuk</button></div>';
    } else {
      html += '<div class="table-wrap"><table class="data-table">';
      html += '<thead><tr><th>Agenda / Tgl</th><th>Nomor & Pengirim</th><th>Perihal & Ringkasan AI</th><th>Sifat / Tenggat</th><th>Disposisi</th><th>Aksi</th></tr></thead><tbody>';
      filtered.forEach(function (sm) {
        html += '<tr>';
        html += '<td class="mono">' + UI.escapeHtml(sm.no_agenda || '-') + '<div class="field-hint">' + UI.escapeHtml(sm.tanggal_diterima || '-') + '</div></td>';
        html += '<td><strong>' + UI.escapeHtml(sm.pengirim) + '</strong><div class="field-hint mono">' + UI.escapeHtml(sm.nomor_surat_asal || '-') + '</div></td>';
        html += '<td><strong>' + UI.escapeHtml(sm.perihal) + '</strong><div class="field-hint">' + UI.escapeHtml(sm.ringkasan_ai || '') + '</div></td>';
        html += '<td>' + UI.escapeHtml(sm.sifat_surat || 'Biasa') + '<div class="field-hint">' + UI.escapeHtml(sm.deadline_tindak_lanjut ? ('Batas: ' + sm.deadline_tindak_lanjut) : '-') + '</div></td>';
        html += '<td>' + statusBadge(sm.status_disposisi) + '</td>';
        html += '<td><div class="table-actions">';
        if (sm.file_id_scan) {
          html += '<button type="button" class="btn btn-ghost btn-sm" data-sm-view="' + UI.escapeHtml(sm.file_id_scan) + '">Lihat Scan</button>';
        }
        html += '<button type="button" class="btn btn-secondary btn-sm" data-sm-edit="' + UI.escapeHtml(sm.id) + '">Edit</button>';
        html += '<button type="button" class="btn btn-danger btn-sm" data-sm-del="' + UI.escapeHtml(sm.id) + '">Hapus</button>';
        html += '</div></td></tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</section>';

    // Modal Form Surat Masuk + Analisis AI
    html += '<div id="sm-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="sm-modal-title" hidden>';
    html += '<div class="modal-dialog modal-dialog-lg">';
    html += '<div class="modal-header"><h2 id="sm-modal-title">Catat Surat Masuk</h2>';
    html += '<button id="sm-modal-close" type="button" class="btn btn-ghost icon-btn" aria-label="Tutup modal"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>';
    html += '<form id="sm-form" class="modal-body stack-md" novalidate>';
    html += '<input name="id" type="hidden">';

    html += '<div class="dropzone-box">';
    html += '<div class="form-section-title" style="margin-top:0;border:none;padding:0;">1. Unggah Scan Surat (PDF / JPG / PNG maks 5 MB) & Analisis AI</div>';
    html += '<div class="field"><label for="sm-file">Berkas Scan Surat</label><input id="sm-file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp"></div>';
    html += '<div class="field"><label for="sm-raw-text">Atau Tempel Teks Isi Surat (Opsional untuk Analisis AI)</label><textarea id="sm-raw-text" placeholder="Kosongkan jika sudah mengunggah berkas scan PDF/gambar di atas..."></textarea></div>';
    html += '<div class="row-actions"><button id="sm-ai-btn" type="button" class="btn btn-primary btn-sm">Analisis AI Otomatis</button><span id="sm-ai-hint" class="field-hint">Ekstrak nomor, pengirim, perihal, ringkasan, dan saran disposisi langsung ke formulir.</span></div>';
    html += '<div id="sm-ai-alert" class="inline-alert inline-alert-warn" hidden></div>';
    html += '</div>';

    html += '<div class="form-grid-2">';
    html += '<div class="field"><label for="sm-no-agenda">No. Agenda (otomatis bila kosong)</label><input id="sm-no-agenda" name="no_agenda" type="text"></div>';
    html += '<div class="field"><label for="sm-no-asal">Nomor Surat Asal</label><input id="sm-no-asal" name="nomor_surat_asal" type="text"></div>';
    html += '<div class="field"><label for="sm-tgl-surat">Tanggal Surat</label><input id="sm-tgl-surat" name="tanggal_surat" type="date"></div>';
    html += '<div class="field"><label for="sm-tgl-terima">Tanggal Diterima</label><input id="sm-tgl-terima" name="tanggal_diterima" type="date"></div>';
    html += '<div class="field"><label for="sm-pengirim">Pengirim</label><input id="sm-pengirim" name="pengirim" type="text" required></div>';
    html += '<div class="field"><label for="sm-sifat">Sifat Surat</label><select id="sm-sifat" name="sifat_surat"><option value="Biasa">Biasa</option><option value="Penting">Penting</option><option value="Segera">Segera</option><option value="Rahasia">Rahasia</option></select></div>';
    html += '<div class="field"><label for="sm-deadline">Deadline Tindak Lanjut</label><input id="sm-deadline" name="deadline_tindak_lanjut" type="date"></div>';
    html += '<div class="field"><label for="sm-status">Status Disposisi</label><select id="sm-status" name="status_disposisi"><option value="Menunggu">Menunggu</option><option value="Diproses">Diproses</option><option value="Selesai">Selesai</option></select></div>';
    html += '</div>';

    html += '<div class="field"><label for="sm-perihal">Perihal</label><input id="sm-perihal" name="perihal" type="text" required></div>';
    html += '<div class="field"><label for="sm-ringkasan">Ringkasan AI / Isi Pokok</label><textarea id="sm-ringkasan" name="ringkasan_ai"></textarea></div>';
    html += '<div class="field"><label for="sm-saran">Saran Disposisi</label><textarea id="sm-saran" name="saran_disposisi"></textarea></div>';
    html += '<div class="field"><label for="sm-catatan">Catatan Kepala Sekolah</label><textarea id="sm-catatan" name="catatan_kepsek"></textarea></div>';

    html += '<div id="sm-error" class="inline-alert inline-alert-danger" role="alert" hidden></div>';
    html += '<div class="modal-footer"><button id="sm-cancel" type="button" class="btn btn-secondary">Batal</button><button id="sm-submit" type="submit" class="btn btn-primary">Simpan Surat Masuk</button></div>';
    html += '</form></div></div>';

    html += '</div>';
    container.innerHTML = html;
    bindEvents(container);
  }

  function bindEvents(container) {
    var modal = container.querySelector('#sm-modal');
    var form = container.querySelector('#sm-form');
    var errBox = container.querySelector('#sm-error');
    var aiAlert = container.querySelector('#sm-ai-alert');
    var titleEl = container.querySelector('#sm-modal-title');
    var submitBtn = container.querySelector('#sm-submit');
    var fileInput = container.querySelector('#sm-file');
    var aiBtn = container.querySelector('#sm-ai-btn');
    var pendingFile = { base64: '', mimeType: '', fileName: '' };

    function closeModal() {
      modal.hidden = true;
      form.reset();
      errBox.hidden = true;
      aiAlert.hidden = true;
      pendingFile = { base64: '', mimeType: '', fileName: '' };
    }

    function openModal(item) {
      form.reset();
      errBox.hidden = true;
      aiAlert.hidden = true;
      pendingFile = { base64: '', mimeType: '', fileName: '' };
      titleEl.textContent = item ? 'Edit Surat Masuk' : 'Catat Surat Masuk';
      var keys = [
        'id', 'no_agenda', 'nomor_surat_asal', 'tanggal_surat', 'tanggal_diterima',
        'pengirim', 'perihal', 'sifat_surat', 'ringkasan_ai', 'saran_disposisi',
        'deadline_tindak_lanjut', 'status_disposisi', 'catatan_kepsek'
      ];
      keys.forEach(function (k) {
        if (form.elements[k]) form.elements[k].value = item ? (item[k] || '') : '';
      });
      if (!item) {
        form.elements.tanggal_diterima.value = new Date().toISOString().slice(0, 10);
        form.elements.sifat_surat.value = 'Biasa';
        form.elements.status_disposisi.value = 'Menunggu';
      }
      modal.hidden = false;
    }

    if (fileInput) {
      fileInput.addEventListener('change', function () {
        var f = fileInput.files && fileInput.files[0];
        if (!f) { pendingFile = { base64: '', mimeType: '', fileName: '' }; return; }
        if (f.size > 5 * 1024 * 1024) {
          UI.showToast('Ukuran file scan maksimal 5 MB.', 'danger');
          fileInput.value = '';
          return;
        }
        var reader = new FileReader();
        reader.onload = function () {
          pendingFile = {
            base64: String(reader.result || ''),
            mimeType: f.type || 'application/pdf',
            fileName: f.name
          };
        };
        reader.readAsDataURL(f);
      });
    }

    if (aiBtn) {
      aiBtn.addEventListener('click', async function () {
        var textContent = container.querySelector('#sm-raw-text').value.trim();
        if (!pendingFile.base64 && !textContent) {
          UI.showToast('Unggah berkas scan atau tempel teks surat terlebih dahulu.', 'warn');
          return;
        }
        aiAlert.hidden = true;
        aiBtn.disabled = true;
        aiBtn.textContent = 'Menganalisis dengan Gemini...';
        try {
          var res = await window.SIM004_API.post('persuratan.sm.analyzeAi', {
            textContent: textContent,
            fileBase64: pendingFile.base64,
            mimeType: pendingFile.mimeType
          });
          if (res && res.aiConfigured === false) {
            aiAlert.className = 'inline-alert inline-alert-warn';
            aiAlert.textContent = res.message || 'GEMINI_API_KEY belum dikonfigurasi.';
            aiAlert.hidden = false;
            return;
          }
          var ex = (res && res.extracted) || {};
          ['nomor_surat_asal', 'tanggal_surat', 'pengirim', 'perihal', 'sifat_surat', 'ringkasan_ai', 'deadline_tindak_lanjut', 'saran_disposisi'].forEach(function (k) {
            if (ex[k] && form.elements[k]) form.elements[k].value = ex[k];
          });
          aiAlert.className = 'inline-alert inline-alert-ok';
          aiAlert.textContent = 'Hasil Analisis AI (' + (res.model || 'Gemini') + ') diisikan ke formulir. Silakan tinjau sebelum menyimpan.';
          aiAlert.hidden = false;
          UI.showToast('Analisis AI selesai. Periksa hasil di formulir.', 'ok');
        } catch (err) {
          aiAlert.className = 'inline-alert inline-alert-danger';
          aiAlert.textContent = err.message || 'Gagal menganalisis surat dengan AI.';
          aiAlert.hidden = false;
        } finally {
          aiBtn.disabled = false;
          aiBtn.textContent = 'Analisis AI Otomatis';
        }
      });
    }

    var searchEl = container.querySelector('#sm-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.search = searchEl.value;
        var pos = searchEl.selectionStart;
        render(container);
        var next = container.querySelector('#sm-search');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }
    container.querySelector('#sm-filter-st').addEventListener('change', function (e) { state.filterStatus = e.target.value; render(container); });
    container.querySelector('#sm-refresh-btn').addEventListener('click', function () { mount(container); });
    container.querySelector('#sm-add-btn').addEventListener('click', function () { openModal(null); });
    var emptyAdd = container.querySelector('#sm-empty-add-btn');
    if (emptyAdd) emptyAdd.addEventListener('click', function () { openModal(null); });
    container.querySelector('#sm-modal-close').addEventListener('click', closeModal);
    container.querySelector('#sm-cancel').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    container.querySelectorAll('[data-sm-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var found = state.items.find(function (x) { return x.id === btn.getAttribute('data-sm-edit'); });
        if (found) openModal(found);
      });
    });

    container.querySelectorAll('[data-sm-view]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var fid = btn.getAttribute('data-sm-view');
        btn.disabled = true;
        try {
          var res = await window.SIM004_API.post('persuratan.sm.getFile', { file_id: fid });
          if (res && res.data_url) {
            var a = document.createElement('a');
            a.href = res.data_url;
            a.download = res.file_name || 'scan_surat_masuk';
            a.click();
          }
        } catch (err) {
          UI.showToast(err.message || 'Gagal membuka berkas scan.', 'danger');
        } finally {
          btn.disabled = false;
        }
      });
    });

    container.querySelectorAll('[data-sm-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        if (!window.confirm('Hapus data surat masuk ini?')) return;
        btn.disabled = true;
        try {
          await window.SIM004_API.post('persuratan.sm.delete', { id: btn.getAttribute('data-sm-del') });
          UI.showToast('Surat masuk dihapus.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus surat masuk.', 'danger');
          btn.disabled = false;
        }
      });
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      var payload = {};
      fd.forEach(function (v, k) { payload[k] = String(v).trim(); });
      if (!payload.pengirim || !payload.perihal) {
        errBox.textContent = 'Pengirim dan perihal wajib diisi.';
        errBox.hidden = false;
        return;
      }
      if (pendingFile.base64) {
        payload.scanBase64 = pendingFile.base64;
        payload.scanMimeType = pendingFile.mimeType;
        payload.scanFileName = pendingFile.fileName;
      }
      errBox.hidden = true;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Menyimpan...';
      try {
        await window.SIM004_API.post('persuratan.sm.save', payload);
        closeModal();
        UI.showToast('Surat masuk berhasil disimpan.', 'ok');
        mount(container);
      } catch (err) {
        errBox.textContent = err.message || 'Gagal menyimpan surat masuk.';
        errBox.hidden = false;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Simpan Surat Masuk';
      }
    });
  }

  return { mount: mount };
})();
