(function () {
  'use strict';

  const AUTH_KEY = 'controle-perdas-auth';
  const AUTH_USER_KEY = 'controle-perdas-user';
  const AUTH_MODULES_KEY = 'controle-perdas-modules';
  const cfg = window.LOGIN_CONFIG || {};
  const usuarios = Array.isArray(cfg.usuarios) ? cfg.usuarios : [];

  const loginScreen = document.getElementById('login-screen');
  const mainApp = document.getElementById('main-app');
  const loginForm = document.getElementById('login-form');
  const loginError = document.getElementById('login-error');

  function isLoggedIn() {
    return sessionStorage.getItem(AUTH_KEY) === '1';
  }

  function getLoggedUser() {
    return sessionStorage.getItem(AUTH_USER_KEY) || 'Usuário';
  }

  function getLoggedUserModules() {
    var raw = sessionStorage.getItem(AUTH_MODULES_KEY);
    if (raw === null || raw === '') return null;
    try {
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : null;
    } catch (e) { return null; }
  }

  function updateHeaderUser() {
    var el = document.getElementById('header-user-name');
    if (el) el.textContent = getLoggedUser();
  }

  function showApp() {
    if (loginScreen) loginScreen.classList.add('hidden');
    if (mainApp) mainApp.classList.remove('hidden');
    updateHeaderUser();
    if (typeof window.applyMenuPermissions === 'function') window.applyMenuPermissions();
  }

  function showLogin() {
    if (loginScreen) loginScreen.classList.remove('hidden');
    if (mainApp) mainApp.classList.add('hidden');
  }

  function setError(msg) {
    if (loginError) {
      loginError.textContent = msg || '';
      loginError.classList.toggle('visible', !!msg);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const user = (document.getElementById('login-user')?.value?.trim() || '').toLowerCase();
    const pass = document.getElementById('login-password')?.value || '';

    var found = null;
    if (usuarios.length) {
      found = usuarios.find(function (u) {
        return (u.usuario || '').trim().toLowerCase() === user && (u.senha || '') === pass;
      });
    } else {
      var u = (cfg.usuario || 'admin').trim().toLowerCase();
      var p = cfg.senha || 'admin123';
      if (u === user && p === pass) found = { usuario: cfg.usuario || 'admin', modulos: null };
    }
    if (found) {
      sessionStorage.setItem(AUTH_KEY, '1');
      sessionStorage.setItem(AUTH_USER_KEY, (found.usuario || user).trim());
      sessionStorage.setItem(AUTH_MODULES_KEY, found.modulos == null ? '' : JSON.stringify(found.modulos));
      showApp();
    } else {
      setError('Usuário ou senha incorretos.');
    }
  }

  function logout() {
    sessionStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem(AUTH_USER_KEY);
    sessionStorage.removeItem(AUTH_MODULES_KEY);
    showLogin();
  }

  window.getLoggedUser = getLoggedUser;
  window.getLoggedUserModules = getLoggedUserModules;

  if (loginForm) {
    loginForm.addEventListener('submit', handleSubmit);
  }

  document.getElementById('btn-logout')?.addEventListener('click', logout);

  if (isLoggedIn()) {
    showApp();
  } else {
    showLogin();
  }
})();
