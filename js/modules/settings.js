/**
 * Modul Pengaturan Sekolah & Kalibrasi TTD + Stempel (Khusus kepsek, FR-04).
 */
window.SIM004_SETTINGS = (function () {
  var UI = window.SIM004_UI;

  function renderSkeleton(container) {
    container.innerHTML =
      '<div class="form-container stack-lg">' +
      '<div class="skeleton" style="width:240px;height:32px;"></div>' +
      '<div class="card stack-md"><div class="skeleton" style="width:180px;height:20px;"></div><div class="skeleton" style="width:100%;height:140px;"></div></div>' +
      '<div class="card stack-md"><div class="skeleton" style="width:220px;height:20px;"></div><div class="skeleton" style="width:100%;height:180px;"></div></div>' +
      '</div>';
  }

  async function mount(container, user) {
    if (!user || user.peran !== 'kepsek') {
      container.innerHTML =
        '<div class="empty-state" role="alert">' +
        '<h3>Akses Dibatasi</h3>' +
        '<p>Halaman Pengaturan Sekolah dan Kalibrasi TTD Digital hanya dapat diakses oleh akun Kepala Sekolah (kepsek).</p>' +
        '</div>';
      return;
    }

    renderSkeleton(container);

    try {
      var res = await window.SIM004_API.post('settings.get', {});
      renderForm(container, res);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Pengaturan Sekolah',
        err.message || 'Terjadi kesalahan saat membaca DB_KONFIGURASI.',
        function () { mount(container, user); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function renderForm(container, res) {
    var cfg = (res && res.config) || {};
    var hasKey = Boolean(res && (res.has_api_key || res.hasGeminiApiKey));
    var maskedKey = (res && (res.masked_key || res.geminiApiKeyMasked)) || '';
    var geminiModel = (res && res.geminiModel) || 'gemini-2.5-flash';
    var gtkOptions = (res && res.gtkOptions) || [];
    var lebarPx = Number(cfg.ttd_lebar_px || 160);
    var offsetX = Number(cfg.ttd_offset_x || 0);
    var offsetY = Number(cfg.ttd_offset_y || 0);
    var kopBaris1 = cfg.kop_baris_1 || 'PEMERINTAH KABUPATEN HUMBANG HASUNDUTAN';
    var kopBaris2 = cfg.kop_baris_2 || 'DINAS PENDIDIKAN';
    var kopBaris3 = cfg.kop_baris_3 || 'UPT SMP NEGERI 004 SILAGALAGA';
    var kopAlamat = cfg.kop_alamat || 'Silagalaga, Kec. Doloksanggul, Kab. Humbang Hasundutan, Sumatera Utara 22457';
    var kopEmail = cfg.kop_email || cfg.kop_pos_el || 'Email: smpnegerisilagalaga@gmail.com';
    var kopLogoPreview = (res && res.kopLogoPreview) || '';
    var kopGambarJadiPreview = (res && res.kopGambarJadiPreview) || '';

    var html = '<div class="form-container stack-lg">';

    html += '<div class="page-header">';
    html += '<div><h1>Pengaturan Sekolah</h1>';
    html += '<p class="page-desc">Kelola identitas instansi, API Key Gemini di server, dan kalibrasi 1 gambar PNG TTD + Stempel.</p></div>';
    html += '</div>';

    // Form Identitas Instansi & Gemini API Key
    html += '<form id="settings-main-form" class="stack-lg">';

    html += '<section class="card stack-md">';
    html += '<h2>Identitas Instansi & Kepala Sekolah</h2>';
    html += '<div class="form-grid-2">';
    html += fieldInput('cfg-nama-sekolah', 'nama_sekolah', 'Nama Sekolah', cfg.nama_sekolah || '');
    html += fieldInput('cfg-npsn', 'npsn', 'NPSN', cfg.npsn || '');
    html += fieldInput('cfg-kode-unit', 'kode_unit', 'Kode Unit Surat (2027)', cfg.kode_unit || 'SMPN.004-SL');
    html += fieldInput('cfg-kabkota', 'kabupaten_kota', 'Kabupaten / Kota', cfg.kabupaten_kota || '');
    html += fieldInput('cfg-nama-kepsek', 'nama_kepsek', 'Nama Kepala Sekolah (dengan gelar)', cfg.nama_kepsek || '');
    html += fieldInput('cfg-nip-kepsek', 'nip_kepsek', 'NIP Kepala Sekolah', cfg.nip_kepsek || '');
    html += '</div>';
    html += '<div class="field"><label for="cfg-alamat">Alamat Sekolah</label><input id="cfg-alamat" name="alamat_sekolah" type="text" value="' + UI.escapeHtml(cfg.alamat_sekolah || '') + '"></div>';
    html += '<div class="field"><label for="cfg-prompt-gaya">Acuan Gaya Bahasa AI (System Prompt)</label><textarea id="cfg-prompt-gaya" name="system_prompt_gaya">' + UI.escapeHtml(cfg.system_prompt_gaya || '') + '</textarea></div>';
    html += '</section>';

    // Kop Surat Resmi & Upload Logo Pemkab
    html += '<section class="card stack-md">';
    html += '<h2>Kop Surat Resmi</h2>';
    html += '<p class="field-hint">Digunakan terpusat di seluruh PDF Surat Keluar, Surat Tugas, SK, SPPD, dan Buku Induk Siswa. File logo & gambar kop disimpan <strong>privat</strong> di Google Drive sekolah.</p>';

    html += '<div class="form-grid-2">';
    html += '<div class="field">';
    html += '<label for="kop-logo-input">Logo Pemkab Humbang Hasundutan (PNG/JPG, maks 2 MB)</label>';
    html += '<input id="kop-logo-input" type="file" accept="image/png,image/jpeg">';
    html += '<div class="row-actions">';
    html += '<span id="kop-logo-status" class="field-hint">' + (cfg.kop_logo_pemkab_file_id ? 'Tersimpan privat (' + UI.escapeHtml(cfg.kop_logo_pemkab_file_id.slice(0, 10)) + '...)' : 'Belum ada logo Pemkab diunggah.') + '</span>';
    html += '<button id="kop-logo-clear-btn" type="button" class="btn btn-ghost btn-sm"' + (cfg.kop_logo_pemkab_file_id ? '' : ' hidden') + '>Hapus Logo</button>';
    html += '</div></div>';

    html += '<div class="field">';
    html += '<label for="kop-jadi-input">Gambar Kop Jadi (PNG/JPG, Opsional)</label>';
    html += '<input id="kop-jadi-input" type="file" accept="image/png,image/jpeg">';
    html += '<div class="row-actions">';
    html += '<span id="kop-jadi-status" class="field-hint">' + (cfg.kop_gambar_jadi_file_id ? 'Aktif — menggantikan kop tabel (' + UI.escapeHtml(cfg.kop_gambar_jadi_file_id.slice(0, 10)) + '...)' : 'Opsional: kosongkan untuk memakai kop teks + logo Pemkab.') + '</span>';
    html += '<button id="kop-jadi-clear-btn" type="button" class="btn btn-ghost btn-sm"' + (cfg.kop_gambar_jadi_file_id ? '' : ' hidden') + '>Hapus Gambar Kop</button>';
    html += '</div></div>';
    html += '</div>';

    html += '<div class="form-grid-2">';
    html += fieldInput('cfg-kop-b1', 'kop_baris_1', 'Baris 1 Kop (Pemda, Bold 12pt)', kopBaris1);
    html += fieldInput('cfg-kop-b2', 'kop_baris_2', 'Baris 2 Kop (Dinas, Bold 13pt)', kopBaris2);
    html += '</div>';
    html += fieldInput('cfg-kop-b3', 'kop_baris_3', 'Baris 3 Kop (Nama Sekolah, Bold 14pt)', kopBaris3);
    html += '<div class="form-grid-2">';
    html += fieldInput('cfg-kop-alamat', 'kop_alamat', 'Alamat Kop (Reguler 9pt)', kopAlamat);
    html += fieldInput('cfg-kop-email', 'kop_email', 'Email Kop (Reguler 9pt)', kopEmail);
    html += '</div>';

    html += '<div class="stack-sm">';
    html += '<span class="field-hint">Pratinjau Kop Surat Resmi (Presisi 5 Baris SI-SPPD Digital)</span>';
    html += '<div class="kop-preview-card">';
    html += '<div id="kop-preview-full-wrap"' + (kopGambarJadiPreview ? '' : ' hidden') + '>';
    html += '<img id="kop-preview-full-img" src="' + UI.escapeHtml(kopGambarJadiPreview) + '" alt="Pratinjau Gambar Kop Jadi" style="width:100%;height:auto;display:block;">';
    html += '</div>';
    html += '<div id="kop-preview-table-wrap"' + (kopGambarJadiPreview ? ' hidden' : '') + '>';
    html += '<div class="kop-preview-grid">';
    html += '<div>';
    if (kopLogoPreview) {
      html += '<img id="kop-preview-logo-img" class="kop-preview-logo" src="' + UI.escapeHtml(kopLogoPreview) + '" alt="Logo Pemkab">';
      html += '<div id="kop-preview-logo-ph" class="kop-preview-logo-placeholder" hidden>Logo Pemkab</div>';
    } else {
      html += '<img id="kop-preview-logo-img" class="kop-preview-logo" src="" alt="Logo Pemkab" hidden>';
      html += '<div id="kop-preview-logo-ph" class="kop-preview-logo-placeholder">Logo Pemkab</div>';
    }
    html += '</div>';
    html += '<div class="kop-preview-text">';
    html += '<div id="kop-prev-b1" class="kop-preview-b1">' + UI.escapeHtml(kopBaris1) + '</div>';
    html += '<div id="kop-prev-b2" class="kop-preview-b2">' + UI.escapeHtml(kopBaris2) + '</div>';
    html += '<div id="kop-prev-b3" class="kop-preview-b3">' + UI.escapeHtml(kopBaris3) + '</div>';
    html += '<div id="kop-prev-alamat" class="kop-preview-meta">' + UI.escapeHtml(kopAlamat) + '</div>';
    html += '<div id="kop-prev-email" class="kop-preview-meta">' + UI.escapeHtml(kopEmail) + '</div>';
    html += '</div></div>';
    html += '<div class="kop-preview-garis"></div>';
    html += '</div></div></div>';
    html += '</section>';

    // Data Bank & Bendahara (Keuangan / Surat Bank)
    html += '<section class="card stack-md">';
    html += '<h2>Data Bank & Bendahara (Keuangan / Surat Bank)</h2>';
    html += '<div class="form-grid-2">';
    html += fieldInput('cfg-nama-bank', 'nama_bank', 'Nama Bank Rekening Sekolah', cfg.nama_bank || 'Bank Sumut');
    html += fieldInput('cfg-norek-bos', 'nomor_rekening_bos', 'Nomor Rekening BOS', cfg.nomor_rekening_bos || '');
    html += '</div>';
    if (gtkOptions.length > 0) {
      html += '<div class="field"><label for="cfg-pick-bendahara">Pilih Bendahara dari Master GTK (Opsional)</label><select id="cfg-pick-bendahara"><option value="">-- Isi Manual atau Pilih GTK --</option>';
      gtkOptions.forEach(function (g) {
        html += '<option value="' + UI.escapeHtml(g.nama_lengkap) + '" data-nip="' + UI.escapeHtml(g.nip || '') + '">' + UI.escapeHtml(g.nama_lengkap + (g.nip ? ' (NIP ' + g.nip + ')' : '')) + '</option>';
      });
      html += '</select></div>';
    }
    html += '<div class="form-grid-2">';
    html += fieldInput('cfg-nama-bendahara', 'nama_bendahara', 'Nama Bendahara (Opsional)', cfg.nama_bendahara || '');
    html += fieldInput('cfg-nip-bendahara', 'nip_bendahara', 'NIP Bendahara (Opsional)', cfg.nip_bendahara || '');
    html += '</div>';
    html += '</section>';

    // Integrasi AI (Gemini API - Eksklusif PropertiesService)
    html += '<section class="card stack-md">';
    html += '<div class="card-header"><h2>Integrasi AI (Gemini API)</h2>';
    html += hasKey
      ? '<span id="gemini-status-pill" class="status-pill status-ok">Tersimpan (' + UI.escapeHtml(maskedKey) + ')</span>'
      : '<span id="gemini-status-pill" class="status-pill status-warn">Belum Diisi</span>';
    html += '</div>';
    html += '<div class="form-grid-2">';
    html += '<div class="field">';
    html += '<label for="cfg-gemini-key">GEMINI_API_KEY Baru (kosongkan jika tidak mengganti)</label>';
    html += '<input id="cfg-gemini-key" name="gemini_api_key" type="password" autocomplete="off" placeholder="AIza...">';
    html += '</div>';
    html += '<div class="field">';
    html += '<label for="cfg-gemini-model">Model Gemini Default</label>';
    html += '<select id="cfg-gemini-model" name="gemini_model">';
    ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'].forEach(function (m) {
      html += '<option value="' + m + '"' + (geminiModel === m ? ' selected' : '') + '>' + m + '</option>';
    });
    html += '</select></div>';
    html += '</div>';
    html += '<span class="field-hint">Disimpan eksklusif di PropertiesService Google Apps Script. Tidak pernah disimpan di Google Sheets atau dikirim ulang ke browser.</span>';
    html += '<div class="row-actions">';
    html += '<button id="gemini-test-btn" type="button" class="btn btn-secondary btn-sm"' + (hasKey ? '' : ' disabled') + '>Uji Koneksi Gemini</button>';
    html += '<button id="gemini-delete-btn" type="button" class="btn btn-danger btn-sm"' + (hasKey ? '' : ' disabled') + '>Hapus API Key</button>';
    html += '</div>';
    html += '<div id="gemini-test-result" class="inline-alert inline-alert-ok" hidden></div>';
    html += '</section>';

    // Kalibrasi 1 Gambar PNG TTD + Stempel
    html += '<section class="card stack-md">';
    html += '<h2>Kalibrasi 1 Gambar PNG TTD + Stempel</h2>';

    html += '<div class="ttd-calibration-grid">';
    html += '<div class="stack-md">';
    html += '<div class="field">';
    html += '<label for="ttd-file-input">Unggah File PNG Transparan (maks 500 KB)</label>';
    html += '<input id="ttd-file-input" type="file" accept="image/png">';
    html += '<span class="field-hint">Gunakan 1 file PNG transparan yang sudah menggabungkan tanda tangan Kepala Sekolah dan stempel sekolah.</span>';
    html += '</div>';

    html += rangeSlider('ttd-lebar-px', 'ttd_lebar_px', 'Lebar Gambar (px)', 80, 450, lebarPx, 'px');
    html += rangeSlider('ttd-offset-x', 'ttd_offset_x', 'Geser Horizontal / Offset X (mm)', -60, 40, offsetX, 'mm');
    html += rangeSlider('ttd-offset-y', 'ttd_offset_y', 'Geser Vertikal / Offset Y (mm)', -30, 50, offsetY, 'mm');

    html += '<div class="row-actions">';
    html += '<button id="ttd-test-print-btn" type="button" class="btn btn-secondary">Uji Cetak 1 Halaman</button>';
    html += '</div>';
    html += '<div id="ttd-test-result" class="inline-alert inline-alert-ok" hidden></div>';
    html += '</div>';

    // Pratinjau mini blok TTD
    html += '<div class="stack-sm">';
    html += '<span class="field-hint">Pratinjau Mini Blok Tanda Tangan</span>';
    html += '<div class="ttd-preview-box">';
    html += '<div class="ttd-preview-sig">';
    html += '<div>Silagalaga, 30 Desember 2026</div>';
    html += '<div>Kepala Sekolah,</div>';
    html += '<div class="ttd-preview-img-wrap">';
    if (cfg.url_ttd_stempel) {
      html += '<img id="ttd-preview-img" class="ttd-preview-img" src="' + UI.escapeHtml(cfg.url_ttd_stempel) + '" alt="Pratinjau TTD dan Stempel">';
    } else {
      html += '<span id="ttd-preview-placeholder" class="text-muted">Belum ada gambar PNG TTD+Stempel</span>';
      html += '<img id="ttd-preview-img" class="ttd-preview-img" src="" alt="Pratinjau TTD dan Stempel" hidden>';
    }
    html += '</div>';
    html += '<div style="font-weight:700;text-decoration:none;">' + UI.escapeHtml(cfg.nama_kepsek || 'Nama Kepala Sekolah') + '</div>';
    html += '<div style="text-decoration:none;">NIP. ' + UI.escapeHtml(cfg.nip_kepsek || '-') + '</div>';
    html += '</div>';
    html += '</div>';
    html += '</div>';

    html += '</div>';
    html += '</section>';

    html += '<div class="row-actions">';
    html += '<button id="settings-save-btn" type="submit" class="btn btn-primary">Simpan Pengaturan Sekolah</button>';
    html += '</div>';

    html += '</form>';
    html += '</div>';

    container.innerHTML = html;

    bindSettingsEvents(container);
  }

  function fieldInput(id, name, label, value) {
    return (
      '<div class="field">' +
      '<label for="' + id + '">' + UI.escapeHtml(label) + '</label>' +
      '<input id="' + id + '" name="' + name + '" type="text" value="' + UI.escapeHtml(value) + '">' +
      '</div>'
    );
  }

  function rangeSlider(id, name, label, min, max, value, unit) {
    return (
      '<div class="range-row">' +
      '<div class="range-row-head">' +
      '<label for="' + id + '">' + UI.escapeHtml(label) + '</label>' +
      '<span id="' + id + '-val" class="mono">' + UI.escapeHtml(String(value)) + ' ' + unit + '</span>' +
      '</div>' +
      '<input id="' + id + '" name="' + name + '" type="range" min="' + min + '" max="' + max + '" step="1" value="' + value + '">' +
      '</div>'
    );
  }

  function updatePreviewTransform(container) {
    var img = container.querySelector('#ttd-preview-img');
    var lebar = Number(container.querySelector('#ttd-lebar-px').value || 160);
    var offX = Number(container.querySelector('#ttd-offset-x').value || 0);
    var offY = Number(container.querySelector('#ttd-offset-y').value || 0);

    container.querySelector('#ttd-lebar-px-val').textContent = lebar + ' px';
    container.querySelector('#ttd-offset-x-val').textContent = offX + ' mm';
    container.querySelector('#ttd-offset-y-val').textContent = offY + ' mm';

    if (img) {
      img.style.width = Math.round(lebar * 0.75) + 'px';
      img.style.height = 'auto';
      img.style.transform = 'translate(' + offX + 'mm, ' + offY + 'mm)';
    }
  }

  function bindSettingsEvents(container) {
    var form = container.querySelector('#settings-main-form');
    var fileInput = container.querySelector('#ttd-file-input');
    var testBtn = container.querySelector('#ttd-test-print-btn');

    var pickBendahara = container.querySelector('#cfg-pick-bendahara');
    if (pickBendahara) {
      pickBendahara.addEventListener('change', function () {
        var opt = pickBendahara.options[pickBendahara.selectedIndex];
        if (!opt || !opt.value) return;
        var namaEl = container.querySelector('#cfg-nama-bendahara');
        var nipEl = container.querySelector('#cfg-nip-bendahara');
        if (namaEl) namaEl.value = opt.value;
        if (nipEl) nipEl.value = opt.getAttribute('data-nip') || '';
      });
    }

    var testGeminiBtn = container.querySelector('#gemini-test-btn');
    var delGeminiBtn = container.querySelector('#gemini-delete-btn');
    var geminiResultBox = container.querySelector('#gemini-test-result');
    var geminiPill = container.querySelector('#gemini-status-pill');

    if (testGeminiBtn) {
      testGeminiBtn.addEventListener('click', async function () {
        testGeminiBtn.disabled = true;
        testGeminiBtn.textContent = 'Menguji Gemini...';
        if (geminiResultBox) geminiResultBox.hidden = true;
        try {
          var resTest = await window.SIM004_API.post('settings.testGeminiApi', {});
          if (geminiResultBox) {
            geminiResultBox.className = 'inline-alert inline-alert-ok';
            geminiResultBox.textContent = 'Koneksi Gemini berhasil (' + resTest.model + '): "' + resTest.reply + '"';
            geminiResultBox.hidden = false;
          }
          UI.showToast('Koneksi Gemini API berhasil.', 'ok');
        } catch (err) {
          if (geminiResultBox) {
            geminiResultBox.className = 'inline-alert inline-alert-danger';
            geminiResultBox.textContent = err.message || 'Gagal menghubungi Gemini API.';
            geminiResultBox.hidden = false;
          }
          UI.showToast(err.message || 'Uji koneksi Gemini gagal.', 'danger');
        } finally {
          testGeminiBtn.disabled = false;
          testGeminiBtn.textContent = 'Uji Koneksi Gemini';
        }
      });
    }

    if (delGeminiBtn) {
      delGeminiBtn.addEventListener('click', async function () {
        if (!window.confirm('Hapus GEMINI_API_KEY dari server Apps Script?')) return;
        delGeminiBtn.disabled = true;
        try {
          await window.SIM004_API.post('settings.deleteGeminiApiKey', {});
          if (geminiPill) {
            geminiPill.className = 'status-pill status-warn';
            geminiPill.textContent = 'Belum Diisi';
          }
          if (testGeminiBtn) testGeminiBtn.disabled = true;
          if (geminiResultBox) geminiResultBox.hidden = true;
          UI.showToast('GEMINI_API_KEY berhasil dihapus.', 'ok');
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus API Key.', 'danger');
          delGeminiBtn.disabled = false;
        }
      });
    }

    ['#ttd-lebar-px', '#ttd-offset-x', '#ttd-offset-y'].forEach(function (sel) {
      var el = container.querySelector(sel);
      if (el) {
        el.addEventListener('input', function () {
          updatePreviewTransform(container);
        });
      }
    });
    updatePreviewTransform(container);

    // Live pratinjau teks Kop Surat Resmi (5 baris)
    [
      ['#cfg-kop-b1', '#kop-prev-b1'],
      ['#cfg-kop-b2', '#kop-prev-b2'],
      ['#cfg-kop-b3', '#kop-prev-b3'],
      ['#cfg-kop-alamat', '#kop-prev-alamat'],
      ['#cfg-kop-email', '#kop-prev-email']
    ].forEach(function (pair) {
      var inp = container.querySelector(pair[0]);
      var tgt = container.querySelector(pair[1]);
      if (inp && tgt) {
        inp.addEventListener('input', function () {
          tgt.textContent = inp.value;
        });
      }
    });

    // Unggah Logo Pemkab
    var kopLogoInput = container.querySelector('#kop-logo-input');
    var kopLogoClearBtn = container.querySelector('#kop-logo-clear-btn');
    if (kopLogoInput) {
      kopLogoInput.addEventListener('change', function () {
        var file = kopLogoInput.files && kopLogoInput.files[0];
        if (!file) return;
        if (['image/png', 'image/jpeg'].indexOf(file.type) === -1) {
          UI.showToast('Logo Pemkab harus berformat PNG atau JPG.', 'danger');
          kopLogoInput.value = '';
          return;
        }
        if (file.size > 2 * 1024 * 1024) {
          UI.showToast('Ukuran file logo maksimal 2 MB.', 'danger');
          kopLogoInput.value = '';
          return;
        }
        var reader = new FileReader();
        reader.onload = async function () {
          var dataUrl = String(reader.result || '');
          try {
            UI.showToast('Mengunggah Logo Pemkab ke Drive privat...', 'ok');
            var upRes = await window.SIM004_API.post('settings.uploadKopLogo', {
              base64: dataUrl,
              mimeType: file.type,
              fileName: file.name
            });
            var img = container.querySelector('#kop-preview-logo-img');
            var ph = container.querySelector('#kop-preview-logo-ph');
            var st = container.querySelector('#kop-logo-status');
            if (img) { img.src = upRes.preview_data_url || dataUrl; img.hidden = false; }
            if (ph) ph.hidden = true;
            if (st) st.textContent = 'Tersimpan privat (' + String(upRes.file_id || '').slice(0, 10) + '...)';
            if (kopLogoClearBtn) kopLogoClearBtn.hidden = false;
            UI.showToast('Logo Pemkab berhasil diunggah ke Drive privat.', 'ok');
          } catch (err) {
            UI.showToast(err.message || 'Gagal mengunggah Logo Pemkab.', 'danger');
          }
        };
        reader.readAsDataURL(file);
      });
    }
    if (kopLogoClearBtn) {
      kopLogoClearBtn.addEventListener('click', async function () {
        if (!window.confirm('Hapus Logo Pemkab dari kop surat?')) return;
        try {
          await window.SIM004_API.post('settings.clearKopAsset', { configKey: 'kop_logo_pemkab_file_id' });
          var img = container.querySelector('#kop-preview-logo-img');
          var ph = container.querySelector('#kop-preview-logo-ph');
          var st = container.querySelector('#kop-logo-status');
          if (img) { img.src = ''; img.hidden = true; }
          if (ph) ph.hidden = false;
          if (st) st.textContent = 'Belum ada logo Pemkab diunggah.';
          kopLogoClearBtn.hidden = true;
          if (kopLogoInput) kopLogoInput.value = '';
          UI.showToast('Tautan Logo Pemkab dihapus.', 'ok');
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus logo.', 'danger');
        }
      });
    }

    // Unggah Gambar Kop Jadi (opsional)
    var kopJadiInput = container.querySelector('#kop-jadi-input');
    var kopJadiClearBtn = container.querySelector('#kop-jadi-clear-btn');
    if (kopJadiInput) {
      kopJadiInput.addEventListener('change', function () {
        var file = kopJadiInput.files && kopJadiInput.files[0];
        if (!file) return;
        if (['image/png', 'image/jpeg'].indexOf(file.type) === -1) {
          UI.showToast('Gambar kop jadi harus berformat PNG atau JPG.', 'danger');
          kopJadiInput.value = '';
          return;
        }
        if (file.size > 2 * 1024 * 1024) {
          UI.showToast('Ukuran gambar kop jadi maksimal 2 MB.', 'danger');
          kopJadiInput.value = '';
          return;
        }
        var reader = new FileReader();
        reader.onload = async function () {
          var dataUrl = String(reader.result || '');
          try {
            UI.showToast('Mengunggah Gambar Kop Jadi ke Drive privat...', 'ok');
            var upRes = await window.SIM004_API.post('settings.uploadKopGambarJadi', {
              base64: dataUrl,
              mimeType: file.type,
              fileName: file.name
            });
            var fullWrap = container.querySelector('#kop-preview-full-wrap');
            var tblWrap = container.querySelector('#kop-preview-table-wrap');
            var fullImg = container.querySelector('#kop-preview-full-img');
            var st = container.querySelector('#kop-jadi-status');
            if (fullImg) fullImg.src = upRes.preview_data_url || dataUrl;
            if (fullWrap) fullWrap.hidden = false;
            if (tblWrap) tblWrap.hidden = true;
            if (st) st.textContent = 'Aktif — menggantikan kop tabel (' + String(upRes.file_id || '').slice(0, 10) + '...)';
            if (kopJadiClearBtn) kopJadiClearBtn.hidden = false;
            UI.showToast('Gambar Kop Jadi berhasil diunggah.', 'ok');
          } catch (err) {
            UI.showToast(err.message || 'Gagal mengunggah gambar kop jadi.', 'danger');
          }
        };
        reader.readAsDataURL(file);
      });
    }
    if (kopJadiClearBtn) {
      kopJadiClearBtn.addEventListener('click', async function () {
        if (!window.confirm('Hapus Gambar Kop Jadi dan kembali ke kop teks + logo Pemkab?')) return;
        try {
          await window.SIM004_API.post('settings.clearKopAsset', { configKey: 'kop_gambar_jadi_file_id' });
          var fullWrap = container.querySelector('#kop-preview-full-wrap');
          var tblWrap = container.querySelector('#kop-preview-table-wrap');
          var fullImg = container.querySelector('#kop-preview-full-img');
          var st = container.querySelector('#kop-jadi-status');
          if (fullImg) fullImg.src = '';
          if (fullWrap) fullWrap.hidden = true;
          if (tblWrap) tblWrap.hidden = false;
          if (st) st.textContent = 'Opsional: kosongkan untuk memakai kop teks + logo Pemkab.';
          kopJadiClearBtn.hidden = true;
          if (kopJadiInput) kopJadiInput.value = '';
          UI.showToast('Kembali menggunakan kop tabel + logo Pemkab.', 'ok');
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus gambar kop.', 'danger');
        }
      });
    }

    // Unggah PNG TTD + Stempel
    if (fileInput) {
      fileInput.addEventListener('change', function () {
        var file = fileInput.files && fileInput.files[0];
        if (!file) return;

        if (file.type !== 'image/png') {
          UI.showToast('File harus berformat PNG transparan (image/png).', 'danger');
          fileInput.value = '';
          return;
        }
        if (file.size > 512 * 1024) {
          UI.showToast('Ukuran gambar PNG maksimal 500 KB.', 'danger');
          fileInput.value = '';
          return;
        }

        var reader = new FileReader();
        reader.onload = async function () {
          var dataUrl = String(reader.result || '');
          try {
            UI.showToast('Mengunggah PNG TTD+Stempel ke Google Drive...', 'ok');
            var upRes = await window.SIM004_API.post('settings.uploadTTD', {
              base64: dataUrl,
              mimeType: file.type,
              fileName: file.name
            });

            var img = container.querySelector('#ttd-preview-img');
            var placeholder = container.querySelector('#ttd-preview-placeholder');
            if (img) {
              img.src = dataUrl;
              img.hidden = false;
            }
            if (placeholder) placeholder.hidden = true;
            UI.showToast('Gambar TTD+Stempel tersimpan di Drive (' + upRes.ttd_file_id + ').', 'ok');
          } catch (err) {
            UI.showToast(err.message || 'Gagal mengunggah PNG TTD+Stempel.', 'danger');
          }
        };
        reader.readAsDataURL(file);
      });
    }

    // Simpan Pengaturan
    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        var saveBtn = container.querySelector('#settings-save-btn');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Menyimpan...';

        var fd = new FormData(form);
        var payload = {};
        fd.forEach(function (val, key) {
          payload[key] = String(val);
        });

        try {
          var saved = await window.SIM004_API.post('settings.save', payload);
          if (saved && saved.publicConfig) {
            window.SIM004_AUTH.setPublicConfig(saved.publicConfig);
            var schoolEl = document.getElementById('sidebar-school-name');
            if (schoolEl && saved.publicConfig.nama_sekolah) {
              schoolEl.textContent = saved.publicConfig.nama_sekolah;
            }
          }
          var keyInput = container.querySelector('#cfg-gemini-key');
          if (keyInput && keyInput.value.trim()) {
            keyInput.value = '';
            if (geminiPill) {
              geminiPill.className = 'status-pill status-ok';
              geminiPill.textContent = 'Tersimpan';
            }
            if (testGeminiBtn) testGeminiBtn.disabled = false;
            if (delGeminiBtn) delGeminiBtn.disabled = false;
          }
          UI.showToast('Pengaturan sekolah berhasil disimpan.', 'ok');
        } catch (err) {
          UI.showToast(err.message || 'Gagal menyimpan pengaturan.', 'danger');
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Simpan Pengaturan Sekolah';
        }
      });
    }

    // Uji Cetak 1 Halaman A4
    if (testBtn) {
      testBtn.addEventListener('click', async function () {
        testBtn.disabled = true;
        testBtn.textContent = 'Membuat PDF A4...';
        var resultBox = container.querySelector('#ttd-test-result');
        if (resultBox) resultBox.hidden = true;

        try {
          var currentLebar = Number(container.querySelector('#ttd-lebar-px').value || 160);
          var currentOffsetX = Number(container.querySelector('#ttd-offset-x').value || 0);
          var currentOffsetY = Number(container.querySelector('#ttd-offset-y').value || 0);

          await window.SIM004_API.post('settings.save', {
            ttd_lebar_px: currentLebar,
            ttd_offset_x: currentOffsetX,
            ttd_offset_y: currentOffsetY
          });

          var resPrint = await window.SIM004_API.post('settings.testPrintTTD', {
            ttd_lebar_px: currentLebar,
            ttd_offset_x: currentOffsetX,
            ttd_offset_y: currentOffsetY
          });

          if (resultBox) {
            resultBox.innerHTML =
              'PDF uji A4 berhasil dibuat: <a href="' +
              UI.escapeHtml(resPrint.url_pdf) +
              '" target="_blank" rel="noopener noreferrer"><strong>Buka ' +
              UI.escapeHtml(resPrint.file_name) +
              '</strong></a>';
            resultBox.hidden = false;
          }
          UI.showToast('Lembar uji cetak A4 siap dibuka di Google Drive.', 'ok');
        } catch (err) {
          UI.showToast(err.message || 'Gagal membuat lembar uji cetak A4.', 'danger');
        } finally {
          testBtn.disabled = false;
          testBtn.textContent = 'Uji Cetak 1 Halaman';
        }
      });
    }
  }

  return {
    mount: mount
  };
})();
