/**
 * Pengelola sesi login 3 akun / 2 peran (kepsek, tu1, tu2) di browser.
 */
window.SIM004_AUTH = (function () {
  var CFG = window.SIM004_CONFIG;
  var currentUser = null;
  var publicConfig = {};

  function getStorage(remember) {
    return remember ? localStorage : sessionStorage;
  }

  function saveSession(loginData, remember) {
    var store = getStorage(remember);
    var other = remember ? sessionStorage : localStorage;

    other.removeItem(CFG.STORAGE_KEYS.TOKEN);
    other.removeItem(CFG.STORAGE_KEYS.USER);
    other.removeItem(CFG.STORAGE_KEYS.EXPIRES);

    store.setItem(CFG.STORAGE_KEYS.TOKEN, loginData.token);
    store.setItem(CFG.STORAGE_KEYS.USER, JSON.stringify(loginData.user));
    store.setItem(CFG.STORAGE_KEYS.EXPIRES, String(loginData.expiresAt));
    localStorage.setItem(CFG.STORAGE_KEYS.REMEMBER, remember ? '1' : '0');

    currentUser = loginData.user;
    publicConfig = loginData.publicConfig || {};
  }

  function clearSession() {
    [localStorage, sessionStorage].forEach(function (store) {
      store.removeItem(CFG.STORAGE_KEYS.TOKEN);
      store.removeItem(CFG.STORAGE_KEYS.USER);
      store.removeItem(CFG.STORAGE_KEYS.EXPIRES);
    });
    currentUser = null;
  }

  function loadStoredUser() {
    try {
      var raw =
        localStorage.getItem(CFG.STORAGE_KEYS.USER) ||
        sessionStorage.getItem(CFG.STORAGE_KEYS.USER);
      var exp = Number(
        localStorage.getItem(CFG.STORAGE_KEYS.EXPIRES) ||
        sessionStorage.getItem(CFG.STORAGE_KEYS.EXPIRES) ||
        0
      );
      if (!raw || !exp || Date.now() > exp) {
        return null;
      }
      currentUser = JSON.parse(raw);
      return currentUser;
    } catch (e) {
      return null;
    }
  }

  async function login(username, password, rememberDevice) {
    var res = await window.SIM004_API.post(
      'auth.login',
      {
        username: username,
        password: password,
        rememberDevice: Boolean(rememberDevice)
      },
      { skipAuth: true }
    );
    saveSession(res, Boolean(rememberDevice));
    return res;
  }

  async function verifySession() {
    var token = window.SIM004_API.getToken();
    if (!token) return null;

    var stored = loadStoredUser();
    if (!stored) {
      clearSession();
      return null;
    }

    if (!navigator.onLine) {
      return stored;
    }

    var res = await window.SIM004_API.post('auth.verify', {});
    currentUser = res.user;
    publicConfig = res.publicConfig || {};
    return currentUser;
  }

  async function logout() {
    try {
      if (window.SIM004_API.getToken() && navigator.onLine) {
        await window.SIM004_API.post('auth.logout', {});
      }
    } catch (e) {
      // Abaikan kegagalan jaringan saat logout
    }
    clearSession();
    if (window.SIM004_APP) {
      window.SIM004_APP.showLoginScreen();
    }
  }

  function handleUnauthorized(message) {
    clearSession();
    if (window.SIM004_APP) {
      window.SIM004_APP.showLoginScreen(message || 'Sesi Anda telah berakhir. Silakan masuk kembali.');
    }
  }

  function getUser() {
    return currentUser;
  }

  function getPublicConfig() {
    return publicConfig;
  }

  function setPublicConfig(cfg) {
    publicConfig = cfg || {};
  }

  return {
    login: login,
    verifySession: verifySession,
    logout: logout,
    clearSession: clearSession,
    handleUnauthorized: handleUnauthorized,
    getUser: getUser,
    getPublicConfig: getPublicConfig,
    setPublicConfig: setPublicConfig
  };
})();
