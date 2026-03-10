# Configurar Banco de Dados (Supabase)

## Passo 1: Criar conta no Supabase

1. Acesse [supabase.com](https://supabase.com)
2. Clique em **Start your project** e crie uma conta gratuita

## Passo 2: Criar projeto

1. Clique em **New Project**
2. Escolha um nome e senha do banco
3. Aguarde o projeto ser criado

## Passo 3: Executar o script SQL

1. No painel do Supabase, vá em **SQL Editor**
2. Clique em **New query**
3. Abra o arquivo `supabase-setup.sql` neste projeto
4. Copie todo o conteúdo e cole no editor
5. Clique em **Run**

## Passo 4: Copiar URL e chave

1. Vá em **Settings** (ícone de engrenagem)
2. Clique em **API**
3. Copie:
   - **Project URL**
   - **anon public** (em Project API keys)

## Passo 5: Configurar o app

1. Abra o arquivo `config.supabase.js`
2. Substitua `SUA_URL_AQUI` pela Project URL
3. Substitua `SUA_ANON_KEY_AQUI` pela chave anon public

Pronto! Ao salvar ou carregar, os dados serão armazenados na nuvem.

**Observação:** Se o Supabase não estiver configurado, o app continua funcionando usando o armazenamento local do navegador (localStorage).
