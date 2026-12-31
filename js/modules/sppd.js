/**
 * Modul SPPD Digital Terpadu - Paket B2 + Paket C2 (Cangkok Tata Letak D:\App\SPPD-Digital).
 * - Cetak Ganda:
 *   1) Cetak Langsung (SPT + SPD) HTML/CSS presisi A4 (window.print()) selaras PrintBerangkat.html
 *   2) Arsip PDF Google Docs di folder Drive privat SIM004_PDF_SPPD
 * - Hak akses: kepsek, tu, dan bendahara.
 */
window.SIM004_SPPD = (function () {
  var UI = window.SIM004_UI;
  var state = {
    items: [],
    gtkOptions: [],
    nextSptPreview: null,
    kopConfig: null,
    today: '',
    filterTahun: '',
    filterBulan: '',
    search: '',
    lastPdf: null,
    formPelaksana: []
  };

  var BULAN_LIST = [
    ['01', 'Januari'], ['02', 'Februari'], ['03', 'Maret'], ['04', 'April'],
    ['05', 'Mei'], ['06', 'Juni'], ['07', 'Juli'], ['08', 'Agustus'],
    ['09', 'September'], ['10', 'Oktober'], ['11', 'November'], ['12', 'Desember']
  ];
  var BULAN_NAMA = BULAN_LIST.map(function (b) { return b[1]; });
  var KATA_HARI = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas', 'dua belas', 'tiga belas', 'empat belas'];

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
    return Number(m[3]) + ' ' + (BULAN_NAMA[Number(m[2]) - 1] || '') + ' ' + m[1];
  }

  function formatLamaHari(n) {
    var num = Math.max(1, Number(n || 1));
    return KATA_HARI[num] ? (num + ' (' + KATA_HARI[num] + ') hari') : (num + ' hari');
  }

  function esc(s) {
    return UI.escapeHtml(s === undefined || s === null ? '' : String(s));
  }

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
      var res = await window.SIM004_API.post('sppd.list', {});
      state.items = (res && res.items) || [];
      state.gtkOptions = (res && res.gtkOptions) || [];
      state.nextSptPreview = (res && res.nextSptPreview) || null;
      state.kopConfig = (res && res.kopConfig) || null;
      state.today = (res && res.today) || new Date().toISOString().slice(0, 10);
      render(container);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Modul SPPD Digital',
        err.message || 'Tidak dapat membaca Data_SPPD.',
        function () { mount(container); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function calcDays(startStr, endStr) {
    if (!startStr || !endStr) return 1;
    var d1 = new Date(startStr + 'T00:00:00');
    var d2 = new Date(endStr + 'T00:00:00');
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 1;
    var diff = Math.round((d2.getTime() - d1.getTime()) / (24 * 60 * 60 * 1000)) + 1;
    return diff > 0 ? diff : 1;
  }

  function parsePelaksanaJson(jsonStr) {
    try {
      var arr = JSON.parse(jsonStr || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function statusBadge(st) {
    if (st === 'Terbit' || st === 'Selesai') return '<span class="status-pill status-ok">' + esc(st) + '</span>';
    if (st === 'Batal') return '<span class="status-pill status-danger">Batal</span>';
    return '<span class="status-pill status-warn">' + esc(st || 'Draf') + '</span>';
  }

  /* ==========================================================================
   * CETAK LANGSUNG HTML/CSS PRESISI A4 (CANGKOK PrintBerangkat.html)
   * ======================================================================== */

  function buildKopHtml(kop) {
    if (kop.kop_gambar_jadi_preview) {
      return '<div style="margin-bottom:8px;text-align:center;"><img src="' + esc(kop.kop_gambar_jadi_preview) + '" alt="Kop Surat" style="width:100%;max-height:115px;object-fit:contain;display:block;"></div>';
    }
    var logoHtml = kop.kop_logo_preview
      ? '<img class="kop-logo" src="' + esc(kop.kop_logo_preview) + '" alt="Logo Pemkab">'
      : '';
    return (
      '<div class="kop-container">' +
      logoHtml +
      '<div class="kop-teks">' +
      '<p class="kop-b1">' + esc(kop.kop_baris_1 || 'PEMERINTAH KABUPATEN HUMBANG HASUNDUTAN') + '</p>' +
      '<p class="kop-b2">' + esc(kop.kop_baris_2 || 'UPT SMP NEGERI 004 SILAGALAGA') + '</p>' +
      '<p class="kop-alamat">' + esc(kop.kop_alamat || 'Jalan Gereja, Desa Silagalaga, Kec. Doloksanggul, Humbang Hasundutan, Sumatera Utara, 22457') + '</p>' +
      '<p class="kop-alamat">' + esc(kop.kop_pos_el || 'Pos el: smpnegerisilagalaga@gmail.com') + '</p>' +
      '</div></div>' +
      '<div class="kop-garis"></div>'
    );
  }

  function buildTtdHtml(kop, modeTtd, labelTempat, jabatanTtd, tglIndo) {
    var imgOverlay = '';
    if (modeTtd === 'TTD_DIGITAL' && kop.ttd_preview) {
      var wPt = Math.round((Number(kop.ttd_lebar_px || 160)) * 0.75);
      var offX = Number(kop.ttd_offset_x || 0);
      var offY = Number(kop.ttd_offset_y || 0);
      imgOverlay = '<img class="ttd-overlay" src="' + esc(kop.ttd_preview) + '" alt="TTD Digital" style="width:' + wPt + 'pt;left:' + offX + 'mm;top:' + offY + 'mm;">';
    }
    return (
      '<div class="ttd-wrapper"><div class="ttd-box">' +
      '<table class="kv-mini">' +
      '<tr><td class="kv-m-lbl">' + esc(labelTempat) + '</td><td class="kv-m-col">:</td><td>Silagalaga</td></tr>' +
      '<tr><td class="kv-m-lbl">Pada tanggal</td><td class="kv-m-col">:</td><td>' + esc(tglIndo) + '</td></tr>' +
      '</table>' +
      '<p class="ttd-jab">' + esc(jabatanTtd) + '</p>' +
      '<div class="ttd-space">' + imgOverlay + '</div>' +
      '<p class="ttd-nama">' + esc(kop.nama_kepsek || 'Kepala Sekolah') + '</p>' +
      '<p class="ttd-nip">NIP. ' + esc(kop.nip_kepsek || '-') + '</p>' +
      '</div></div>'
    );
  }

  function openDirectPrintWindow(rec) {
    var kop = state.kopConfig || {
      nama_sekolah: 'UPT SMP Negeri 004 Silagalaga',
      kop_baris_1: 'PEMERINTAH KABUPATEN HUMBANG HASUNDUTAN',
      kop_baris_2: 'UPT SMP NEGERI 004 SILAGALAGA',
      kop_alamat: 'Jalan Gereja, Desa Silagalaga, Kec. Doloksanggul, Humbang Hasundutan, Sumatera Utara, 22457',
      kop_pos_el: 'Pos el: smpnegerisilagalaga@gmail.com',
      nama_kepsek: 'Kepala Sekolah',
      nip_kepsek: '-',
      ttd_lebar_px: 160,
      ttd_offset_x: 0,
      ttd_offset_y: 0
    };

    var pelaksana = Array.isArray(rec.pelaksana) ? rec.pelaksana : parsePelaksanaJson(rec.daftar_pelaksana_json);
    if (pelaksana.length === 0) {
      UI.showToast('Tambahkan minimal 1 pelaksana untuk mencetak SPPD.', 'warn');
      return;
    }

    var tglSuratIndo = formatTglIndo(rec.tanggal_surat || state.today);
    var tglBerangkatIndo = formatTglIndo(rec.tanggal_berangkat || rec.tanggal_surat || state.today);
    var tglKembaliIndo = formatTglIndo(rec.tanggal_kembali || rec.tanggal_berangkat || state.today);
    var lamaStr = formatLamaHari(rec.lama_hari || calcDays(rec.tanggal_berangkat, rec.tanggal_kembali));
    var tahun = String(rec.tahun || (rec.tanggal_surat || state.today || '2026').slice(0, 4));
    var modeTtd = rec.mode_ttd === 'TTD_BASAH' ? 'TTD_BASAH' : 'TTD_DIGITAL';
    var tempatBerangkat = rec.tempat_berangkat || 'Silagalaga';
    var kodeKlas = rec.kode_klasifikasi || (String(rec.nomor_spt || '').split('/')[0]) || '094';
    var romawi = (String(rec.nomor_spt || '').split('/')[3]) || 'I';
    var dasarText = rec.dasar_hukum
      ? rec.dasar_hukum
      : ('Program Kerja dan Anggaran Belanja Operasional Satuan Pendidikan (BOSP) ' + (kop.nama_sekolah || 'UPT SMP Negeri 004 Silagalaga') + ' Tahun Anggaran ' + tahun + ' serta kebutuhan koordinasi dan konsultasi kedinasan.');

    var kopHtml = buildKopHtml(kop);
    var totalPages = 1 + (pelaksana.length * 2);

    // HALAMAN 1: SPT
    var kepadaHtml = '';
    if (pelaksana.length <= 2) {
      pelaksana.forEach(function (pl, idx) {
        kepadaHtml += '<table class="kv-sub" style="margin-bottom:6px;">' +
          '<tr><td style="width:20px;">' + (idx + 1) + '.</td><td style="width:108px;">Nama</td><td style="width:10px;">:</td><td><strong>' + esc(pl.nama_lengkap) + '</strong></td></tr>' +
          '<tr><td></td><td>NIP</td><td>:</td><td class="nowrap">' + esc(pl.nip || '-') + '</td></tr>' +
          '<tr><td></td><td>Pangkat / Gol.</td><td>:</td><td>' + esc(sanitizePangkat(pl.pangkat_golongan, pl.status_kepegawaian)) + '</td></tr>' +
          '<tr><td></td><td>Jabatan</td><td>:</td><td>' + esc(pl.jabatan || '-') + '</td></tr>' +
          '</table>';
      });
    } else {
      kepadaHtml += '<table class="table-data"><thead><tr><th style="width:28px;">No</th><th>Nama Lengkap</th><th style="width:130px;">NIP</th><th>Pangkat / Gol</th><th>Jabatan</th></tr></thead><tbody>';
      pelaksana.forEach(function (pl, idx) {
        kepadaHtml += '<tr><td style="text-align:center;">' + (idx + 1) + '</td><td>' + esc(pl.nama_lengkap) + '</td><td class="nowrap">' + esc(pl.nip || '-') + '</td><td>' + esc(sanitizePangkat(pl.pangkat_golongan, pl.status_kepegawaian)) + '</td><td>' + esc(pl.jabatan || '-') + '</td></tr>';
      });
      kepadaHtml += '</tbody></table>';
    }

    var pagesHtml = '';
    pagesHtml +=
      '<div class="page page-break">' +
      kopHtml +
      '<div class="judul-surat">' +
      '<p class="judul-teks">SURAT PERINTAH TUGAS</p>' +
      '<p class="judul-nomor">Nomor: ' + esc(rec.nomor_spt || '(Draf)') + '</p>' +
      '</div>' +
      '<table class="kv-main">' +
      '<tr><td class="kv-lbl"><strong>Dasar</strong></td><td class="kv-col">:</td><td style="text-align:justify;">' + esc(dasarText) + '</td></tr>' +
      '</table>' +
      '<div class="memerintahkan">MEMERINTAHKAN:</div>' +
      '<table class="kv-main">' +
      '<tr><td class="kv-lbl"><strong>Kepada</strong></td><td class="kv-col">:</td><td>' + kepadaHtml + '</td></tr>' +
      '</table>' +
      '<table class="kv-main" style="margin-top:8px;">' +
      '<tr><td class="kv-lbl"><strong>Untuk</strong></td><td class="kv-col">:</td><td>' +
      '<table class="kv-sub">' +
      '<tr><td style="width:18px;">1.</td><td style="text-align:justify;">' + esc(rec.maksud_perjalanan) + '.</td></tr>' +
      '<tr><td>2.</td><td>Tempat Tujuan: <strong>' + esc(rec.tempat_tujuan) + '</strong>.</td></tr>' +
      '<tr><td>3.</td><td>Lamanya perjalanan dinas selama <strong>' + esc(lamaStr) + '</strong>, terhitung mulai tanggal <strong>' + esc(tglBerangkatIndo) + '</strong> s.d. <strong>' + esc(tglKembaliIndo) + '</strong>.</td></tr>' +
      '<tr><td>4.</td><td style="text-align:justify;">Melaporkan hasil pelaksanaan tugas kepada Pejabat yang menugaskan setelah selesai melaksanakan perjalanan dinas.</td></tr>' +
      '</table></td></tr>' +
      '</table>' +
      '<p style="text-align:justify;margin:14px 0 0;font-size:11pt;">Demikian Surat Perintah Tugas ini diberikan kepada yang bersangkutan untuk dilaksanakan dengan penuh rasa tanggung jawab.</p>' +
      buildTtdHtml(kop, modeTtd, 'Ditetapkan di', 'Kepala Sekolah,', tglSuratIndo) +
      '</div>';

    // HALAMAN PER PELAKSANA: SPD DEPAN + SPD BELAKANG (I s.d. VII)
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

      // SPD Depan
      pagesHtml +=
        '<div class="page page-break">' +
        kopHtml +
        '<div class="meta-right"><table>' +
        '<tr><td style="width:74px;">Lembar Ke</td><td style="width:10px;">:</td><td>1 (Satu)</td></tr>' +
        '<tr><td>Kode No.</td><td>:</td><td>' + esc(kodeKlas) + '</td></tr>' +
        '<tr><td>Nomor</td><td>:</td><td class="nowrap">' + esc(noSpd) + '</td></tr>' +
        '</table></div>' +
        '<div class="judul-surat" style="margin-bottom:8px;"><p class="judul-teks">SURAT PERJALANAN DINAS (SPD)</p></div>' +
        '<table class="table-spd">' +
        '<tr><td class="c-no">1.</td><td style="width:240px;">Pejabat Pembuat Komitmen / KPA</td><td colspan="2">' + esc(kop.nama_kepsek) + '</td></tr>' +
        '<tr><td class="c-no">2.</td><td>Nama / NIP Pegawai yang diperintahkan</td><td colspan="2">' + esc(person.nama_lengkap) + '<br><span class="nowrap">NIP. ' + esc(person.nip || '-') + '</span></td></tr>' +
        '<tr><td class="c-no">3.</td><td>a. Pangkat dan Golongan ruang gaji<br>b. Jabatan / Instansi<br>c. Tingkat Biaya Perjalanan Dinas</td><td colspan="2">a. ' + esc(sanitizePangkat(person.pangkat_golongan, person.status_kepegawaian)) + '<br>b. ' + esc(person.jabatan || '-') + ' / ' + esc(kop.nama_sekolah) + '<br>c. Tingkat C (Kabupaten / Kota)</td></tr>' +
        '<tr><td class="c-no">4.</td><td>Maksud Perjalanan Dinas</td><td colspan="2" style="text-align:justify;">' + esc(rec.maksud_perjalanan) + '</td></tr>' +
        '<tr><td class="c-no">5.</td><td>Alat angkutan yang dipergunakan</td><td colspan="2">' + esc(rec.alat_angkut || 'Kendaraan Umum / Darat') + '</td></tr>' +
        '<tr><td class="c-no">6.</td><td>a. Tempat berangkat<br>b. Tempat tujuan</td><td colspan="2">a. ' + esc(tempatBerangkat) + '<br>b. ' + esc(rec.tempat_tujuan) + '</td></tr>' +
        '<tr><td class="c-no">7.</td><td>a. Lamanya Perjalanan Dinas<br>b. Tanggal berangkat<br>c. Tanggal harus kembali</td><td colspan="2">a. ' + esc(lamaStr) + '<br>b. ' + esc(tglBerangkatIndo) + '<br>c. ' + esc(tglKembaliIndo) + '</td></tr>' +
        '<tr><td class="c-no">8.</td><td>Pengikut : Nama</td><td style="width:105px;text-align:center;font-weight:bold;">Tanggal Lahir</td><td style="text-align:center;font-weight:bold;">Keterangan</td></tr>' +
        '<tr><td></td><td>' + pengikutNamaHtml + '</td><td style="text-align:center;">-</td><td>' + pengikutKetHtml + '</td></tr>' +
        '<tr><td class="c-no">9.</td><td>Pembebanan Anggaran<br>a. Instansi<br>b. Mata Anggaran / Kode Rekening</td><td colspan="2"><br>a. ' + esc(rec.sumber_anggaran || 'BOSP Reguler') + ' ' + esc(kop.nama_sekolah) + '<br>b. ' + esc(rec.akun_kode_rekening || '5.1.02.04.01.0003') + '</td></tr>' +
        '<tr><td class="c-no">10.</td><td>Keterangan lain-lain</td><td colspan="2">' + esc(rec.catatan || person.keterangan || ('Dasar SPT: ' + (rec.nomor_spt || '-'))) + '</td></tr>' +
        '</table>' +
        buildTtdHtml(kop, modeTtd, 'Dikeluarkan di', 'Kuasa Pengguna Anggaran (KPA),', tglSuratIndo) +
        '</div>';

      // SPD Belakang (Romawi I s.d. VII muat 1 halaman A4 penuh tanpa meluber)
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
        '<strong>' + esc(kop.nama_kepsek) + '</strong><br>NIP. ' + esc(kop.nip_kepsek) + '</div>' +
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
        '<strong>' + esc(kop.nama_kepsek) + '</strong><br>NIP. ' + esc(kop.nip_kepsek) + '</div></td>' +
        '<td><strong>VI. CATATAN LAIN-LAIN</strong>' +
        '<p style="font-size:8.5pt;text-align:justify;margin:4px 0 8px;">Surat Perjalanan Dinas ini merupakan bukti pertanggungjawaban pelaksanaan tugas kedinasan dan pembebanan anggaran belanja BOSP.</p>' +
        '<strong>VII. PERHATIAN:</strong>' +
        '<p style="font-size:8pt;text-align:justify;margin:3px 0;line-height:1.25;">PPK / KPA yang menerbitkan SPD, pegawai yang melakukan perjalanan dinas, para pejabat yang mengesahkan tanggal berangkat/tiba, serta bendahara pengeluaran bertanggung jawab berdasarkan peraturan-peraturan Keuangan Negara apabila negara menderita rugi akibat kesalahan, kelalaian, dan kealpaannya.</p></td>' +
        '</tr>' +
        '</table>' +
        '</div>';
    });

    var printDoc =
      '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8">' +
      '<title>Cetak SPPD - ' + esc(rec.nomor_spt || 'Draf') + '</title>' +
      '<style>' +
      '@page { size: A4 portrait; margin: 1.4cm 1.8cm 1.4cm 2cm; }' +
      '* { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }' +
      'body { font-family: "Times New Roman", Georgia, serif; font-size: 11pt; line-height: 1.32; color: #000; background: #eef1f5; margin: 0; padding: 0; }' +
      '.page { width: 210mm; min-height: 297mm; padding: 1.4cm 1.8cm 1.4cm 2cm; margin: 10mm auto; background: #fff; box-shadow: 0 2px 12px rgba(0,0,0,0.12); position: relative; }' +
      '@media print { body { background: transparent; } .page { margin: 0; padding: 0; width: 100%; min-height: auto; box-shadow: none; } .page-break { page-break-after: always; break-after: page; } .no-print { display: none !important; } }' +
      '.kop-container { display: flex; align-items: center; position: relative; min-height: 76px; }' +
      '.kop-logo { width: 66px; max-height: 74px; object-fit: contain; position: absolute; left: 0; top: 50%; transform: translateY(-50%); }' +
      '.kop-teks { width: 100%; text-align: center; padding-left: 74px; padding-right: 10px; line-height: 1.2; }' +
      '.kop-b1 { font-size: 13pt; font-weight: bold; margin: 0; text-transform: uppercase; }' +
      '.kop-b2 { font-size: 15.5pt; font-weight: bold; margin: 1px 0; text-transform: uppercase; }' +
      '.kop-alamat { font-size: 9.5pt; font-weight: normal; margin: 1px 0 0; }' +
      '.kop-garis { border: 0; border-top: 2.5px solid #000; border-bottom: 0.9px solid #000; height: 5px; margin: 5px 0 12px; }' +
      '.judul-surat { text-align: center; margin-bottom: 12px; }' +
      '.judul-teks { font-size: 12pt; font-weight: bold; text-decoration: underline; margin: 0; letter-spacing: 0.4px; }' +
      '.judul-nomor { font-size: 11pt; font-weight: bold; margin: 2px 0 0; }' +
      '.memerintahkan { text-align: center; font-weight: bold; margin: 10px 0 8px; font-size: 11pt; letter-spacing: 0.8px; }' +
      'table { border-collapse: collapse; width: 100%; }' +
      '.kv-main td { vertical-align: top; padding: 1.5px 2px; font-size: 10.5pt; font-weight: normal; }' +
      '.kv-lbl { width: 72px; white-space: nowrap; }' +
      '.kv-col { width: 12px; text-align: center; }' +
      '.kv-sub td { vertical-align: top; padding: 1px 2px; font-size: 10.5pt; font-weight: normal; }' +
      '.table-data th, .table-data td { border: 1px solid #000; padding: 3px 5px; font-size: 9.5pt; vertical-align: top; font-weight: normal; }' +
      '.table-data th { font-weight: bold; background: #f1f1ef; text-align: center; }' +
      '.nowrap { white-space: nowrap; }' +
      '.meta-right { display: flex; justify-content: flex-end; margin-bottom: 4px; }' +
      '.meta-right table { width: 265px; font-size: 9.5pt; }' +
      '.meta-right td { vertical-align: top; padding: 1px 2px; }' +
      '.table-spd { border: 1px solid #000; }' +
      '.table-spd td { border: 1px solid #000; padding: 4px 6px; font-size: 9.5pt; vertical-align: top; font-weight: normal; }' +
      '.c-no { width: 28px; text-align: center; font-weight: bold !important; }' +
      '.table-back td { padding: 6px 8px; font-size: 8.8pt; line-height: 1.28; }' +
      '.back-sig { text-align: center; margin-top: 6px; }' +
      '.back-sig-gap { height: 42px; }' +
      '.back-sig-gap-sm { height: 34px; }' +
      '.ttd-wrapper { margin-top: 18px; display: flex; justify-content: flex-end; page-break-inside: avoid; }' +
      '.ttd-box { width: 245px; font-size: 10.5pt; }' +
      '.kv-mini td { font-size: 10.5pt; padding: 0.5px 1px; vertical-align: top; }' +
      '.kv-m-lbl { width: 82px; white-space: nowrap; }' +
      '.kv-m-col { width: 10px; text-align: center; }' +
      '.ttd-jab { margin: 2px 0 0; }' +
      '.ttd-space { height: 58px; position: relative; }' +
      '.ttd-overlay { position: absolute; z-index: 2; pointer-events: none; height: auto; max-width: none; }' +
      '.ttd-nama { margin: 0; font-weight: bold; text-decoration: none; }' +
      '.ttd-nip { margin: 0; font-size: 10pt; font-weight: normal; text-decoration: none; }' +
      '.print-bar { position: fixed; top: 14px; right: 18px; z-index: 99; background: #2D3B6E; color: #fff; padding: 10px 16px; border-radius: 6px; display: flex; align-items: center; gap: 10px; font-family: Inter, sans-serif; font-size: 13px; box-shadow: 0 4px 12px rgba(0,0,0,0.2); }' +
      '.print-btn { background: #1F5E56; color: #fff; border: none; padding: 7px 14px; font-weight: 600; border-radius: 4px; cursor: pointer; }' +
      '</style></head><body>' +
      '<div class="print-bar no-print"><span>Paket SPT + SPD (' + totalPages + ' Halaman A4)</span><button class="print-btn" onclick="window.print()">Cetak Sekarang</button></div>' +
      pagesHtml +
      '</body></html>';

    var win = window.open('', '_blank', 'width=980,height=780');
    if (!win) {
      UI.showToast('Izinkan popup browser untuk membuka jendela Cetak Langsung SPPD.', 'warn');
      return;
    }
    win.document.open();
    win.document.write(printDoc);
    win.document.close();
  }

  /* ==========================================================================
   * RENDER UI UTAMA
   * ======================================================================== */

  function render(container) {
    var curYear = Number(String(state.today || '2026').substring(0, 4)) || 2026;
    var yearSet = { '2026': true, '2027': true };
    yearSet[String(curYear)] = true;
    yearSet[String(curYear + 1)] = true;
    state.items.forEach(function (it) { if (it.tahun) yearSet[String(it.tahun)] = true; });
    var years = Object.keys(yearSet).sort().reverse();

    var q = state.search.toLowerCase();
    var filtered = state.items.filter(function (it) {
      if (state.filterTahun && String(it.tahun) !== state.filterTahun) return false;
      if (state.filterBulan) {
        var m = String(it.tanggal_berangkat || it.tanggal_surat || '').substring(5, 7);
        if (m !== state.filterBulan) return false;
      }
      if (q) {
        var hay = (it.nomor_spt + ' ' + it.maksud_perjalanan + ' ' + it.tempat_tujuan + ' ' + it.daftar_pelaksana_json).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var html = '<div class="stack-lg">';
    html += '<div class="page-header">';
    html += '<div><h1>SPPD Digital</h1><p class="page-desc">Tata letak cetak A4 presisi hasil cangkok SI-SPPD Digital (SPT + SPD Depan 10 poin + SPD Belakang Romawi I–VII). Mendukung Cetak Langsung HTML & arsip PDF Drive.</p></div>';
    html += '<div class="row-actions">';
    html += '<button id="sppd-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang</button>';
    html += '<button id="sppd-add-btn" type="button" class="btn btn-primary">Buat SPPD Baru</button>';
    html += '</div></div>';

    if (state.lastPdf) {
      html += '<div class="inline-alert inline-alert-ok stack-sm">';
      html += '<div><strong>Paket PDF SPPD Terbit:</strong> <span class="mono">' + esc(state.lastPdf.nomor_spt) + '</span> (' + state.lastPdf.jumlah_pelaksana + ' pelaksana, ' + esc(state.lastPdf.mode_ttd) + ')</div>';
      html += '<div class="row-actions">';
      html += '<button id="sppd-last-dl" type="button" class="btn btn-primary btn-sm" data-fid="' + esc(state.lastPdf.file_id_pdf) + '">Unduh PDF (' + esc(state.lastPdf.file_name) + ')</button>';
      if (state.lastPdf.file_url_pdf) {
        html += '<a href="' + esc(state.lastPdf.file_url_pdf) + '" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Buka di Drive</a>';
      }
      html += '</div></div>';
    }

    html += '<section class="card stack-md">';
    html += '<div class="filter-bar">';
    html += '<div class="field"><label for="sppd-f-tahun">Tahun</label><select id="sppd-f-tahun"><option value="">Semua Tahun</option>';
    years.forEach(function (y) {
      html += '<option value="' + y + '"' + (state.filterTahun === y ? ' selected' : '') + '>' + y + '</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label for="sppd-f-bulan">Bulan</label><select id="sppd-f-bulan"><option value="">Semua Bulan</option>';
    BULAN_LIST.forEach(function (b) {
      html += '<option value="' + b[0] + '"' + (state.filterBulan === b[0] ? ' selected' : '') + '>' + b[1] + '</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label for="sppd-search">Cari Pelaksana / Tujuan / Nomor</label><input id="sppd-search" type="search" value="' + esc(state.search) + '" placeholder="Nama pelaksana, tujuan, maksud, nomor SPT..."></div>';
    html += '</div>';

    if (filtered.length === 0) {
      html += '<div class="empty-state"><h3>Belum ada data SPPD</h3><p>Klik Buat SPPD Baru untuk menyusun SPT dan SPD kolektif, mencetak langsung via browser, atau mengarsipkan PDF A4.</p><button id="sppd-empty-add" type="button" class="btn btn-primary">Buat SPPD Baru</button></div>';
    } else {
      html += '<div class="table-wrap"><table class="data-table">';
      html += '<thead><tr><th>Nomor SPT & Tgl</th><th>Tujuan & Maksud Perjalanan</th><th>Pelaksana</th><th>Jadwal / Anggaran</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
      filtered.forEach(function (it) {
        var pList = parsePelaksanaJson(it.daftar_pelaksana_json);
        var pNames = pList.map(function (p) { return p.nama_lengkap; }).join(', ');
        html += '<tr>';
        html += '<td class="mono"><strong>' + esc(it.nomor_spt || '-') + '</strong><div class="field-hint">' + esc(it.tanggal_surat || '-') + '</div></td>';
        html += '<td><strong>' + esc(it.tempat_tujuan || '-') + '</strong><div class="field-hint">' + esc(it.maksud_perjalanan || '') + '</div></td>';
        html += '<td><strong class="tabular">' + (it.jumlah_pelaksana || pList.length) + ' orang</strong><div class="field-hint">' + esc(pNames || '-') + '</div></td>';
        html += '<td class="tabular">' + esc((it.tanggal_berangkat || '-') + ' (' + (it.lama_hari || 1) + ' hr)') + '<div class="field-hint">' + esc(it.sumber_anggaran || '-') + '</div></td>';
        html += '<td>' + statusBadge(it.status) + '</td>';
        html += '<td><div class="table-actions">';
        html += '<button type="button" class="btn btn-secondary btn-sm" data-sppd-print="' + esc(it.id) + '">Cetak Langsung</button>';
        if (it.file_id_pdf) {
          html += '<button type="button" class="btn btn-primary btn-sm" data-sppd-dl="' + esc(it.file_id_pdf) + '">Unduh PDF</button>';
        }
        html += '<button type="button" class="btn btn-secondary btn-sm" data-sppd-edit="' + esc(it.id) + '">Edit</button>';
        html += '<button type="button" class="btn btn-danger btn-sm" data-sppd-del="' + esc(it.id) + '">Hapus</button>';
        html += '</div></td></tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</section>';

    // Modal Buat / Edit SPPD
    html += '<div id="sppd-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="sppd-modal-title" hidden>';
    html += '<div class="modal-dialog modal-dialog-lg">';
    html += '<div class="modal-header"><h2 id="sppd-modal-title">Buat SPPD Baru</h2>';
    html += '<button id="sppd-modal-close" type="button" class="btn btn-ghost icon-btn" aria-label="Tutup modal"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>';
    html += '<form id="sppd-form" class="modal-body stack-md" novalidate>';
    html += '<input id="sp-id" name="id" type="hidden">';

    html += '<div class="form-section-title">1. Penomoran SPT & Jadwal Perjalanan</div>';
    html += '<div class="form-grid-2">';
    html += '<div class="field"><label for="sp-kode">Kode Klasifikasi</label><input id="sp-kode" name="kode_klasifikasi" type="text" value="094"></div>';
    html += '<div class="field"><label for="sp-tgl">Tanggal Surat</label><input id="sp-tgl" name="tanggal_surat" type="date"></div>';
    html += '<div class="field"><label for="sp-nomor">Nomor SPT Otomatis (SMPN.004-SL)</label><input id="sp-nomor" name="nomor_spt" type="text" class="mono"></div>';
    html += '<div class="field"><label for="sp-mode">Mode Pengesahan TTD</label><select id="sp-mode" name="mode_ttd"><option value="TTD_DIGITAL">TTD Digital & Stempel (Kalibrasi Fase 1)</option><option value="TTD_BASAH">TTD Basah (Ruang Kosong)</option></select></div>';
    html += '<div class="field"><label for="sp-berangkat">Tempat Berangkat</label><input id="sp-berangkat" name="tempat_berangkat" type="text" value="Silagalaga"></div>';
    html += '<div class="field"><label for="sp-tujuan">Tempat Tujuan</label><input id="sp-tujuan" name="tempat_tujuan" type="text" placeholder="Contoh: Dinas Pendidikan Kab. Humbang Hasundutan" required></div>';
    html += '<div class="field"><label for="sp-tgl-b">Tanggal Berangkat</label><input id="sp-tgl-b" name="tanggal_berangkat" type="date" required></div>';
    html += '<div class="field"><label for="sp-tgl-k">Tanggal Kembali</label><input id="sp-tgl-k" name="tanggal_kembali" type="date" required></div>';
    html += '<div class="field"><label for="sp-lama">Lama Hari (otomatis)</label><input id="sp-lama" name="lama_hari" type="number" min="1" value="1"></div>';
    html += '<div class="field"><label for="sp-angkut">Alat Angkut</label><input id="sp-angkut" name="alat_angkut" type="text" value="Kendaraan Umum / Darat"></div>';
    html += '<div class="field"><label for="sp-anggaran">Sumber Anggaran</label><select id="sp-anggaran" name="sumber_anggaran"><option value="BOSP Reguler">BOSP Reguler</option><option value="BOS Reguler">BOS Reguler</option><option value="BOS Kinerja">BOS Kinerja</option><option value="Lainnya">Lainnya</option></select></div>';
    html += '<div class="field"><label for="sp-rek">Akun / Kode Rekening (Opsional)</label><input id="sp-rek" name="akun_kode_rekening" type="text" class="mono" placeholder="5.1.02.04.01.0003"></div>';
    html += '</div>';
    html += '<div class="field"><label for="sp-maksud">Maksud Perjalanan Dinas</label><textarea id="sp-maksud" name="maksud_perjalanan" placeholder="Contoh: Mengikuti Rapat Koordinasi BOS dan Verifikasi Dapodik" required></textarea></div>';
    html += '<div class="field"><label for="sp-dasar">Dasar Hukum / Surat Undangan (Opsional)</label><input id="sp-dasar" name="dasar_hukum" type="text" placeholder="Surat Dinas Pendidikan Nomor ..."></div>';
    html += '<div class="field"><label for="sp-catatan">Catatan Tambahan</label><input id="sp-catatan" name="catatan" type="text"></div>';

    html += '<div class="form-section-title">2. Daftar Pelaksana (Master GTK) & Nomor SPD Individual</div>';
    html += '<div class="filter-bar">';
    html += '<div class="field"><label for="sp-pick-gtk">Pilih Pelaksana dari Master GTK</label><select id="sp-pick-gtk"><option value="">-- Pilih GTK untuk Ditambahkan --</option>';
    state.gtkOptions.forEach(function (g) {
      html += '<option value="' + esc(g.id) + '">' + esc(g.nama_lengkap + (g.nip ? ' (NIP ' + g.nip + ')' : '')) + '</option>';
    });
    html += '</select></div>';
    html += '<div><button id="sp-add-pelaksana" type="button" class="btn btn-secondary">Tambah Pelaksana</button></div>';
    html += '</div>';
    html += '<div id="sp-pelaksana-wrap" class="table-wrap"></div>';

    html += '<div id="sp-error" class="inline-alert inline-alert-danger" role="alert" hidden></div>';
    html += '<div class="modal-footer">';
    html += '<button id="sp-cancel" type="button" class="btn btn-secondary">Batal</button>';
    html += '<button id="sp-save-draft" type="button" class="btn btn-secondary">Simpan Draf</button>';
    html += '<button id="sp-direct-print" type="button" class="btn btn-secondary">Cetak Langsung (SPT + SPD)</button>';
    html += '<button id="sp-issue-pdf" type="submit" class="btn btn-primary">Terbitkan & Arsip PDF</button>';
    html += '</div></form></div></div>';

    html += '</div>';
    container.innerHTML = html;
    bindEvents(container);
  }

  function renderPelaksanaTable(container) {
    var wrap = container.querySelector('#sp-pelaksana-wrap');
    if (!wrap) return;
    if (state.formPelaksana.length === 0) {
      wrap.innerHTML = '<div style="padding:14px;" class="field-hint">Belum ada pelaksana ditambahkan. Pilih GTK di atas lalu klik Tambah Pelaksana.</div>';
      return;
    }
    var html = '<table class="data-table"><thead><tr><th>#</th><th>Nama & NIP</th><th>Pangkat / Jabatan</th><th>Nomor SPD Individual</th><th>Aksi</th></tr></thead><tbody>';
    state.formPelaksana.forEach(function (p, idx) {
      html += '<tr>';
      html += '<td class="tabular">' + (idx + 1) + '</td>';
      html += '<td><strong>' + esc(p.nama_lengkap) + '</strong><div class="field-hint mono">' + esc(p.nip || '-') + '</div></td>';
      html += '<td>' + esc(sanitizePangkat(p.pangkat_golongan, p.status_kepegawaian)) + '<div class="field-hint">' + esc(p.jabatan || '-') + '</div></td>';
      html += '<td><input type="text" class="mono" data-pl-spd="' + idx + '" value="' + esc(p.nomor_spd || '') + '" placeholder="Otomatis saat terbit" style="min-width:170px;"></td>';
      html += '<td><button type="button" class="btn btn-danger btn-sm" data-pl-rm="' + idx + '">Hapus</button></td>';
      html += '</tr>';
    });
    html += '</tbody></table>';
    wrap.innerHTML = html;

    wrap.querySelectorAll('[data-pl-spd]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var i = Number(inp.getAttribute('data-pl-spd'));
        if (state.formPelaksana[i]) state.formPelaksana[i].nomor_spd = inp.value;
      });
    });
    wrap.querySelectorAll('[data-pl-rm]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var i = Number(btn.getAttribute('data-pl-rm'));
        state.formPelaksana.splice(i, 1);
        renderPelaksanaTable(container);
      });
    });
  }

  async function downloadPdf(fileId, btn) {
    if (btn) btn.disabled = true;
    try {
      var res = await window.SIM004_API.post('sppd.getPdf', { file_id: fileId });
      if (res && res.data_url) {
        var a = document.createElement('a');
        a.href = res.data_url;
        a.download = res.file_name || 'SPPD.pdf';
        a.click();
      }
    } catch (err) {
      UI.showToast(err.message || 'Gagal mengunduh PDF SPPD.', 'danger');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function bindEvents(container) {
    var modal = container.querySelector('#sppd-modal');
    var form = container.querySelector('#sppd-form');
    var errBox = container.querySelector('#sp-error');
    var titleEl = container.querySelector('#sppd-modal-title');
    var draftBtn = container.querySelector('#sp-save-draft');
    var directPrintBtn = container.querySelector('#sp-direct-print');
    var issueBtn = container.querySelector('#sp-issue-pdf');

    function closeModal() {
      modal.hidden = true;
      form.reset();
      errBox.hidden = true;
      state.formPelaksana = [];
    }

    function openModal(item) {
      form.reset();
      errBox.hidden = true;
      titleEl.textContent = item ? 'Edit SPPD' : 'Buat SPPD Baru';
      if (item) {
        container.querySelector('#sp-id').value = item.id || '';
        container.querySelector('#sp-kode').value = (String(item.nomor_spt || '').split('/')[0]) || '094';
        container.querySelector('#sp-tgl').value = item.tanggal_surat || state.today;
        container.querySelector('#sp-nomor').value = item.nomor_spt || '';
        container.querySelector('#sp-mode').value = item.mode_ttd || 'TTD_DIGITAL';
        container.querySelector('#sp-berangkat').value = item.tempat_berangkat || 'Silagalaga';
        container.querySelector('#sp-tujuan').value = item.tempat_tujuan || '';
        container.querySelector('#sp-tgl-b').value = item.tanggal_berangkat || state.today;
        container.querySelector('#sp-tgl-k').value = item.tanggal_kembali || state.today;
        container.querySelector('#sp-lama').value = item.lama_hari || '1';
        container.querySelector('#sp-angkut').value = item.alat_angkut || 'Kendaraan Umum / Darat';
        container.querySelector('#sp-anggaran').value = item.sumber_anggaran || 'BOSP Reguler';
        container.querySelector('#sp-rek').value = item.akun_kode_rekening || '';
        container.querySelector('#sp-maksud').value = item.maksud_perjalanan || '';
        container.querySelector('#sp-dasar').value = item.dasar_hukum || '';
        container.querySelector('#sp-catatan').value = item.catatan || '';
        state.formPelaksana = parsePelaksanaJson(item.daftar_pelaksana_json);
      } else {
        container.querySelector('#sp-id').value = '';
        container.querySelector('#sp-kode').value = '094';
        container.querySelector('#sp-tgl').value = state.today;
        container.querySelector('#sp-nomor').value = (state.nextSptPreview && state.nextSptPreview.nomor_surat_lengkap) || '';
        container.querySelector('#sp-mode').value = 'TTD_DIGITAL';
        container.querySelector('#sp-berangkat').value = 'Silagalaga';
        container.querySelector('#sp-tgl-b').value = state.today;
        container.querySelector('#sp-tgl-k').value = state.today;
        container.querySelector('#sp-lama').value = '1';
        container.querySelector('#sp-angkut').value = 'Kendaraan Umum / Darat';
        container.querySelector('#sp-anggaran').value = 'BOSP Reguler';
        state.formPelaksana = [];
      }
      renderPelaksanaTable(container);
      modal.hidden = false;
    }

    function collectPayload() {
      return {
        id: container.querySelector('#sp-id').value.trim(),
        kode_klasifikasi: container.querySelector('#sp-kode').value.trim() || '094',
        tanggal_surat: container.querySelector('#sp-tgl').value,
        nomor_spt: container.querySelector('#sp-nomor').value.trim(),
        mode_ttd: container.querySelector('#sp-mode').value,
        tempat_berangkat: container.querySelector('#sp-berangkat').value.trim(),
        tempat_tujuan: container.querySelector('#sp-tujuan').value.trim(),
        tanggal_berangkat: container.querySelector('#sp-tgl-b').value,
        tanggal_kembali: container.querySelector('#sp-tgl-k').value,
        lama_hari: Number(container.querySelector('#sp-lama').value || 1),
        alat_angkut: container.querySelector('#sp-angkut').value.trim(),
        sumber_anggaran: container.querySelector('#sp-anggaran').value,
        akun_kode_rekening: container.querySelector('#sp-rek').value.trim(),
        maksud_perjalanan: container.querySelector('#sp-maksud').value.trim(),
        dasar_hukum: container.querySelector('#sp-dasar').value.trim(),
        catatan: container.querySelector('#sp-catatan').value.trim(),
        pelaksana: state.formPelaksana
      };
    }

    container.querySelector('#sppd-refresh-btn').addEventListener('click', function () { mount(container); });
    container.querySelector('#sppd-add-btn').addEventListener('click', function () { openModal(null); });
    var emptyAdd = container.querySelector('#sppd-empty-add');
    if (emptyAdd) emptyAdd.addEventListener('click', function () { openModal(null); });

    container.querySelector('#sppd-f-tahun').addEventListener('change', function (e) { state.filterTahun = e.target.value; render(container); });
    container.querySelector('#sppd-f-bulan').addEventListener('change', function (e) { state.filterBulan = e.target.value; render(container); });
    var searchEl = container.querySelector('#sppd-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.search = searchEl.value;
        var pos = searchEl.selectionStart;
        render(container);
        var next = container.querySelector('#sppd-search');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }

    var lastDl = container.querySelector('#sppd-last-dl');
    if (lastDl) lastDl.addEventListener('click', function () { downloadPdf(lastDl.getAttribute('data-fid'), lastDl); });

    container.querySelectorAll('[data-sppd-print]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var found = state.items.find(function (x) { return x.id === btn.getAttribute('data-sppd-print'); });
        if (found) openDirectPrintWindow(found);
      });
    });

    container.querySelectorAll('[data-sppd-dl]').forEach(function (btn) {
      btn.addEventListener('click', function () { downloadPdf(btn.getAttribute('data-sppd-dl'), btn); });
    });

    container.querySelectorAll('[data-sppd-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var found = state.items.find(function (x) { return x.id === btn.getAttribute('data-sppd-edit'); });
        if (found) openModal(found);
      });
    });

    container.querySelectorAll('[data-sppd-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        if (!window.confirm('Hapus data SPPD ini?')) return;
        btn.disabled = true;
        try {
          await window.SIM004_API.post('sppd.delete', { id: btn.getAttribute('data-sppd-del') });
          UI.showToast('Data SPPD dihapus.', 'ok');
          mount(container);
        } catch (err) {
          UI.showToast(err.message || 'Gagal menghapus SPPD.', 'danger');
          btn.disabled = false;
        }
      });
    });

    container.querySelector('#sppd-modal-close').addEventListener('click', closeModal);
    container.querySelector('#sp-cancel').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    var tglB = container.querySelector('#sp-tgl-b');
    var tglK = container.querySelector('#sp-tgl-k');
    var lamaEl = container.querySelector('#sp-lama');
    var updateDays = function () { lamaEl.value = String(calcDays(tglB.value, tglK.value)); };
    tglB.addEventListener('change', updateDays);
    tglK.addEventListener('change', updateDays);

    var refreshPreview = async function () {
      if (container.querySelector('#sp-id').value) return;
      try {
        var pr = await window.SIM004_API.post('sppd.previewNomor', {
          kode_klasifikasi: container.querySelector('#sp-kode').value.trim() || '094',
          tanggal_surat: container.querySelector('#sp-tgl').value
        });
        if (pr && pr.nomor_surat_lengkap) {
          container.querySelector('#sp-nomor').value = pr.nomor_surat_lengkap;
        }
      } catch (e) {}
    };
    container.querySelector('#sp-kode').addEventListener('change', refreshPreview);
    container.querySelector('#sp-tgl').addEventListener('change', refreshPreview);

    container.querySelector('#sp-add-pelaksana').addEventListener('click', function () {
      var sel = container.querySelector('#sp-pick-gtk');
      var gid = sel.value;
      if (!gid) return;
      if (state.formPelaksana.some(function (x) { return x.id_gtk === gid; })) {
        UI.showToast('Pelaksana ini sudah ditambahkan.', 'warn');
        return;
      }
      var g = state.gtkOptions.find(function (x) { return x.id === gid; });
      if (!g) return;
      state.formPelaksana.push({
        id_gtk: g.id,
        nama_lengkap: g.nama_lengkap,
        nip: g.nip || '',
        status_kepegawaian: g.status_kepegawaian || '',
        pangkat_golongan: sanitizePangkat(g.pangkat_golongan, g.status_kepegawaian),
        jabatan: g.jenis_ptk || g.jabatan_tugas_tambahan || '',
        nomor_spd: ''
      });
      sel.value = '';
      renderPelaksanaTable(container);
    });

    // Cetak Langsung HTML (SPT + SPD) dari isi form
    directPrintBtn.addEventListener('click', function () {
      var payload = collectPayload();
      if (!payload.maksud_perjalanan || !payload.tempat_tujuan || payload.pelaksana.length === 0) {
        errBox.textContent = 'Maksud perjalanan, tempat tujuan, dan minimal 1 pelaksana wajib diisi sebelum cetak.';
        errBox.hidden = false;
        return;
      }
      errBox.hidden = true;
      openDirectPrintWindow(payload);
    });

    // Simpan Draf
    draftBtn.addEventListener('click', async function () {
      var payload = collectPayload();
      if (!payload.maksud_perjalanan || !payload.tempat_tujuan || payload.pelaksana.length === 0) {
        errBox.textContent = 'Maksud perjalanan, tempat tujuan, dan minimal 1 pelaksana wajib diisi.';
        errBox.hidden = false;
        return;
      }
      errBox.hidden = true;
      draftBtn.disabled = true;
      issueBtn.disabled = true;
      draftBtn.textContent = 'Menyimpan...';
      try {
        await window.SIM004_API.post('sppd.save', payload);
        closeModal();
        UI.showToast('Draf SPPD berhasil disimpan.', 'ok');
        mount(container);
      } catch (err) {
        errBox.textContent = err.message || 'Gagal menyimpan draf SPPD.';
        errBox.hidden = false;
      } finally {
        draftBtn.disabled = false;
        issueBtn.disabled = false;
        draftBtn.textContent = 'Simpan Draf';
      }
    });

    // Terbitkan & Arsip PDF (Google Docs -> Drive privat)
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var payload = collectPayload();
      if (!payload.maksud_perjalanan || !payload.tempat_tujuan || payload.pelaksana.length === 0) {
        errBox.textContent = 'Maksud perjalanan, tempat tujuan, dan minimal 1 pelaksana wajib diisi.';
        errBox.hidden = false;
        return;
      }
      errBox.hidden = true;
      draftBtn.disabled = true;
      issueBtn.disabled = true;
      issueBtn.textContent = 'Menerbitkan PDF (SPT + SPD)...';
      try {
        var res = await window.SIM004_API.post('sppd.generatePdf', payload);
        state.lastPdf = res;
        closeModal();
        UI.showToast('Paket PDF SPPD ' + res.nomor_spt + ' berhasil diterbitkan.', 'ok');
        mount(container);
      } catch (err) {
        errBox.textContent = err.message || 'Gagal menerbitkan paket PDF SPPD.';
        errBox.hidden = false;
      } finally {
        draftBtn.disabled = false;
        issueBtn.disabled = false;
        issueBtn.textContent = 'Terbitkan & Arsip PDF';
      }
    });
  }

  return { mount: mount };
})();
