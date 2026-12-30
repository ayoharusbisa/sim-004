/**
 * Modul Manajemen Pengguna SIM-004 (Khusus peran kepsek).
 * Menampilkan daftar akun pengguna dan tombol Reset Password per akun.
 */
window.SIM004_USERS = (function () {
  var UI = window.SIM004_UI;

  function renderSkeleton(container) {
    container.innerHTML =
      '<div class="form-container stack-lg">' +
      '<div class="skeleton" style="width:230px;height:32px;"></div>' +
      '<div class="card stack-md">' +
      '<div class="skeleton" style="width:180px;height:20px;"></div>' +
      '<div class="skeleton" style="width:100%;height:140px;"></div>' +
      '</div></div>';
  }

  async function mount(container, user, onOpenChangeOwnPassword) {
    if (!user || user.peran !== 'kepsek') {
      container.innerHTML =
        '<div class="empty-state" role="alert">' +
        '<h3>Akses Dibatasi</h3>' +
        '<p>Halaman Manajemen Pengguna hanya dapat diakses oleh Kepala Sekolah (kepsek).</p>' +
        '</div>';
      return;
    }

    renderSkeleton(container);

    try {
      var res = await window.SIM004_API.post('users.list', {});
      var users = (res && res.users) || [];
      renderUsers(container, user, users, onOpenChangeOwnPassword);
    } catch (err) {
      var errState = UI.renderErrorState(
        'Gagal Memuat Daftar Pengguna',
        err.message || 'Tidak dapat membaca data akun dari server.',
        function () { mount(container, user, onOpenChangeOwnPassword); }
      );
      container.innerHTML = errState.html;
      errState.bind(container);
    }
  }

  function renderUsers(container, currentUser, users, onOpenChangeOwnPassword) {
    var html = '<div class="form-container stack-lg">';

    html += '<div class="page-header">';
    html += '<div>';
    html += '<h1>Manajemen Pengguna</h1>';
    html += '<p class="page-desc">Kelola kata sandi sementara akun staf TU tanpa memerlukan email atau OTP.</p>';
    html += '</div>';
    html += '<div class="row-actions">';
    html += '<button id="users-refresh-btn" type="button" class="btn btn-secondary">Muat Ulang Daftar</button>';
    html += '</div>';
    html += '</div>';

    if (users.length === 0) {
      html += '<div class="empty-state">';
      html += '<h3>Belum ada akun pengguna</h3>';
      html += '<p>Jalankan setupDatabase() di Google Apps Script untuk membuat akun bawaan kepsek, tu1, dan tu2.</p>';
      html += '</div>';
    } else {
      html += '<section class="card stack-md">';
      html += '<div class="card-header"><h2>Daftar Akun Terdaftar</h2><span class="status-pill status-ok">' + UI.escapeHtml(String(users.length)) + ' Akun</span></div>';

      // Tabel Desktop
      html += '<div class="table-wrap user-table-desktop"><table class="data-table">';
      html += '<thead><tr><th>Username</th><th>Nama Lengkap</th><th>Peran</th><th>Status</th><th>Login Terakhir (WIB)</th><th>Aksi</th></tr></thead>';
      html += '<tbody>';
      users.forEach(function (item) {
        var isSelf = item.username === currentUser.username;
        var statusBadge = item.status_aktif
          ? '<span class="status-pill status-ok">Aktif</span>'
          : '<span class="status-pill status-warn">Nonaktif</span>';

        html += '<tr>';
        html += '<td class="mono"><strong>' + UI.escapeHtml(item.username) + '</strong></td>';
        html += '<td>' + UI.escapeHtml(item.nama_lengkap) + '</td>';
        html += '<td>' + UI.escapeHtml(item.peran) + '</td>';
        html += '<td>' + statusBadge + '</td>';
        html += '<td class="tabular">' + UI.escapeHtml(item.terakhir_login || '-') + '</td>';
        html += '<td>';
        if (isSelf) {
          html += '<button type="button" class="btn btn-ghost btn-sm" data-change-own-pw="1">Ganti Password</button>';
        } else {
          html += '<button type="button" class="btn btn-secondary btn-sm" data-reset-username="' +
            UI.escapeHtml(item.username) + '" data-reset-nama="' +
            UI.escapeHtml(item.nama_lengkap) + '">Reset Password</button>';
        }
        html += '</td>';
        html += '</tr>';
      });
      html += '</tbody></table></div>';

      // Kartu Mobile (<= 768px)
      html += '<div class="user-card-list">';
      users.forEach(function (item) {
        var isSelf = item.username === currentUser.username;
        var statusBadge = item.status_aktif
          ? '<span class="status-pill status-ok">Aktif</span>'
          : '<span class="status-pill status-warn">Nonaktif</span>';

        html += '<div class="user-mobile-card">';
        html += '<div class="user-mobile-head">';
        html += '<div><div class="mono"><strong>' + UI.escapeHtml(item.username) + '</strong></div>';
        html += '<div>' + UI.escapeHtml(item.nama_lengkap) + '</div></div>';
        html += statusBadge;
        html += '</div>';
        html += '<div class="user-mobile-meta">';
        html += '<span>Peran: <strong>' + UI.escapeHtml(item.peran) + '</strong></span>';
        html += '<span>Login terakhir: ' + UI.escapeHtml(item.terakhir_login || '-') + '</span>';
        html += '</div>';
        if (isSelf) {
          html += '<button type="button" class="btn btn-secondary btn-full" data-change-own-pw="1">Ganti Password Akun Ini</button>';
        } else {
          html += '<button type="button" class="btn btn-secondary btn-full" data-reset-username="' +
            UI.escapeHtml(item.username) + '" data-reset-nama="' +
            UI.escapeHtml(item.nama_lengkap) + '">Reset Password</button>';
        }
        html += '</div>';
      });
      html += '</div>';

      html += '</section>';
    }

    html += '<section class="card stack-sm">';
    html += '<h3>Catatan Pemulihan Kepala Sekolah</h3>';
    html += '<p class="text-secondary">Jika akun Kepala Sekolah lupa kata sandi, buka editor Google Apps Script dan jalankan fungsi darurat <code>resetKepsekPasswordManual_()</code> pada berkas <code>backend/Auth.gs</code>.</p>';
    html += '</section>';

    // Modal Reset Password User Lain
    html += '<div id="admin-reset-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="admin-reset-title" hidden>';
    html += '<div class="modal-dialog">';
    html += '<div class="modal-header">';
    html += '<h2 id="admin-reset-title">Reset Password Pengguna</h2>';
    html += '<button id="admin-reset-close" type="button" class="btn btn-ghost icon-btn" aria-label="Tutup modal">';
    html += '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>';
    html += '</button></div>';
    html += '<form id="admin-reset-form" class="modal-body stack-md" novalidate>';
    html += '<p id="admin-reset-target-desc" class="text-secondary"></p>';
    html += '<input id="admin-reset-username" type="hidden">';
    html += '<div class="field">';
    html += '<label for="admin-reset-new-pw">Kata Sandi Sementara Baru (minimal 6 karakter)</label>';
    html += '<input id="admin-reset-new-pw" type="password" autocomplete="new-password" minlength="6" placeholder="Minimal 6 karakter" required>';
    html += '</div>';
    html += '<div class="field">';
    html += '<label for="admin-reset-confirm-pw">Ulangi Kata Sandi Sementara</label>';
    html += '<input id="admin-reset-confirm-pw" type="password" autocomplete="new-password" minlength="6" placeholder="Ketik ulang kata sandi sementara" required>';
    html += '</div>';
    html += '<p class="field-hint">Sampaikan kata sandi sementara ini secara langsung kepada pengguna terkait, lalu anjurkan segera menggantinya melalui menu Ganti Password.</p>';
    html += '<div id="admin-reset-error" class="inline-alert inline-alert-danger" role="alert" hidden></div>';
    html += '<div class="modal-footer">';
    html += '<button id="admin-reset-cancel" type="button" class="btn btn-secondary">Batal</button>';
    html += '<button id="admin-reset-submit" type="submit" class="btn btn-primary">Simpan Password Sementara</button>';
    html += '</div>';
    html += '</form></div></div>';

    html += '</div>';
    container.innerHTML = html;

    bindEvents(container, currentUser, onOpenChangeOwnPassword);
  }

  function bindEvents(container, currentUser, onOpenChangeOwnPassword) {
    var refreshBtn = container.querySelector('#users-refresh-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', function () {
        mount(container, currentUser, onOpenChangeOwnPassword);
      });
    }

    container.querySelectorAll('[data-change-own-pw]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (typeof onOpenChangeOwnPassword === 'function') {
          onOpenChangeOwnPassword();
        }
      });
    });

    var modal = container.querySelector('#admin-reset-modal');
    var form = container.querySelector('#admin-reset-form');
    var targetDesc = container.querySelector('#admin-reset-target-desc');
    var targetInput = container.querySelector('#admin-reset-username');
    var newPwInput = container.querySelector('#admin-reset-new-pw');
    var confirmPwInput = container.querySelector('#admin-reset-confirm-pw');
    var errBox = container.querySelector('#admin-reset-error');
    var submitBtn = container.querySelector('#admin-reset-submit');

    function closeModal() {
      if (modal) modal.hidden = true;
      if (form) form.reset();
      if (errBox) errBox.hidden = true;
    }

    container.querySelectorAll('[data-reset-username]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var uname = btn.getAttribute('data-reset-username');
        var nama = btn.getAttribute('data-reset-nama') || uname;
        if (!modal) return;
        targetInput.value = uname;
        targetDesc.innerHTML = 'Tetapkan kata sandi sementara untuk akun <strong>' +
          UI.escapeHtml(uname) + '</strong> (' + UI.escapeHtml(nama) + ').';
        newPwInput.value = '';
        confirmPwInput.value = '';
        errBox.hidden = true;
        modal.hidden = false;
        newPwInput.focus();
      });
    });

    var closeBtn = container.querySelector('#admin-reset-close');
    var cancelBtn = container.querySelector('#admin-reset-cancel');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeModal();
      });
    }

    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        var targetUsername = targetInput.value.trim();
        var newPassword = newPwInput.value;
        var confirmPassword = confirmPwInput.value;

        if (!newPassword || newPassword.length < 6) {
          errBox.textContent = 'Kata sandi sementara minimal 6 karakter.';
          errBox.hidden = false;
          return;
        }
        if (newPassword !== confirmPassword) {
          errBox.textContent = 'Konfirmasi kata sandi sementara tidak cocok.';
          errBox.hidden = false;
          return;
        }

        errBox.hidden = true;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Menyimpan...';

        try {
          await window.SIM004_API.post('users.adminResetPassword', {
            targetUsername: targetUsername,
            newPassword: newPassword
          });
          closeModal();
          UI.showToast('Kata sandi sementara untuk akun ' + targetUsername + ' berhasil disimpan.', 'ok');
        } catch (err) {
          errBox.textContent = err.message || 'Gagal mereset kata sandi pengguna.';
          errBox.hidden = false;
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Simpan Password Sementara';
        }
      });
    }
  }

  return {
    mount: mount
  };
})();
