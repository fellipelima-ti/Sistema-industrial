(function () {
  'use strict';
  var menu = document.getElementById('dept-menu');
  var sections = document.querySelectorAll('.module-section');
  var breadcrumb = document.getElementById('header-breadcrumb');
  var breadcrumbCurrent = document.getElementById('breadcrumb-current');
  var breadcrumbMenu = document.getElementById('breadcrumb-menu');

  var MODULE_NAMES = {
    'controle-perdas': 'Fechamento Fracionado',
    'secagem': 'Secagem',
    'sobrepeso': 'Sobrepeso',
    'quadro-sintetico': 'Quadro Sintético',
    'lactose': 'Lactose',
    'envase-condensado': 'Envase / Condensado',
    'leite-po': 'Leite em Pó',
    'producao-operador': 'Produção por Operador',
    'perdas-embalagens': 'Perdas Embalagens',
    'leite-po-lca': 'Leite Pó / LCA',
    'condensado': 'Condensado'
  };

  function updateBreadcrumb(moduleId) {
    if (!breadcrumb || !breadcrumbCurrent) return;
    if (!moduleId) {
      breadcrumb.classList.add('hidden');
      return;
    }
    breadcrumbCurrent.textContent = MODULE_NAMES[moduleId] || moduleId;
    breadcrumb.classList.remove('hidden');
  }

  function applyMenuPermissions() {
    var allowed = typeof window.getLoggedUserModules === 'function' ? window.getLoggedUserModules() : null;
    var cards = menu ? menu.querySelectorAll('.dept-card') : [];
    for (var i = 0; i < cards.length; i++) {
      var mod = cards[i].getAttribute('data-module');
      var show = allowed == null || (Array.isArray(allowed) && allowed.indexOf(mod) !== -1);
      cards[i].style.display = show ? '' : 'none';
    }
  }

  function showMenu() {
    if (menu) menu.classList.remove('hidden');
    for (var i = 0; i < sections.length; i++) sections[i].classList.add('hidden');
    updateBreadcrumb(null);
  }

  function showModule(moduleId) {
    if (menu) menu.classList.add('hidden');
    for (var i = 0; i < sections.length; i++) {
      sections[i].classList.toggle('hidden', sections[i].id !== 'module-' + moduleId);
    }
    updateBreadcrumb(moduleId);
  }

  if (menu) {
    menu.addEventListener('click', function (e) {
      var card = e.target.closest ? e.target.closest('.dept-card') : null;
      if (!card || !card.getAttribute('data-module')) return;
      showModule(card.getAttribute('data-module'));
    });
  }

  if (breadcrumbMenu) {
    breadcrumbMenu.addEventListener('click', function (e) {
      e.preventDefault();
      showMenu();
    });
  }

  var btnVoltar = document.getElementById('btn-voltar-menu');
  if (btnVoltar) btnVoltar.addEventListener('click', showMenu);
  var backBtns = document.querySelectorAll('.btn-back');
  for (var j = 0; j < backBtns.length; j++) backBtns[j].addEventListener('click', showMenu);

  window.applyMenuPermissions = applyMenuPermissions;
  if (typeof window.getLoggedUserModules === 'function') {
    applyMenuPermissions();
  }
})();
