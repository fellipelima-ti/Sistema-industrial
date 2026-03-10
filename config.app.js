/**
 * Configuração da aplicação – comercialização e marca
 * Altere para rebranding ou white-label.
 */
window.APP_CONFIG = {
  /** Nome do sistema (login, título da página, cabeçalho) */
  appName: 'Setor Leite em Pó',
  /** Nome da empresa (opcional, ex.: rodapé ou "Sistema X por Empresa") */
  companyName: 'Alvoar Lácteos',
  /** Versão do sistema (ex.: 1.0.0) – exibida no rodapé */
  version: '1.0.0',
  /** Exibir crédito do desenvolvedor no rodapé (true/false) */
  showDevCredit: true,
  /** Nome do desenvolvedor (quando showDevCredit = true) */
  developerName: 'Fellipe Lima',
  /** URL de suporte ou contato (opcional) */
  supportUrl: '',
  /** Descrição para meta tags (SEO) */
  description: 'Sistema de fechamento e acompanhamento do setor leite em pó.'
};

(function () {
  'use strict';
  var c = window.APP_CONFIG || {};
  function apply() {
    if (c.appName) document.title = c.appName;
    if (c.description) {
      var meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute('content', c.description);
    }
    if (c.appName) {
      var loginTitle = document.getElementById('app-name-login');
      if (loginTitle) loginTitle.textContent = c.appName;
      var headerTitle = document.getElementById('app-name-header');
      if (headerTitle) headerTitle.textContent = (c.appName || '').toUpperCase();
    }
    var footer = document.getElementById('app-footer');
    if (footer) {
      var parts = [];
      if (c.companyName) parts.push('© ' + new Date().getFullYear() + ' ' + c.companyName);
      if (c.version) parts.push('v' + c.version);
      if (c.showDevCredit && c.developerName) parts.push('Desenvolvido por ' + c.developerName);
      footer.innerHTML = parts.join(' · ');
      if (c.supportUrl) {
        var a = document.createElement('a');
        a.href = c.supportUrl;
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = ' Suporte';
        a.style.marginLeft = '0.5rem';
        footer.appendChild(a);
      }
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply);
  } else {
    apply();
  }
})();
