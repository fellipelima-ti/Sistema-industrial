# Preparação para Comercialização

Este documento lista o que foi preparado e o que fazer antes de vender ou licenciar o sistema.

---

## O que já está pronto

### 1. **Configuração de marca (`config.app.js`)**
- **appName** – Nome do sistema (título da página, tela de login, cabeçalho)
- **companyName** – Nome da empresa (rodapé)
- **version** – Versão (ex.: 1.0.0), exibida no rodapé
- **showDevCredit** – `true`/`false` para exibir “Desenvolvido por…”
- **developerName** – Nome do desenvolvedor
- **supportUrl** – Link de suporte (opcional)
- **description** – Descrição para meta tags (SEO)

Para **white-label** ou revenda: altere apenas `config.app.js` para trocar nome, empresa e versão sem mexer no resto do código.

### 2. **Login (`config.login.js`)**
- Usuário e senha configuráveis.
- **Importante:** em produção, troque o usuário/senha padrão e, se possível, use autenticação real (ex.: Supabase Auth).

### 3. **Rodapé**
- Exibe empresa, versão e crédito do desenvolvedor conforme `config.app.js`.
- Útil para suporte (saber a versão) e para licenciamento.

---

## Checklist antes de comercializar

- [ ] **Alterar `config.app.js`** com nome do cliente ou da sua marca, versão (ex.: 1.0.0) e, se quiser, `supportUrl`.
- [ ] **Alterar `config.login.js`** – não deixar usuário/senha padrão em produção.
- [ ] **Logo** – colocar o arquivo `logo.png` na raiz (cabeçalho) ou ajustar o caminho no HTML.
- [ ] **Supabase** – se usar nuvem, preencher `config.supabase.js` com a URL e a chave do projeto.
- [ ] **Hospedagem** – publicar em HTTPS (ex.: Netlify, Vercel, servidor próprio).
- [ ] **Contrato ou licença** – definir termos de uso, suporte e atualizações.
- [ ] **Backup dos dados** – orientar o cliente sobre exportação (CSV/PDF já existentes) e, se usar Supabase, sobre backup da base.

---

## Para o comprador (cliente final)

1. Acesso por navegador (recomendado Chrome/Edge).
2. Dados salvos no próprio navegador (localStorage) ou na nuvem (Supabase), conforme configuração.
3. Versão do sistema visível no rodapé para suporte.

---

## Contato / suporte

Preencha **supportUrl** em `config.app.js` com o link (site, e-mail ou formulário) para o cliente pedir suporte.
