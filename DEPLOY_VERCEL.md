# Deploy no Vercel

## Opção 1: Pelo site (recomendado)

1. Acesse [vercel.com](https://vercel.com) e faça login (GitHub, GitLab ou e-mail).
2. Clique em **Add New** → **Project**.
3. **Import Git Repository**: conecte seu repositório (GitHub/GitLab/Bitbucket) ou faça upload do projeto.
4. Na configuração do projeto:
   - **Framework Preset**: deixe **Other** (ou None).
   - **Build Command**: deixe em branco.
   - **Output Directory**: coloque `.` (ponto).
   - **Install Command**: deixe em branco.
5. Clique em **Deploy**.
6. Quando terminar, você recebe um link do tipo `seu-projeto.vercel.app`.

O arquivo **vercel.json** na raiz já deixa o projeto configurado para site estático; em muitos casos a Vercel usa essas opções automaticamente.

---

## Opção 2: Pela linha de comando

1. Instale a CLI: `npm i -g vercel`.
2. Na pasta do projeto (onde está o `index.html`), rode:
   ```bash
   vercel
   ```
3. Siga as perguntas (login, nome do projeto, etc.).
4. Para publicar em produção:
   ```bash
   vercel --prod
   ```

---

## Depois do deploy

- **HTTPS**: a Vercel já usa HTTPS.
- **Domínio próprio**: em **Project** → **Settings** → **Domains** você pode adicionar seu domínio.
- **Variáveis de ambiente**: se no futuro usar variáveis (ex.: chave Supabase), configure em **Settings** → **Environment Variables**.
- **Arquivos sensíveis**: não suba `config.login.js` ou `config.supabase.js` com senhas reais no Git. Use variáveis de ambiente ou preencha esses arquivos só no build/deploy (por exemplo, com um script que lê env e gera o config).

---

## Observação

Os arquivos **config.login.js** e **config.supabase.js** contêm dados sensíveis. Se o repositório for público:

- Use **Environment Variables** na Vercel e um build que gere esses arquivos a partir delas, ou
- Mantenha o repositório **privado** e não exponha senhas em commits.
