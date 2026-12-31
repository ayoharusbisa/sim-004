/**
 * Modul Master Template & Gaya Bahasa (CRUD Template Tanpa Coding + Buat Google Doc Otomatis) - Paket B1.
 */
window.SIM004_MASTER_TEMPLATE = (function () {
  var UI = window.SIM004_UI;
  var state = { items: [], search: '' };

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
      var res = await window.SIM004_API.post('persuratan.tpl.list', {});
      state.items = (res && res.items) || [];
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Master Template Surat',
        err.message || 'Tidak dapat membaca Master_Template_Surat.',
        function () { mount(container); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function render(container) {
    var q = state.search.toLowerCase();
    var filtered = state.items.filter(function (t) {
      if (!q) return true;
      return (t.kode_template + ' ' + t.nama_template + ' ' + t.kategori + ' ' + t.sumber_data).toLowerCase().indexOf(q) !== -1;
    });

    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>Master Template & Gaya Bahasa</h1><p class="page-desc">Kelola 12 template bawaan (termasuk Surat Dinas & 3 SK Berlampiran) atau tambah jenis surat baru tanpa coding. Ubah menjadi Google Doc asli dalam 1 klik.</p></div>';
    html += '<div class="row-actions">';
    html += '<button id="tpl-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button>';
    html += '<button id="tpl-add-btn" type="button" class="btn btn-primary">Tambah Template Baru</button>';
    html += '</div></div>';

    html += '<section class="card stack-md">';
    html += '<div class="filter-bar"><div class="field"><label for="tpl-search">Cari Template</label><input id="tpl-search" type="search" value="' + UI.escapeHtml(state.search) + '" placeholder="Kode, nama template, kategori, sumber data..."></div></div>';

    if (filtered.length === 0) {
      html += '<div class="empty-state"><h3>Belum ada template surat</h3><p>Klik Tambah Template Baru untuk membuat format surat dinas.</p></div>';
    } else {
      html += '<div class="table-wrap"><table class="data-table">';
      html += '<thead><tr><th>Kode</th><th>Nama Template & Gaya Bahasa</th><th>Kategori / Klasifikasi</th><th>Sumber / Mode TTD</th><th>Google Doc</th><th>Aksi</th></tr></thead><tbody>';
      filtered.forEach(function (t) {
        html += '<tr>';
        html += '<td class="mono"><strong>' + UI.escapeHtml(t.kode_template) + '</strong></td>';
        html += '<td><strong>' + UI.escapeHtml(t.nama_template) + '</strong><div class="field-hint">' + UI.escapeHtml(t.gaya_bahasa || '') + '</div></td>';
        html += '<td>' + UI.escapeHtml(t.kategori) + '<div class="field-hint mono">Kode: ' + UI.escapeHtml(t.kode_klasifikasi_default) + '</div></td>';
        html += '<td><span class="status-pill status-info">' + UI.escapeHtml(t.sumber_data) + '</span><div class="field-hint">' + UI.escapeHtml((t.gaya_kepala || 'TENGAH') + ' • ' + t.mode_ttd_default) + '</div></td>';
        html += '<td>';
        if (t.gdoc_template_id) {
          html += '<a href="https://docs.google.com/document/d/' + UI.escapeHtml(t.gdoc_template_id) + '/edit" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">Buka Google Doc</a>';
        } else {
          html += '<button type="button" class="btn btn-secondary btn-sm" data-tpl-gdoc="' + UI.escapeHtml(t.id) + '">Buat Google Doc Otomatis</button>';
        }
        html += '</td>';
        html += '<td><div class="table-actions">';
        html += '<button type="button" class="btn btn-secondary btn-sm" data-tpl-edit="' + UI.escapeHtml(t.id) + '">Edit</button>';
        html += '<button type="button" class="btn btn-danger btn-sm" data-tpl-del="' + UI.escapeHtml(t.id) + '">Hapus</button>';
        html += '</div></td></tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</section>';

    // Modal CRUD Template
    html += '<div id="tpl-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="tpl-modal-title" hidden>';
    html += '<div class="modal-dialog modal-dialog-lg">';
    html += '<div class="modal-header"><h2 id="tpl-modal-title">Tambah Template Surat</h2>';
    html += '<button id="tpl-modal-close" type="button" class="btn btn-ghost icon-btn" aria-label="Tutup modal"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>';
    html += '<form id="tpl-form" class="modal-body stack-md" novalidate>';
    html += '<input name="id" type="hidden">';
    html += '<div class="form-grid-2">';
    html += '<div class="field"><label for="t-kode">Kode Template</label><input id="t-kode" name="kode_template" type="text" placeholder="TPL-BARU" required></div>';
    html += '<div class="field"><label for="t-nama">Nama Template</label><input id="t-nama" name="nama_template" type="text" placeholder="Surat Keterangan ..." required></div>';
    html += '<div class="field"><label for="t-kat">Kategori</label><select id="t-kat" name="kategori"><option value="Kepegawaian">Kepegawaian</option><option value="Kesiswaan">Kesiswaan</option><option value="Operasional">Operasional</option><option value="Keuangan">Keuangan</option><option value="Umum">Umum</option></select></div>';
    html += '<div class="field"><label for="t-klas">Kode Klasifikasi Default</label><input id="t-klas" name="kode_klasifikasi_default" type="text" placeholder="800 / 421.3 / 900"></div>';
    html += '<div class="field"><label for="t-ttd">Mode TTD Default</label><select id="t-ttd" name="mode_ttd_default"><option value="TTD_DIGITAL">TTD_DIGITAL</option><option value="TTD_BASAH">TTD_BASAH</option></select></div>';
    html += '<div class="field"><label for="t-src">Sumber Data</label><select id="t-src" name="sumber_data"><option value="GTK">GTK (1 Guru)</option><option value="SISWA">SISWA (1 Siswa)</option><option value="MULTI_GTK">MULTI_GTK (Banyak Guru)</option><option value="MULTI_PIKET">MULTI_PIKET (Tabel Petugas)</option><option value="DINAS">DINAS (Surat Dinas Umum)</option><option value="MULTI_GTK_SK">MULTI_GTK_SK (SK Pembagian Tugas)</option><option value="MULTI_SPMB_SK">MULTI_SPMB_SK (SK Penetapan SPMB)</option><option value="MULTI_CUSTOM_SK">MULTI_CUSTOM_SK (SK Lampiran Dinamis)</option><option value="BANK">BANK (Surat Bank)</option><option value="MANUAL">MANUAL</option></select></div>';
    html += '<div class="field"><label for="t-gaya-kep">Gaya Kepala Surat</label><select id="t-gaya-kep" name="gaya_kepala"><option value="TENGAH">TENGAH (Judul + Nomor Rata Tengah)</option><option value="KIRI_ATAS">KIRI_ATAS (Nomor/Sifat/Lampiran/Hal + Yth.)</option></select></div>';
    html += '<div class="field"><label for="t-gdoc">Google Doc Template ID (Opsional)</label><input id="t-gdoc" name="gdoc_template_id" type="text" class="mono" placeholder="Kosongkan untuk pakai isi body di bawah"></div>';
    html += '<div class="field"><label for="t-aktif">Status Template</label><select id="t-aktif" name="aktif"><option value="true">Aktif</option><option value="false">Nonaktif</option></select></div>';
    html += '</div>';
    html += '<div class="field"><label for="t-gaya">Catatan Gaya Bahasa</label><input id="t-gaya" name="gaya_bahasa" type="text" placeholder="Formal dinas, singkat dan jelas"></div>';
    html += '<div class="field"><label for="t-body">Isi Body Template (mendukung placeholder {{NAMA_SISWA}}, {{NAMA_GTK}}, {{NOMOR_SURAT}}, {{TABEL_DINAMIS}}, dll.)</label><textarea id="t-body" name="isi_body_template" style="min-height:170px;"></textarea></div>';
    html += '<div id="tpl-error" class="inline-alert inline-alert-danger" role="alert" hidden></div>';
    html += '<div class="modal-footer"><button id="tpl-cancel" type="button" class="btn btn-secondary">Batal</button><button id="tpl-submit" type="submit" class="btn btn-primary">Simpan Template</button></div>';
    html += '</form></div></div>';

    html += '</div>';
    container.innerHTML = html;
    bindEvents(container);
  }

  function bindEvents(container) {
    var modal = container.querySelector('#tpl-modal');
    var form = container.querySelector('#tpl-form');
    var errBox = container.querySelector('#tpl-error');
    var titleEl = container.querySelector('#tpl-modal-title');
    var submitBtn = container.querySelector('#tpl-submit');

    function closeModal() { modal.hidden = true; form.reset(); errBox.hidden = true; }
    function openModal(item) {
      form.reset();
      errBox.hidden = true;
      titleEl.textContent = item ? 'Edit Template Surat' : 'Tambah Template Surat Baru';
      ['id', 'kode_template', 'nama_template', 'kategori', 'kode_klasifikasi_default', 'mode_ttd_default', 'sumber_data', 'gaya_kepala', 'gdoc_template_id', 'gaya_bahasa', 'isi_body_template'].forEach(function (k) {
        if (form.elements[k]) form.elements[k].value = item ? (item[k] || '') : '';
      });
      if (!item) {
        form.elements.kategori.value = 'Umum';
        form.elements.kode_klasifikasi_default.value = '800';
        form.elements.mode_ttd_default.value = 'TTD_DIGITAL';
        form.elements.sumber_data.value = 'MANUAL';
        form.elements.gaya_kepala.value = 'TENGAH';
        form.elements.aktif.value = 'true';
      } else {
        if (form.elements.gaya_kepala && !form.elements.gaya_kepala.value) {
          form.elements.gaya_kepala.value = 'TENGAH';
        }
        form.elements.aktif.value = item.aktif === false ? 'false' : 'true';
      }
      modal.hidden = false;
      form.elements.kode_template.focus();
    }

    var searchEl = container.querySelector('#tpl-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.search = searchEl.value;
        var pos = searchEl.selectionStart;
        render(container);
        var next = container.querySelector('#tpl-search');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }

    container.querySelector('#tpl-refresh-btn').addEventListener('click', function () { mount(container); });
    container.querySelector('#tpl-add-btn').addEventListener('click', function () { openModal(null); });
    container.querySelector('#tpl-modal-close').addEventListener('click', closeModal);
    container.querySelector('#tpl-cancel').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    container.querySelectorAll('[data-tpl-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var found = state.items.find(function (x) { return x.id === btn.getAttribute('data-tpl-edit'); });
        if (found) openModal(found);
      });
    });

    container.querySelectorAll('[data-tpl-gdoc]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var id = btn.getAttribute('data-tpl-gdoc');
        btn.disabled = true;
        btn.textContent = 'Membuat Doc...';
        try {
          var res = await window.SIM004_API.post('persuratan.tpl.createGoogleDoc', { id: id });
          UI.showToast('Google Doc template dibuat di folder SIM004_Template_Surat.', 'ok');
          if (res && res.url_doc) window.open(res.url_doc, '_blank', 'noopener,noreferrer');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal membuat Google Doc template.', 'danger');
          btn.disabled = false;
          btn.textContent = 'Buat Google Doc Otomatis';
        }
      });
    });

    container.querySelectorAll('[data-tpl-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        if (!window.confirm('Hapus template surat ini?')) return;
        btn.disabled = true;
        try {
          await window.SIM004_API.post('persuratan.tpl.delete', { id: btn.getAttribute('data-tpl-del') });
          UI.showToast('Template surat dihapus.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus template.', 'danger');
          btn.disabled = false;
        }
      });
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      var payload = {};
      fd.forEach(function (v, k) { payload[k] = k === 'isi_body_template' ? String(v) : String(v).trim(); });
      payload.aktif = payload.aktif === 'true';

      if (!payload.kode_template || !payload.nama_template) {
        errBox.textContent = 'Kode template dan nama template wajib diisi.';
        errBox.hidden = false;
        return;
      }
      errBox.hidden = true;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Menyimpan...';
      try {
        await window.SIM004_API.post('persuratan.tpl.save', payload);
        closeModal();
        UI.showToast('Template surat berhasil disimpan.', 'ok');
        mount(container);
      } catch (err) {
        errBox.textContent = err.message || 'Gagal menyimpan template.';
        errBox.hidden = false;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Simpan Template';
      }
    });
  }

  return { mount: mount };
})();
