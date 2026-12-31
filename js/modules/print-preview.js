/**
 * Modul Terpusat Mesin Tab Pratinjau A4 + Mode Edit (Paket D)
 * Cangkok presisi Kop Surat Resmi, toolbar biru, Mode Edit contenteditable,
 * dan aturan @media print dari D:\App\SPPD-Digital.
 *
 * Digunakan bersama oleh:
 * - sppd.js (SPT + SPD Depan + Blanko SPD Belakang 3 blok TTD pas 1 halaman)
 * - generator-surat.js (seluruh 12+ template Surat Keluar, SK + Lampiran, Bank, KGB, KP, SKMT, SKPD, Piket, Dinas)
 */
window.SIM004_PRINT_PREVIEW = (function () {
  var BULAN_INDO = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  var HARI_INDO = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var KATA_HARI = [
    '', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh',
    'delapan', 'sembilan', 'sepuluh', 'sebelas', 'dua belas', 'tiga belas', 'empat belas'
  ];

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizePangkat(pangkat, statusKepegawaian) {
    var st = String(statusKepegawaian || '').trim();
    var pg = String(pangkat || '').trim();
    if (/non[\s\-]?asn|honorer/i.test(st)) return '-';
    if (!pg || pg === '-' || /non[\s\-]?asn|honorer/i.test(pg)) return '-';
    return pg;
  }

  function formatTglIndo(isoStr) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoStr || '').trim());
    if (!m) return isoStr || '-';
    return Number(m[3]) + ' ' + (BULAN_INDO[Number(m[2]) - 1] || '') + ' ' + m[1];
  }

  function formatRangeHariTanggal(mulaiIso, selesaiIso) {
    var m1 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(mulaiIso || '').trim());
    if (!m1) return '';
    var d1 = new Date(Number(m1[1]), Number(m1[2]) - 1, Number(m1[3]));
    var h1 = HARI_INDO[d1.getDay()];
    var m2 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(selesaiIso || '').trim());
    if (!m2) {
      return h1 + ', ' + d1.getDate() + ' ' + BULAN_INDO[d1.getMonth()] + ' ' + d1.getFullYear();
    }
    var d2 = new Date(Number(m2[1]), Number(m2[2]) - 1, Number(m2[3]));
    if (d2.getTime() <= d1.getTime()) {
      return h1 + ', ' + d1.getDate() + ' ' + BULAN_INDO[d1.getMonth()] + ' ' + d1.getFullYear();
    }
    var h2 = HARI_INDO[d2.getDay()];
    if (d1.getMonth() === d2.getMonth() && d1.getFullYear() === d2.getFullYear()) {
      return h1 + ' s.d. ' + h2 + ', ' + d1.getDate() + ' s.d. ' + d2.getDate() + ' ' + BULAN_INDO[d1.getMonth()] + ' ' + d1.getFullYear();
    }
    return h1 + ' s.d. ' + h2 + ', ' +
      d1.getDate() + ' ' + BULAN_INDO[d1.getMonth()] + ' ' + d1.getFullYear() + ' s.d. ' +
      d2.getDate() + ' ' + BULAN_INDO[d2.getMonth()] + ' ' + d2.getFullYear();
  }

  function formatLamaHari(n) {
    var num = Math.max(1, Number(n || 1));
    return KATA_HARI[num] ? (num + ' (' + KATA_HARI[num] + ') hari') : (num + ' hari');
  }

  function defaultKop(kop) {
    var k = kop || {};
    var b1 = k.kop_baris_1 || 'PEMERINTAH KABUPATEN HUMBANG HASUNDUTAN';
    var b2 = k.kop_baris_2 || 'DINAS PENDIDIKAN';
    var b3 = k.kop_baris_3 || '';
    if (!b3) {
      if (k.kop_baris_2 && /smp|upt|sekolah/i.test(k.kop_baris_2)) {
        b3 = k.kop_baris_2;
        b2 = 'DINAS PENDIDIKAN';
      } else {
        b3 = 'UPT SMP NEGERI 004 SILAGALAGA';
      }
    }
    return {
      nama_sekolah: k.nama_sekolah || 'UPT SMP Negeri 004 Silagalaga',
      kop_baris_1: b1,
      kop_baris_2: b2,
      kop_baris_3: b3,
      kop_alamat: k.kop_alamat || 'Silagalaga, Kec. Doloksanggul, Kab. Humbang Hasundutan, Sumatera Utara 22457',
      kop_email: k.kop_email || k.kop_pos_el || 'Email: smpnegerisilagalaga@gmail.com',
      kop_logo_preview: k.kop_logo_preview || '',
      kop_gambar_jadi_preview: k.kop_gambar_jadi_preview || '',
      nama_kepsek: k.nama_kepsek || 'Kepala Sekolah',
      nip_kepsek: k.nip_kepsek || '-',
      ttd_preview: k.ttd_preview || '',
      ttd_lebar_px: Math.max(60, Math.min(450, Number(k.ttd_lebar_px || 160))),
      ttd_offset_x: Math.max(-60, Math.min(40, Number(k.ttd_offset_x || 0))),
      ttd_offset_y: Math.max(-30, Math.min(50, Number(k.ttd_offset_y || 0)))
    };
  }

  /**
   * Kop Surat Resmi 5 baris persis SI-SPPD Digital:
   * - Logo Pemkab di kiri (base64 dari backend agar selalu tampil saat window.print())
   * - Times New Roman 5 baris termasuk "DINAS PENDIDIKAN"
   * - Garis ganda rapat: tebal atas 3px, tipis bawah 1px, celah rapat 2px
   */
  function buildKopHtml(rawKop) {
    var kop = defaultKop(rawKop);
    if (kop.kop_gambar_jadi_preview) {
      return (
        '<div class="kop-full-wrap">' +
        '<img src="' + esc(kop.kop_gambar_jadi_preview) + '" alt="Kop Surat Resmi" class="kop-full-img">' +
        '</div>'
      );
    }
    var logoHtml = kop.kop_logo_preview
      ? '<img class="kop-logo" src="' + esc(kop.kop_logo_preview) + '" alt="Logo Pemkab">'
      : '';
    return (
      '<div class="kop-container">' +
      logoHtml +
      '<div class="kop-teks">' +
      '<p class="kop-pemda">' + esc(kop.kop_baris_1) + '</p>' +
      '<p class="kop-dinas">' + esc(kop.kop_baris_2) + '</p>' +
      '<p class="kop-sekolah">' + esc(kop.kop_baris_3) + '</p>' +
      '<p class="kop-alamat">' + esc(kop.kop_alamat) + '</p>' +
      '<p class="kop-alamat">' + esc(kop.kop_email) + '</p>' +
      '</div></div>' +
      '<div class="kop-garis"></div>'
    );
  }

  /**
   * Blok TTD Kepala Sekolah (tunggal).
   * - Mengikuti kalibrasi PNG TTD+Stempel bila modeTtd === 'TTD_DIGITAL' dan ttd_preview tersedia
   * - Ruang kosong rapi bila modeTtd === 'TTD_BASAH' (termasuk surat Bank Sumut)
   * - Nama Kepsek Bold TANPA garis bawah, NIP reguler
   */
  function buildTtdHtml(rawKop, modeTtd, opts) {
    var kop = defaultKop(rawKop);
    var o = opts || {};
    var isDigital = modeTtd === 'TTD_DIGITAL' && !o.forceWet && Boolean(kop.ttd_preview);
    var imgOverlay = '';
    if (isDigital) {
      var wPt = Math.round(kop.ttd_lebar_px * 0.75);
      imgOverlay = '<img class="ttd-overlay" src="' + esc(kop.ttd_preview) + '" alt="TTD Digital" style="width:' + wPt + 'pt;left:' + kop.ttd_offset_x + 'mm;top:' + kop.ttd_offset_y + 'mm;">';
    }

    var dateHeaderHtml = '';
    if (o.hideDate) {
      dateHeaderHtml = '';
    } else if (o.labelTempat) {
      dateHeaderHtml =
        '<table class="kv-mini">' +
        '<tr><td class="kv-m-lbl">' + esc(o.labelTempat) + '</td><td class="kv-m-col">:</td><td>Silagalaga</td></tr>' +
        '<tr><td class="kv-m-lbl">Pada tanggal</td><td class="kv-m-col">:</td><td>' + esc(o.tglIndo || '-') + '</td></tr>' +
        '</table>';
    } else {
      dateHeaderHtml = '<p class="ttd-tgl">Silagalaga, ' + esc(o.tglIndo || '-') + '</p>';
    }

    return (
      '<div class="ttd-wrapper"><div class="ttd-box">' +
      dateHeaderHtml +
      '<p class="ttd-jab">' + esc(o.jabatanTtd || 'Kepala Sekolah,') + '</p>' +
      '<div class="ttd-space">' + imgOverlay + '</div>' +
      '<p class="ttd-nama">' + esc(kop.nama_kepsek) + '</p>' +
      '<p class="ttd-nip">NIP. ' + esc(kop.nip_kepsek) + '</p>' +
      '</div></div>'
    );
  }

  function buildStyles(marginCss) {
    var margin = marginCss || '1.4cm 1.8cm 1.4cm 2cm';
    return (
      '@page { size: A4 portrait; margin: ' + margin + '; }' +
      '* { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }' +
      'html, body { margin: 0; padding: 0; background: #e2e8f0; color: #000; font-family: "Times New Roman", Times, Georgia, serif; font-size: 11pt; line-height: 1.32; }' +
      /* TOOLBAR BIRU PRATINJAU A4 (.no-print) */
      '.preview-toolbar { position: sticky; top: 0; z-index: 9999; background: #1e3a8a; color: #fff; padding: 10px 18px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; font-family: Inter, system-ui, -apple-system, sans-serif; font-size: 13px; box-shadow: 0 3px 12px rgba(15, 23, 42, 0.28); }' +
      '.toolbar-left { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }' +
      '.toolbar-title { font-weight: 700; font-size: 14px; letter-spacing: -0.01em; }' +
      '.toolbar-sub { font-size: 12px; color: #bfdbfe; }' +
      '.toolbar-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }' +
      '.tb-btn { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; border: none; border-radius: 6px; font-family: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer; transition: filter 120ms ease, transform 80ms ease; }' +
      '.tb-btn:hover { filter: brightness(0.95); }' +
      '.tb-btn:active { transform: translateY(1px); }' +
      '.tb-edit { background: #facc15; color: #1e293b; }' +
      '.tb-edit.is-off { background: #cbd5e1; color: #334155; }' +
      '.tb-print { background: #22c55e; color: #fff; }' +
      '.tb-back { background: rgba(255,255,255,0.16); color: #fff; border: 1px solid rgba(255,255,255,0.28); }' +
      '.edit-hint-bar { background: #fef9c3; color: #713f12; text-align: center; padding: 6px 14px; font-family: Inter, system-ui, sans-serif; font-size: 12px; border-bottom: 1px solid #fde047; }' +
      '.edit-hint-bar.is-hidden { display: none; }' +
      /* LEMBAR KERTAS A4 */
      '.pages-wrap { padding: 14px 10px 40px; }' +
      '.page { width: 210mm; min-height: 297mm; padding: ' + margin + '; margin: 0 auto 14px; background: #fff; box-shadow: 0 4px 18px rgba(15, 23, 42, 0.16); position: relative; font-family: "Times New Roman", Times, Georgia, serif; font-size: 11pt; font-weight: normal; line-height: 1.32; color: #000; }' +
      '.page[contenteditable="true"] { outline: 2px dashed rgba(37, 99, 235, 0.25); outline-offset: -4px; }' +
      '.page[contenteditable="true"]:focus { outline: 2px solid rgba(37, 99, 235, 0.55); outline-offset: -4px; }' +
      /* KOP SURAT RESMI PERSIS SI-SPPD DIGITAL */
      '.kop-full-wrap { margin-bottom: 8px; text-align: center; }' +
      '.kop-full-img { width: 100%; max-height: 115px; object-fit: contain; display: block; }' +
      '.kop-container { display: flex; align-items: center; position: relative; min-height: 78px; margin-bottom: 2px; }' +
      '.kop-logo { width: 72px; height: auto; max-height: 82px; object-fit: contain; position: absolute; left: 0; top: 50%; transform: translateY(-50%); }' +
      '.kop-teks { width: 100%; text-align: center; padding-left: 82px; padding-right: 12px; }' +
      '.kop-pemda { font-size: 12pt; font-weight: bold; letter-spacing: 0.4px; margin: 0; line-height: 1.18; text-transform: uppercase; }' +
      '.kop-dinas { font-size: 13pt; font-weight: bold; letter-spacing: 0.4px; margin: 0; line-height: 1.18; text-transform: uppercase; }' +
      '.kop-sekolah { font-size: 14pt; font-weight: 800; margin: 1px 0; line-height: 1.18; text-transform: uppercase; }' +
      '.kop-alamat { font-size: 9pt; font-weight: normal; margin: 0; line-height: 1.24; }' +
      '.kop-garis { box-sizing: border-box; border: 0; border-top: 3px solid #000; border-bottom: 1px solid #000; height: 6px; margin-top: 4px; margin-bottom: 12px; }' +
      /* JUDUL & TYPOGRAPHY ANTI-BOLD */
      '.judul-surat { text-align: center; margin-bottom: 12px; }' +
      '.judul-teks { font-size: 12pt; font-weight: bold; text-decoration: underline; letter-spacing: 0.4px; margin: 0; text-transform: uppercase; }' +
      '.judul-teks-plain { font-size: 12pt; font-weight: bold; letter-spacing: 0.3px; margin: 0; text-transform: uppercase; }' +
      '.judul-nomor { font-size: 11pt; font-weight: bold; margin: 2px 0 0; }' +
      '.memerintahkan { text-align: center; font-weight: bold; margin: 10px 0 7px; font-size: 11pt; letter-spacing: 0.8px; }' +
      '.p-body { margin: 0 0 8px; text-align: justify; font-weight: normal; font-size: 11pt; line-height: 1.38; }' +
      '.p-pre { white-space: pre-line; }' +
      /* TABEL */
      'table { width: 100%; border-collapse: collapse; font-size: 10.5pt; font-weight: normal; }' +
      'td, th { font-weight: normal; vertical-align: top; }' +
      '.kv-main td { padding: 1.5px 2px; font-size: 10.5pt; }' +
      '.kv-lbl { width: 128px; white-space: nowrap; }' +
      '.kv-lbl-sm { width: 74px; white-space: nowrap; }' +
      '.kv-col { width: 12px; text-align: center; }' +
      '.kv-sub td { padding: 1px 2px; font-size: 10.5pt; }' +
      '.nowrap { white-space: nowrap; }' +
      '.table-data { margin: 8px 0 10px; }' +
      '.table-data th, .table-data td { border: 1px solid #000; padding: 3.5px 5px; font-size: 9.2pt; line-height: 1.26; }' +
      '.table-data th { font-weight: bold; background: #f1f5f9; text-align: center; }' +
      '.table-data td.tc { text-align: center; }' +
      '.meta-split { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 12px; }' +
      '.meta-left { width: 62%; }' +
      '.meta-right-date { width: 36%; text-align: right; font-size: 11pt; white-space: nowrap; }' +
      '.meta-spd-right { display: flex; justify-content: flex-end; margin-bottom: 4px; }' +
      '.meta-spd-right table { width: 265px; font-size: 9.5pt; }' +
      '.meta-spd-right td { padding: 1px 2px; }' +
      '.table-spd { border: 1px solid #000; margin-top: 4px; }' +
      '.table-spd td { border: 1px solid #000; padding: 4px 6px; font-size: 9.5pt; line-height: 1.28; }' +
      '.c-no { width: 26px; text-align: center; font-weight: bold !important; }' +
      '.table-back td { padding: 5px 7px; font-size: 8.6pt; line-height: 1.26; }' +
      '.back-sig { text-align: center; margin-top: 5px; }' +
      '.back-sig-gap { height: 38px; }' +
      '.back-sig-gap-sm { height: 30px; }' +
      /* BLOK TTD */
      '.ttd-wrapper { margin-top: 16px; display: flex; justify-content: flex-end; page-break-inside: avoid; break-inside: avoid; }' +
      '.ttd-box { width: 245px; text-align: left; font-size: 10.5pt; font-weight: normal; }' +
      '.kv-mini td { font-size: 10.5pt; padding: 0.5px 1px; }' +
      '.kv-m-lbl { width: 84px; white-space: nowrap; }' +
      '.kv-m-col { width: 10px; text-align: center; }' +
      '.ttd-tgl { margin: 0 0 2px; }' +
      '.ttd-jab { margin: 2px 0 0; }' +
      '.ttd-space { height: 58px; position: relative; }' +
      '.ttd-overlay { position: absolute; z-index: 2; pointer-events: none; height: auto; max-width: none; }' +
      '.ttd-nama { margin: 0; font-weight: bold; text-decoration: none; }' +
      '.ttd-nip { margin: 0; font-size: 10pt; font-weight: normal; text-decoration: none; }' +
      /* PRINT RULES */
      '@media print {' +
      '  html, body { background: transparent !important; }' +
      '  .no-print, .preview-toolbar, .edit-hint-bar { display: none !important; }' +
      '  .pages-wrap { padding: 0 !important; }' +
      '  .page { margin: 0 !important; padding: 0 !important; width: 100% !important; min-height: auto !important; box-shadow: none !important; outline: none !important; }' +
      '  .page-break { page-break-after: always; break-after: page; }' +
      '}'
    );
  }

  function showLoadingWindow(title) {
    var win = window.open('', '_blank');
    if (!win) return null;
    try {
      win.document.open();
      win.document.write(
        '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>' + esc(title || 'Menyiapkan Pratinjau A4...') + '</title>' +
        '<style>body{font-family:Inter,system-ui,sans-serif;background:#e2e8f0;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;color:#1e3a8a;}' +
        '.box{background:#fff;padding:28px 36px;border-radius:12px;box-shadow:0 4px 18px rgba(0,0,0,.1);text-align:center;}' +
        '.spin{width:32px;height:32px;border:3px solid #cbd5e1;border-top-color:#1e3a8a;border-radius:50%;margin:0 auto 12px;animation:s .8s linear infinite;}' +
        '@keyframes s{to{transform:rotate(360deg)}}</style></head>' +
        '<body><div class="box"><div class="spin"></div><div style="font-weight:700;">Menyiapkan Tab Pratinjau A4...</div><div style="font-size:13px;color:#475569;margin-top:4px;">Meregistrasi nomor surat & memuat logo resmi.</div></div></body></html>'
      );
      win.document.close();
    } catch (e) {}
    return win;
  }

  /**
   * Membuka / menulis tab Pratinjau A4 dengan Toolbar Biru, Mode Edit, Cetak, dan Kembali.
   */
  function openPreview(options) {
    var opts = options || {};
    var totalPages = Number(opts.totalPages || 1);
    var docTitle = opts.title || ('Pratinjau A4 (' + totalPages + ' Halaman)');
    var subtitle = opts.subtitle || '';
    var editableDefault = opts.editableDefault !== false;
    var pagesHtml = opts.pagesHtml || '';

    var htmlDoc =
      '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
      '<title>' + esc(docTitle) + '</title>' +
      '<style>' + buildStyles(opts.pageMarginCss) + '</style>' +
      '</head><body>' +
      '<div class="preview-toolbar no-print">' +
      '  <div class="toolbar-left">' +
      '    <span class="toolbar-title">Pratinjau A4 (' + totalPages + ' Halaman)</span>' +
      (subtitle ? ('<span class="toolbar-sub">• ' + esc(subtitle) + '</span>') : '') +
      '  </div>' +
      '  <div class="toolbar-actions">' +
      '    <button type="button" id="btn-toggle-edit" class="tb-btn tb-edit' + (editableDefault ? '' : ' is-off') + '">' +
             (editableDefault ? 'Mode Edit: AKTIF' : 'Mode Edit: NONAKTIF') +
      '    </button>' +
      '    <button type="button" id="btn-print-now" class="tb-btn tb-print">Cetak / Pilih Printer</button>' +
      '    <button type="button" id="btn-close-tab" class="tb-btn tb-back">&larr; Kembali ke Aplikasi</button>' +
      '  </div>' +
      '</div>' +
      '<div id="edit-hint" class="edit-hint-bar no-print' + (editableDefault ? '' : ' is-hidden') + '">' +
      '  Mode Edit aktif: klik teks mana saja di atas lembar kertas A4 untuk menyunting langsung sebelum mencetak.' +
      '</div>' +
      '<div class="pages-wrap" id="pages-root">' + pagesHtml + '</div>' +
      '<script>' +
      '  (function(){' +
      '    var isEditing = ' + (editableDefault ? 'true' : 'false') + ';' +
      '    var pages = document.querySelectorAll(".page");' +
      '    var btnEdit = document.getElementById("btn-toggle-edit");' +
      '    var hint = document.getElementById("edit-hint");' +
      '    function applyEdit(){' +
      '      for(var i=0;i<pages.length;i++){ pages[i].setAttribute("contenteditable", isEditing ? "true" : "false"); }' +
      '      btnEdit.textContent = isEditing ? "Mode Edit: AKTIF" : "Mode Edit: NONAKTIF";' +
      '      btnEdit.classList.toggle("is-off", !isEditing);' +
      '      hint.classList.toggle("is-hidden", !isEditing);' +
      '    }' +
      '    applyEdit();' +
      '    btnEdit.addEventListener("click", function(){ isEditing = !isEditing; applyEdit(); });' +
      '    document.getElementById("btn-print-now").addEventListener("click", function(){ window.print(); });' +
      '    document.getElementById("btn-close-tab").addEventListener("click", function(){ window.close(); });' +
      '  })();' +
      '<\/script>' +
      '</body></html>';

    var win = opts.targetWin || window.open('', '_blank');
    if (!win) {
      if (window.SIM004_UI) {
        window.SIM004_UI.showToast('Izinkan popup browser untuk membuka tab Pratinjau A4.', 'warn');
      }
      return null;
    }
    win.document.open();
    win.document.write(htmlDoc);
    win.document.close();
    win.focus();
    return win;
  }

  /* ==========================================================================
   * RENDERER SPPD (SPT + SPD DEPAN + BLANKO SPD BELAKANG PAS 1 HALAMAN)
   * ======================================================================== */

  function openSppdPreview(rec, rawKop) {
    var kop = defaultKop(rawKop);
    var pelaksana = Array.isArray(rec.pelaksana) ? rec.pelaksana : [];
    if (pelaksana.length === 0 && rec.daftar_pelaksana_json) {
      try { pelaksana = JSON.parse(rec.daftar_pelaksana_json || '[]'); } catch (e) { pelaksana = []; }
    }
    if (pelaksana.length === 0) return null;

    var tglSurat = rec.tanggal_surat || new Date().toISOString().slice(0, 10);
    var tglSuratIndo = formatTglIndo(tglSurat);
    var tglBerangkatIndo = formatTglIndo(rec.tanggal_berangkat || tglSurat);
    var tglKembaliIndo = formatTglIndo(rec.tanggal_kembali || rec.tanggal_berangkat || tglSurat);
    var lamaStr = formatLamaHari(rec.lama_hari || 1);
    var tahun = String(rec.tahun || tglSurat.slice(0, 4));
    var modeTtd = rec.mode_ttd === 'TTD_BASAH' ? 'TTD_BASAH' : 'TTD_DIGITAL';
    var tempatBerangkat = rec.tempat_berangkat || 'Silagalaga';
    var kodeKlas = rec.kode_klasifikasi || (String(rec.nomor_spt || '').split('/')[0]) || '094';
    var romawi = (String(rec.nomor_spt || '').split('/')[3]) || 'I';
    var dasarText = rec.dasar_hukum
      ? rec.dasar_hukum
      : ('Program Kerja dan Anggaran Belanja Operasional Satuan Pendidikan (BOSP) ' + kop.nama_sekolah + ' Tahun Anggaran ' + tahun + ' serta kebutuhan koordinasi dan konsultasi kedinasan.');

    var kopHtml = buildKopHtml(kop);
    var totalPages = 1 + (pelaksana.length * 2);

    // HALAMAN 1: SPT
    var kepadaHtml = '';
    if (pelaksana.length <= 2) {
      pelaksana.forEach(function (pl, idx) {
        kepadaHtml +=
          '<table class="kv-sub" style="margin-bottom:6px;">' +
          '<tr><td style="width:20px;">' + (idx + 1) + '.</td><td style="width:108px;">Nama</td><td style="width:10px;">:</td><td><strong>' + esc(pl.nama_lengkap) + '</strong></td></tr>' +
          '<tr><td></td><td>NIP</td><td>:</td><td class="nowrap">' + esc(pl.nip || '-') + '</td></tr>' +
          '<tr><td></td><td>Pangkat / Gol.</td><td>:</td><td>' + esc(sanitizePangkat(pl.pangkat_golongan, pl.status_kepegawaian)) + '</td></tr>' +
          '<tr><td></td><td>Jabatan</td><td>:</td><td>' + esc(pl.jabatan || '-') + '</td></tr>' +
          '</table>';
      });
    } else {
      kepadaHtml += '<table class="table-data"><thead><tr><th style="width:28px;">No</th><th>Nama Lengkap</th><th style="width:132px;">NIP</th><th>Pangkat / Gol</th><th>Jabatan</th></tr></thead><tbody>';
      pelaksana.forEach(function (pl, idx) {
        kepadaHtml += '<tr><td class="tc">' + (idx + 1) + '</td><td>' + esc(pl.nama_lengkap) + '</td><td class="nowrap">' + esc(pl.nip || '-') + '</td><td>' + esc(sanitizePangkat(pl.pangkat_golongan, pl.status_kepegawaian)) + '</td><td>' + esc(pl.jabatan || '-') + '</td></tr>';
      });
      kepadaHtml += '</tbody></table>';
    }

    var pagesHtml =
      '<div class="page page-break">' +
      kopHtml +
      '<div class="judul-surat">' +
      '<p class="judul-teks">SURAT PERINTAH TUGAS</p>' +
      '<p class="judul-nomor">Nomor: ' + esc(rec.nomor_spt || '(Draf)') + '</p>' +
      '</div>' +
      '<table class="kv-main">' +
      '<tr><td class="kv-lbl-sm"><strong>Dasar</strong></td><td class="kv-col">:</td><td style="text-align:justify;">' + esc(dasarText) + '</td></tr>' +
      '</table>' +
      '<div class="memerintahkan">MEMERINTAHKAN:</div>' +
      '<table class="kv-main">' +
      '<tr><td class="kv-lbl-sm"><strong>Kepada</strong></td><td class="kv-col">:</td><td>' + kepadaHtml + '</td></tr>' +
      '</table>' +
      '<table class="kv-main" style="margin-top:8px;">' +
      '<tr><td class="kv-lbl-sm"><strong>Untuk</strong></td><td class="kv-col">:</td><td>' +
      '<table class="kv-sub">' +
      '<tr><td style="width:18px;">1.</td><td style="text-align:justify;">' + esc(rec.maksud_perjalanan) + '.</td></tr>' +
      '<tr><td>2.</td><td>Tempat Tujuan: <strong>' + esc(rec.tempat_tujuan) + '</strong>.</td></tr>' +
      '<tr><td>3.</td><td>Lamanya perjalanan dinas selama <strong>' + esc(lamaStr) + '</strong>, terhitung mulai tanggal <strong>' + esc(tglBerangkatIndo) + '</strong> s.d. <strong>' + esc(tglKembaliIndo) + '</strong>.</td></tr>' +
      '<tr><td>4.</td><td style="text-align:justify;">Melaporkan hasil pelaksanaan tugas kepada Pejabat yang menugaskan setelah selesai melaksanakan perjalanan dinas.</td></tr>' +
      '</table></td></tr>' +
      '</table>' +
      '<p class="p-body" style="margin-top:14px;">Demikian Surat Perintah Tugas ini diberikan kepada yang bersangkutan untuk dilaksanakan dengan penuh rasa tanggung jawab.</p>' +
      buildTtdHtml(kop, modeTtd, { labelTempat: 'Ditetapkan di', jabatanTtd: 'Kepala Sekolah,', tglIndo: tglSuratIndo }) +
      '</div>';

    // HALAMAN PER PELAKSANA: SPD DEPAN + SPD BELAKANG (I s.d. VII pas 1 halaman A4)
    pelaksana.forEach(function (person, idx) {
      var noSpd = person.nomor_spd || (kodeKlas + '/' + String(idx + 1).padStart(3, '0') + '-SPD/SMPN.004-SL/' + romawi + '/' + tahun);
      var pengikut = pelaksana.filter(function (_, k) { return k !== idx; });
      var pengikutNamaHtml = pengikut.length > 0
        ? pengikut.map(function (pg, gi) { return (gi + 1) + '. ' + esc(pg.nama_lengkap); }).join('<br>')
        : '-';
      var pengikutKetHtml = pengikut.length > 0
        ? pengikut.map(function (pg) { return esc(pg.jabatan || 'Guru / Staf'); }).join('<br>')
        : '-';
      var isLast = idx === pelaksana.length - 1;

      pagesHtml +=
        '<div class="page page-break">' +
        kopHtml +
        '<div class="meta-spd-right"><table>' +
        '<tr><td style="width:74px;">Lembar Ke</td><td style="width:10px;">:</td><td>1 (Satu)</td></tr>' +
        '<tr><td>Kode No.</td><td>:</td><td>' + esc(kodeKlas) + '</td></tr>' +
        '<tr><td>Nomor</td><td>:</td><td class="nowrap">' + esc(noSpd) + '</td></tr>' +
        '</table></div>' +
        '<div class="judul-surat" style="margin-bottom:6px;"><p class="judul-teks">SURAT PERJALANAN DINAS (SPD)</p></div>' +
        '<table class="table-spd">' +
        '<tr><td class="c-no">1.</td><td style="width:236px;">Pejabat Pembuat Komitmen / KPA</td><td colspan="2">' + esc(kop.nama_kepsek) + '</td></tr>' +
        '<tr><td class="c-no">2.</td><td>Nama / NIP Pegawai yang diperintahkan</td><td colspan="2">' + esc(person.nama_lengkap) + '<br><span class="nowrap">NIP. ' + esc(person.nip || '-') + '</span></td></tr>' +
        '<tr><td class="c-no">3.</td><td>a. Pangkat dan Golongan ruang gaji<br>b. Jabatan / Instansi<br>c. Tingkat Biaya Perjalanan Dinas</td><td colspan="2">a. ' + esc(sanitizePangkat(person.pangkat_golongan, person.status_kepegawaian)) + '<br>b. ' + esc(person.jabatan || '-') + ' / ' + esc(kop.nama_sekolah) + '<br>c. Tingkat C (Kabupaten / Kota)</td></tr>' +
        '<tr><td class="c-no">4.</td><td>Maksud Perjalanan Dinas</td><td colspan="2" style="text-align:justify;">' + esc(rec.maksud_perjalanan) + '</td></tr>' +
        '<tr><td class="c-no">5.</td><td>Alat angkutan yang dipergunakan</td><td colspan="2">' + esc(rec.alat_angkut || 'Kendaraan Umum / Darat') + '</td></tr>' +
        '<tr><td class="c-no">6.</td><td>a. Tempat berangkat<br>b. Tempat tujuan</td><td colspan="2">a. ' + esc(tempatBerangkat) + '<br>b. ' + esc(rec.tempat_tujuan) + '</td></tr>' +
        '<tr><td class="c-no">7.</td><td>a. Lamanya Perjalanan Dinas<br>b. Tanggal berangkat<br>c. Tanggal harus kembali</td><td colspan="2">a. ' + esc(lamaStr) + '<br>b. ' + esc(tglBerangkatIndo) + '<br>c. ' + esc(tglKembaliIndo) + '</td></tr>' +
        '<tr><td class="c-no">8.</td><td>Pengikut : Nama</td><td style="width:104px;text-align:center;font-weight:bold;">Tanggal Lahir</td><td style="text-align:center;font-weight:bold;">Keterangan</td></tr>' +
        '<tr><td></td><td>' + pengikutNamaHtml + '</td><td style="text-align:center;">-</td><td>' + pengikutKetHtml + '</td></tr>' +
        '<tr><td class="c-no">9.</td><td>Pembebanan Anggaran<br>a. Instansi<br>b. Mata Anggaran / Kode Rekening</td><td colspan="2"><br>a. ' + esc(rec.sumber_anggaran || 'BOSP Reguler') + ' ' + esc(kop.nama_sekolah) + '<br>b. ' + esc(rec.akun_kode_rekening || '5.1.02.04.01.0003') + '</td></tr>' +
        '<tr><td class="c-no">10.</td><td>Keterangan lain-lain</td><td colspan="2">' + esc(rec.catatan || person.keterangan || ('Dasar SPT: ' + (rec.nomor_spt || '-'))) + '</td></tr>' +
        '</table>' +
        buildTtdHtml(kop, modeTtd, { labelTempat: 'Dikeluarkan di', jabatanTtd: 'Kuasa Pengguna Anggaran (KPA),', tglIndo: tglSuratIndo }) +
        '</div>';

      // BLANKO SPD BELAKANG (I s.d. VII — pas 1 halaman A4)
      pagesHtml +=
        '<div class="page' + (isLast ? '' : ' page-break') + '">' +
        '<div style="display:flex;justify-content:space-between;font-size:9.5pt;margin-bottom:6px;">' +
        '<span>SPPD No: ' + esc(noSpd) + '</span><span>Lembar Ke-2</span>' +
        '</div>' +
        '<table class="table-spd table-back">' +
        '<tr>' +
        '<td style="width:50%;"></td>' +
        '<td style="width:50%;">' +
        '<strong>I.</strong> Berangkat dari : ' + esc(tempatBerangkat) + '<br>' +
        '&nbsp;&nbsp;&nbsp;Ke : ' + esc(rec.tempat_tujuan) + '<br>' +
        '&nbsp;&nbsp;&nbsp;Pada tanggal : ' + esc(tglBerangkatIndo) +
        '<div class="back-sig">Kepala ' + esc(kop.nama_sekolah) + '<div class="back-sig-gap"></div>' +
        '<strong>' + esc(kop.nama_kepsek) + '</strong><br><span class="nowrap">NIP. ' + esc(kop.nip_kepsek) + '</span></div>' +
        '</td></tr>' +
        '<tr>' +
        '<td><strong>II.</strong> Tiba di : ' + esc(rec.tempat_tujuan) + '<br>' +
        '&nbsp;&nbsp;&nbsp;&nbsp;Pada tanggal : ' + esc(tglBerangkatIndo) +
        '<div class="back-sig">Kepala / Pejabat yang dituju,<div class="back-sig-gap"></div>( ................................................ )<br>NIP. ..........................................</div></td>' +
        '<td>Berangkat dari : ' + esc(rec.tempat_tujuan) + '<br>' +
        'Ke : ' + esc(tempatBerangkat) + '<br>' +
        'Pada tanggal : ' + esc(tglKembaliIndo) +
        '<div class="back-sig">Kepala / Pejabat yang dituju,<div class="back-sig-gap"></div>( ................................................ )<br>NIP. ..........................................</div></td>' +
        '</tr>' +
        '<tr>' +
        '<td><strong>III.</strong> Tiba di : ..........................................<br>' +
        '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Pada tanggal : ..................................' +
        '<div class="back-sig">Kepala ..........................................<div class="back-sig-gap-sm"></div>( ................................................ )<br>NIP. ..........................................</div></td>' +
        '<td>Berangkat dari : ....................................<br>' +
        'Ke : ....................................................<br>' +
        'Pada tanggal : ..................................' +
        '<div class="back-sig">Kepala ..........................................<div class="back-sig-gap-sm"></div>( ................................................ )<br>NIP. ..........................................</div></td>' +
        '</tr>' +
        '<tr>' +
        '<td><strong>IV.</strong> Tiba di : ..........................................<br>' +
        '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Pada tanggal : ..................................' +
        '<div class="back-sig">Kepala ..........................................<div class="back-sig-gap-sm"></div>( ................................................ )<br>NIP. ..........................................</div></td>' +
        '<td>Berangkat dari : ....................................<br>' +
        'Ke : ....................................................<br>' +
        'Pada tanggal : ..................................' +
        '<div class="back-sig">Kepala ..........................................<div class="back-sig-gap-sm"></div>( ................................................ )<br>NIP. ..........................................</div></td>' +
        '</tr>' +
        '<tr>' +
        '<td><strong>V.</strong> Tiba kembali di : ' + esc(tempatBerangkat) + '<br>' +
        'Pada tanggal : ' + esc(tglKembaliIndo) + '<br><br>' +
        'Telah diperiksa bahwa perjalanan tersebut di atas benar-benar dilakukan atas perintahnya dan semata-mata untuk kepentingan jabatan dalam waktu yang sesingkat-singkatnya.' +
        '<div class="back-sig">Kuasa Pengguna Anggaran (KPA),<div class="back-sig-gap-sm"></div>' +
        '<strong>' + esc(kop.nama_kepsek) + '</strong><br><span class="nowrap">NIP. ' + esc(kop.nip_kepsek) + '</span></div></td>' +
        '<td><strong>VI. CATATAN LAIN-LAIN</strong>' +
        '<p style="font-size:8.3pt;text-align:justify;margin:4px 0 8px;">Surat Perjalanan Dinas ini merupakan bukti pertanggungjawaban pelaksanaan tugas kedinasan dan pembebanan anggaran belanja BOSP.</p>' +
        '<strong>VII. PERHATIAN:</strong>' +
        '<p style="font-size:7.9pt;text-align:justify;margin:3px 0;line-height:1.24;">PPK / KPA yang menerbitkan SPD, pegawai yang melakukan perjalanan dinas, para pejabat yang mengesahkan tanggal berangkat/tiba, serta bendahara pengeluaran bertanggung jawab berdasarkan peraturan-peraturan Keuangan Negara apabila negara menderita rugi akibat kesalahan, kelalaian, dan kealpaannya.</p></td>' +
        '</tr>' +
        '</table>' +
        '</div>';
    });

    return openPreview({
      title: 'Pratinjau A4 SPPD - ' + (rec.nomor_spt || 'Draf'),
      subtitle: 'SPT + SPD (' + (rec.nomor_spt || 'Draf') + ')',
      totalPages: totalPages,
      pagesHtml: pagesHtml,
      editableDefault: true
    });
  }

  /* ==========================================================================
   * RENDERER SURAT KELUAR (SEMUA TEMPLATE: ST, SK+LAMPIRAN, DINAS, BANK, KGB, KP, SKMT, SKPD, PIKET)
   * ======================================================================== */

  function renderKvTableHtml(pairs, labelW) {
    if (!pairs || pairs.length === 0) return '';
    var w = labelW || 138;
    var h = '<table class="kv-main" style="margin:4px 0 8px;">';
    pairs.forEach(function (p) {
      var valCls = p.nowrap ? ' class="nowrap"' : '';
      h += '<tr><td style="width:' + w + 'px;vertical-align:top;">' + esc(p.label) + '</td><td class="kv-col">:</td><td' + valCls + ' style="text-align:justify;">' + esc(p.value || '-') + '</td></tr>';
    });
    h += '</table>';
    return h;
  }

  function renderSmartBodyHtml(rawText, dynamicTableHtml) {
    var segments = String(rawText || '').split('{{TABEL_DINAMIS}}');
    var out = '';
    for (var s = 0; s < segments.length; s++) {
      var lines = segments[s].split('\n');
      var kvBatch = [];
      var flushKv = function () {
        if (kvBatch.length === 0) return;
        out += renderKvTableHtml(kvBatch, 145);
        kvBatch = [];
      };
      for (var l = 0; l < lines.length; l++) {
        var line = lines[l];
        var trimmed = line.trim();
        var m = /^([^:\n]{2,34}?)\s*:\s*(.*)$/.exec(line);
        var isIntro = /^(dengan hormat|menindaklanjuti|sehubungan|demikian|menugaskan kepada|menerangkan bahwa|kepada|berdasarkan|untuk melaksanakan tugas|diberikan kenaikan gaji)/i.test(trimmed);
        if (m && !isIntro && m[1].trim().length <= 32) {
          var lbl = m[1].trim();
          kvBatch.push({ label: lbl, value: m[2].trim(), nowrap: /nip|nuptk|nisn/i.test(lbl) });
        } else {
          flushKv();
          if (trimmed) out += '<p class="p-body">' + esc(trimmed) + '</p>';
        }
      }
      flushKv();
      if (s < segments.length - 1 && dynamicTableHtml) out += dynamicTableHtml;
    }
    return out;
  }

  function replacePh(text, ph) {
    return String(text || '').replace(/\{\{([A-Z0-9_]+)\}\}/g, function (match, key) {
      if (key === 'TABEL_DINAMIS') return match;
      return ph[key] !== undefined ? ph[key] : '-';
    });
  }

  /**
   * Membuka tab Pratinjau A4 untuk semua jenis Surat Keluar.
   * ctx: { tpl, nomorSurat, tanggalSurat, perihal, tujuan, alamatTujuan, sifat, lampiran,
   *        dasar, isiSurat, modeTtd, fields, kopConfig, selectedGtk, selectedSiswa,
   *        selectedGtkList, piketRows, skData, namaBank, nomorRekeningBos, targetWin }
   */
  function openSuratKeluarPreview(ctx) {
    var kop = defaultKop(ctx.kopConfig);
    var tpl = ctx.tpl || {};
    var code = String(tpl.kode_template || '').toUpperCase();
    var srcType = String(tpl.sumber_data || 'MANUAL').toUpperCase();
    var isBank = code === 'TPL-REK' || code === 'TPL-GIRO' || srcType === 'BANK';
    var isSk = code.indexOf('TPL-SK-') === 0 || ['MULTI_GTK_SK', 'MULTI_SPMB_SK', 'MULTI_CUSTOM_SK'].indexOf(srcType) !== -1;
    var gayaKepala = String(tpl.gaya_kepala || '').toUpperCase();
    if (gayaKepala !== 'KIRI_ATAS' && gayaKepala !== 'TENGAH') {
      gayaKepala = (['TPL-REK', 'TPL-GIRO', 'TPL-KGB', 'TPL-KP', 'TPL-DINAS'].indexOf(code) !== -1 || isBank || srcType === 'DINAS') ? 'KIRI_ATAS' : 'TENGAH';
    }

    var modeTtd = isBank ? 'TTD_BASAH' : (ctx.modeTtd === 'TTD_BASAH' ? 'TTD_BASAH' : 'TTD_DIGITAL');
    var tglIndo = formatTglIndo(ctx.tanggalSurat || new Date().toISOString().slice(0, 10));
    var kopHtml = buildKopHtml(kop);
    var f = ctx.fields || {};

    var ph = {
      NOMOR_SURAT: ctx.nomorSurat || '-',
      TANGGAL_SURAT: tglIndo,
      NAMA_SEKOLAH: kop.nama_sekolah,
      ALAMAT_SEKOLAH: kop.kop_alamat,
      NAMA_KEPSEK: kop.nama_kepsek,
      NIP_KEPSEK: kop.nip_kepsek,
      NAMA_BANK: ctx.namaBank || 'Bank Sumut',
      NOMOR_REKENING_BOS: ctx.nomorRekeningBos || '-',
      PERIHAL: ctx.perihal || tpl.nama_template || '-',
      TUJUAN: ctx.tujuan || '-',
      SIFAT: ctx.sifat || 'Biasa',
      LAMPIRAN: ctx.lampiran || '-',
      DASAR: ctx.dasar || '',
      ISI_SURAT: ctx.isiSurat || ''
    };
    Object.keys(f).forEach(function (k) { ph[k.toUpperCase()] = f[k]; });

    if (ctx.selectedGtk) {
      var g = ctx.selectedGtk;
      ph.NAMA_GTK = g.nama_lengkap || '-';
      ph.NIP = g.nip || '-';
      ph.NUPTK = g.nuptk || '-';
      ph.PANGKAT_GOLONGAN = sanitizePangkat(g.pangkat_golongan, g.status_kepegawaian);
      ph.TMT_PANGKAT = g.tmt_pangkat || '-';
      ph.MKG_TAHUN = g.mkg_tahun || '0';
      ph.MKG_BULAN = g.mkg_bulan || '0';
      ph.GAJI_POKOK_TERAKHIR = g.gaji_pokok_terakhir || '-';
      ph.TMT_KGB_TERAKHIR = g.tmt_kgb_terakhir || '-';
      ph.JABATAN = g.jenis_ptk || '-';
      ph.MAPEL_AMPU = g.mapel_ampu || '-';
      ph.TUGAS_TAMBAHAN_1 = g.jabatan_tugas_tambahan || '-';
      ph.TUGAS_TAMBAHAN_2 = g.tugas_tambahan_2 || '-';
      ph.BEBAN_JAM = g.beban_jam_mengajar || '-';
    }

    if (ctx.selectedSiswa) {
      var s = ctx.selectedSiswa;
      ph.NAMA_SISWA = s.nama_lengkap || '-';
      ph.NIS = s.nis || '-';
      ph.NISN = s.nisn || '-';
      ph.TTL_SISWA = (s.tempat_lahir || '-') + ', ' + (s.tanggal_lahir || '-');
      ph.KELAS_SISWA = ctx.selectedSiswaKelas || '-';
      ph.ALAMAT_SISWA = s.alamat || '-';
      ph.NAMA_ORTU = ctx.selectedSiswaOrtu || '-';
    }

    // Tabel dinamis MULTI_GTK / MULTI_PIKET
    var dynTableHtml = '';
    if (srcType === 'MULTI_GTK' && Array.isArray(ctx.selectedGtkList) && ctx.selectedGtkList.length > 0) {
      dynTableHtml = '<table class="table-data"><thead><tr><th style="width:28px;">No</th><th>Nama Lengkap</th><th style="width:132px;">NIP / NUPTK</th><th>Pangkat / Gol</th><th>Jabatan</th></tr></thead><tbody>';
      ctx.selectedGtkList.forEach(function (gx, i) {
        dynTableHtml += '<tr><td class="tc">' + (i + 1) + '</td><td>' + esc(gx.nama_lengkap || '-') + '</td><td class="nowrap">' + esc(gx.nip || gx.nuptk || '-') + '</td><td>' + esc(sanitizePangkat(gx.pangkat_golongan, gx.status_kepegawaian)) + '</td><td>' + esc(gx.jenis_ptk || '-') + '</td></tr>';
      });
      dynTableHtml += '</tbody></table>';
    } else if (srcType === 'MULTI_PIKET' && Array.isArray(ctx.piketRows) && ctx.piketRows.length > 0) {
      dynTableHtml = '<table class="table-data"><thead><tr><th style="width:32px;">No</th><th style="width:120px;">Hari / Peran</th><th>Nama Petugas</th><th>Keterangan</th></tr></thead><tbody>';
      ctx.piketRows.forEach(function (pr, i) {
        dynTableHtml += '<tr><td class="tc">' + (i + 1) + '</td><td>' + esc(pr.hari_peran || '-') + '</td><td>' + esc(pr.nama_petugas || '-') + '</td><td>' + esc(pr.keterangan || '-') + '</td></tr>';
      });
      dynTableHtml += '</tbody></table>';
    }

    var pagesHtml = '';
    var totalPages = 1;

    if (isSk) {
      var sk = ctx.skData || {};
      var tentang = sk.tentang || ctx.perihal || tpl.nama_template || '-';
      var lampRows = Array.isArray(sk.lampiranRows) ? sk.lampiranRows : [];
      var hasLampiran = lampRows.length > 0;
      totalPages = hasLampiran ? 2 : 1;

      var konsideran = [];
      if (sk.menimbang) konsideran.push({ label: 'Menimbang', value: sk.menimbang });
      if (sk.mengingat) konsideran.push({ label: 'Mengingat', value: sk.mengingat });
      if (ctx.dasar) konsideran.push({ label: 'Memperhatikan', value: ctx.dasar });

      var diktum = [
        { label: 'Menetapkan', value: 'KEPUTUSAN KEPALA ' + kop.kop_baris_3.toUpperCase() + ' TENTANG ' + tentang.toUpperCase() + '.' },
        { label: 'KESATU', value: sk.diktum1 || '-' },
        { label: 'KEDUA', value: sk.diktum2 || '-' },
        { label: 'KETIGA', value: sk.diktum3 || '-' },
        { label: 'KEEMPAT', value: sk.diktum4 || '-' }
      ];

      pagesHtml +=
        '<div class="page' + (hasLampiran ? ' page-break' : '') + '">' +
        kopHtml +
        '<div class="judul-surat" style="margin-bottom:8px;">' +
        '<p class="judul-teks-plain">KEPUTUSAN KEPALA ' + esc(kop.kop_baris_3) + '</p>' +
        '<p class="judul-nomor">NOMOR : ' + esc(ctx.nomorSurat || '-') + '</p>' +
        '<p class="judul-teks-plain" style="margin-top:6px;">TENTANG</p>' +
        '<p class="judul-teks-plain">' + esc(tentang) + '</p>' +
        '<p class="judul-teks-plain" style="margin-top:6px;">KEPALA ' + esc(kop.kop_baris_3) + ',</p>' +
        '</div>' +
        '<table class="kv-main">' +
        konsideran.map(function (item) {
          return '<tr><td style="width:102px;font-weight:bold;">' + esc(item.label) + '</td><td class="kv-col">:</td><td class="p-pre" style="text-align:justify;padding-bottom:6px;">' + esc(item.value) + '</td></tr>';
        }).join('') +
        '</table>' +
        '<div class="memerintahkan">MEMUTUSKAN:</div>' +
        '<table class="kv-main">' +
        diktum.map(function (item) {
          return '<tr><td style="width:102px;font-weight:bold;">' + esc(item.label) + '</td><td class="kv-col">:</td><td style="text-align:justify;padding-bottom:5px;">' + esc(item.value) + '</td></tr>';
        }).join('') +
        '</table>' +
        buildTtdHtml(kop, modeTtd, { labelTempat: 'Ditetapkan di', jabatanTtd: 'Kepala Sekolah,', tglIndo: tglIndo }) +
        '</div>';

      if (hasLampiran) {
        var lTitle = sk.lampiranTitle || 'DAFTAR LAMPIRAN KEPUTUSAN KEPALA SEKOLAH';
        var lTableHtml = '';
        if (srcType === 'MULTI_GTK_SK') {
          lTableHtml = '<table class="table-data"><thead><tr><th style="width:26px;">No</th><th>Nama Lengkap</th><th style="width:126px;">NIP</th><th>Pangkat/Gol</th><th>Mapel</th><th>Tugas Tambahan</th><th style="width:36px;">JP</th></tr></thead><tbody>';
          lampRows.forEach(function (r, idx) {
            lTableHtml += '<tr><td class="tc">' + (idx + 1) + '</td><td>' + esc(r.nama_lengkap || '-') + '</td><td class="nowrap">' + esc(r.nip || '-') + '</td><td>' + esc(sanitizePangkat(r.pangkat_golongan, r.status_kepegawaian)) + '</td><td>' + esc(r.mapel_ampu || '-') + '</td><td>' + esc(r.tugas_tambahan || '-') + '</td><td class="tc">' + esc(r.beban_jp || '-') + '</td></tr>';
          });
          lTableHtml += '</tbody></table>';
        } else if (srcType === 'MULTI_SPMB_SK') {
          lTableHtml = '<table class="table-data"><thead><tr><th style="width:26px;">No</th><th>No. Daftar / NISN</th><th>Nama Peserta Didik</th><th style="width:34px;">L/P</th><th>Asal Sekolah</th><th>Jalur / Kelas</th><th>Status</th></tr></thead><tbody>';
          lampRows.forEach(function (r, idx) {
            lTableHtml += '<tr><td class="tc">' + (idx + 1) + '</td><td class="nowrap">' + esc(r.no_daftar_nisn || '-') + '</td><td>' + esc(r.nama_lengkap || '-') + '</td><td class="tc">' + esc(r.jk || '-') + '</td><td>' + esc(r.asal_sekolah || '-') + '</td><td>' + esc(r.jalur_kelas || '-') + '</td><td class="tc">' + esc(r.status || 'Diterima') + '</td></tr>';
          });
          lTableHtml += '</tbody></table>';
        } else {
          var hdrs = sk.lampiranHeaders || ['No', 'Nama', 'NIP / Identitas', 'Jabatan / Peran', 'Keterangan'];
          lTableHtml = '<table class="table-data"><thead><tr>' + hdrs.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>';
          lampRows.forEach(function (cells) {
            lTableHtml += '<tr>' + (cells || []).map(function (c, ci) { return '<td' + (ci === 0 ? ' class="tc"' : '') + '>' + esc(c || '-') + '</td>'; }).join('') + '</tr>';
          });
          lTableHtml += '</tbody></table>';
        }

        pagesHtml +=
          '<div class="page">' +
          '<div class="meta-spd-right"><table style="width:300px;font-size:9.5pt;">' +
          '<tr><td style="width:66px;">Lampiran</td><td style="width:10px;">:</td><td>Keputusan Kepala ' + esc(kop.kop_baris_3) + '</td></tr>' +
          '<tr><td>Nomor</td><td>:</td><td class="nowrap">' + esc(ctx.nomorSurat || '-') + '</td></tr>' +
          '<tr><td>Tanggal</td><td>:</td><td>' + esc(tglIndo) + '</td></tr>' +
          '<tr><td>Tentang</td><td>:</td><td>' + esc(tentang) + '</td></tr>' +
          '</table></div>' +
          '<div class="judul-surat" style="margin-top:12px;"><p class="judul-teks-plain">' + esc(lTitle) + '</p></div>' +
          lTableHtml +
          buildTtdHtml(kop, modeTtd, { jabatanTtd: 'Kepala Sekolah,', tglIndo: tglIndo }) +
          '</div>';
      }
    } else if (gayaKepala === 'KIRI_ATAS') {
      var bodyContent = '';
      if (srcType === 'DINAS') {
        var isiDinas = (ctx.isiSurat || '').trim() || 'Sehubungan dengan keperluan kedinasan di lingkungan UPT SMP Negeri 004 Silagalaga, bersama ini kami sampaikan informasi sesuai perihal di atas.';
        bodyContent += '<p class="p-body">Dengan hormat,</p>';
        bodyContent += '<p class="p-body p-pre">' + esc(isiDinas) + '</p>';
        var sch = [];
        if (f.HARI_TANGGAL) sch.push({ label: 'Hari / Tanggal', value: f.HARI_TANGGAL });
        if (f.WAKTU) sch.push({ label: 'Waktu', value: f.WAKTU });
        if (f.TEMPAT) sch.push({ label: 'Tempat', value: f.TEMPAT });
        if (f.ACARA) sch.push({ label: 'Acara / Keperluan', value: f.ACARA });
        if (sch.length > 0) bodyContent += renderKvTableHtml(sch, 130);
        bodyContent += '<p class="p-body">Demikian surat ini kami sampaikan untuk dapat diketahui dan dilaksanakan sebagaimana mestinya. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.</p>';
      } else {
        bodyContent += renderSmartBodyHtml(replacePh(tpl.isi_body_template || '', ph), dynTableHtml);
      }

      var dasarHtml = ctx.dasar
        ? ('<div style="margin-bottom:8px;">' + renderKvTableHtml([{ label: 'Dasar', value: ctx.dasar }], 68) + '</div>')
        : '';

      pagesHtml +=
        '<div class="page">' +
        kopHtml +
        '<div class="meta-split">' +
        '  <div class="meta-left"><table class="kv-sub">' +
        '    <tr><td style="width:66px;">Nomor</td><td class="kv-col">:</td><td class="nowrap"><strong>' + esc(ctx.nomorSurat || '-') + '</strong></td></tr>' +
        '    <tr><td>Sifat</td><td class="kv-col">:</td><td>' + esc(ctx.sifat || 'Biasa') + '</td></tr>' +
        '    <tr><td>Lampiran</td><td class="kv-col">:</td><td>' + esc(ctx.lampiran || '-') + '</td></tr>' +
        '    <tr><td>Hal</td><td class="kv-col">:</td><td><strong>' + esc(ctx.perihal || tpl.nama_template || '-') + '</strong></td></tr>' +
        '  </table></div>' +
        '  <div class="meta-right-date">Silagalaga, ' + esc(tglIndo) + '</div>' +
        '</div>' +
        '<div style="margin-bottom:12px;font-size:11pt;line-height:1.35;">' +
        '  <div>Yth. ' + esc(ctx.tujuan || (isBank ? ('Pimpinan ' + (ctx.namaBank || 'Bank Sumut')) : '-')) + '</div>' +
        '  <div>di -</div>' +
        '  <div style="padding-left:22px;">' + esc(ctx.alamatTujuan || 'Tempat') + '</div>' +
        '</div>' +
        dasarHtml +
        bodyContent +
        buildTtdHtml(kop, modeTtd, { jabatanTtd: 'Kepala Sekolah,', tglIndo: tglIndo, forceWet: isBank }) +
        '</div>';
    } else {
      // Gaya Kepala TENGAH (TPL-ST, TPL-SKMT, TPL-SKPD, TPL-PIKET)
      var titleMid = code === 'TPL-ST' ? 'SURAT TUGAS' : String(tpl.nama_template || 'SURAT KETERANGAN').toUpperCase();
      var dasarMid = ctx.dasar
        ? ('<div style="margin-bottom:8px;">' + renderKvTableHtml([{ label: 'Dasar', value: ctx.dasar }], 76) + '</div>')
        : '';

      pagesHtml +=
        '<div class="page">' +
        kopHtml +
        '<div class="judul-surat">' +
        '<p class="judul-teks">' + esc(titleMid) + '</p>' +
        '<p class="judul-nomor">Nomor: ' + esc(ctx.nomorSurat || '-') + '</p>' +
        '</div>' +
        dasarMid +
        renderSmartBodyHtml(replacePh(tpl.isi_body_template || '', ph), dynTableHtml) +
        buildTtdHtml(kop, modeTtd, { jabatanTtd: 'Kepala Sekolah,', tglIndo: tglIndo }) +
        '</div>';
    }

    return openPreview({
      title: 'Pratinjau A4 - ' + (ctx.nomorSurat || tpl.nama_template || 'Surat Keluar'),
      subtitle: (ctx.nomorSurat || '') + (isBank ? ' • TTD Basah Kepsek' : ''),
      totalPages: totalPages,
      pagesHtml: pagesHtml,
      editableDefault: true,
      targetWin: ctx.targetWin || null
    });
  }

  return {
    esc: esc,
    sanitizePangkat: sanitizePangkat,
    formatTglIndo: formatTglIndo,
    formatRangeHariTanggal: formatRangeHariTanggal,
    formatLamaHari: formatLamaHari,
    buildKopHtml: buildKopHtml,
    buildTtdHtml: buildTtdHtml,
    showLoadingWindow: showLoadingWindow,
    openPreview: openPreview,
    openSppdPreview: openSppdPreview,
    openSuratKeluarPreview: openSuratKeluarPreview
  };
})();
