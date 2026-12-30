/**
 * Klien API SIM-004 menuju Google Apps Script Web App.
 * Menggunakan Content-Type: text/plain;charset=utf-8 untuk menghindari preflight CORS.
 */
window.SIM004_API = (function () {
  var CFG = window.SIM004_CONFIG;

  function getApiUrl() {
    try {
      var custom = localStorage.getItem(CFG.STORAGE_KEYS.CUSTOM_API_URL);
      if (custom && /^https:\/\/script\.google\.com\//.test(custom)) {
        return custom;
      }
    } catch (e) {}
    return CFG.API_URL;
  }

  function getToken() {
    try {
      return (
        localStorage.getItem(CFG.STORAGE_KEYS.TOKEN) ||
        sessionStorage.getItem(CFG.STORAGE_KEYS.TOKEN) ||
        ''
      );
    } catch (e) {
      return '';
    }
  }

  async function post(action, data, options) {
    var opts = options || {};
    var url = getApiUrl();

    if (!url || url.indexOf('PASTE_DEPLOYMENT_ID_HERE') !== -1) {
      throw new Error(
        'URL Web App Apps Script belum dikonfigurasi. Isi pada frontend/js/config.js atau menu Konfigurasi URL Server API di layar masuk.'
      );
    }

    if (!navigator.onLine) {
      throw new Error('Perangkat sedang offline. Periksa koneksi internet Anda lalu coba lagi.');
    }

    var payload = {
      action: action,
      token: opts.skipAuth ? '' : getToken(),
      data: data || {}
    };

    var response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(payload)
      });
    } catch (networkErr) {
      throw new Error('Gagal terhubung ke server Apps Script. Pastikan URL Web App benar dan akses diatur ke Anyone.');
    }

    var json;
    try {
      json = await response.json();
    } catch (parseErr) {
      throw new Error('Respons server bukan JSON yang valid. Periksa deployment Apps Script Anda.');
    }

    if (!json || json.ok !== true) {
      if (json && json.code === 401 && !opts.skipAuth && window.SIM004_AUTH) {
        window.SIM004_AUTH.handleUnauthorized(json.error);
      }
      var err = new Error((json && json.error) || 'Permintaan ke server gagal diproses.');
      err.code = (json && json.code) || 500;
      throw err;
    }

    return json.data;
  }

  return {
    getApiUrl: getApiUrl,
    getToken: getToken,
    post: post
  };
})();
