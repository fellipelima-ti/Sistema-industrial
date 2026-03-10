/**
 * Configuração do Login
 * Usuários e permissões por departamento.
 * modulos: null ou não informado = acesso a todos. Array = só aos módulos listados.
 */
window.LOGIN_CONFIG = {
  usuarios: [
    { usuario: 'admin', senha: 'admin123', modulos: null },
    { usuario: 'operador1', senha: '123', modulos: ['controle-perdas'] }
  ]
};
