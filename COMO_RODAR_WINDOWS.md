# Como Rodar o Ateliê Sagrado ERP no Windows

## ⚠️ Por que ocorre "Tela Branca" ao dar duplo clique no index.html?
Todos os navegadores modernos no Windows (Google Chrome, Microsoft Edge, Firefox, Brave) bloqueiam scripts do tipo módulo (`<script type="module">`) quando executados pelo protocolo de arquivo local (`file:///C:/.../dist/index.html`) devido à política de segurança **CORS** do navegador. 

Aplicações modernas em React (seja com Vite, Next.js ou Create-React-App) necessitam ser servidas por um servidor HTTP local (`http://localhost:3000`).

---

## 🚀 Método 1: Acesso com 1 Duplo Clique (Recomendado no Windows)
Na pasta do projeto, você encontrará o arquivo executável:
- **`iniciar-windows.bat`**

Basta dar **duplo clique** nele:
1. Ele verifica se o Node.js está instalado.
2. Instala as dependências se for a primeira vez.
3. Inicia o servidor local.
4. **Abre automaticamente** o seu navegador em `http://localhost:3000`.

---

## 🛠️ Método 2: Via Terminal (Prompt de Comando ou PowerShell)
Abra a pasta do projeto no Terminal e execute:

```bash
# 1. Instalar dependências (apenas na 1ª vez)
npm install

# 2. Iniciar em modo desenvolvimento
npm run dev
```

Abra o seu navegador e acesse:
👉 **`http://localhost:3000`**

---

## 📦 Modo Produção (Compilar e Rodar)
Para testar a versão final compilada:
- Dê duplo clique em **`abrir-producao.bat`**
- Ou execute no terminal:
  ```bash
  npm run build
  npm run start
  ```

---

## 🔑 Credenciais Padrão de Acesso:
- **E-mail:** `admin@atelie.com`
- **Senha:** `301310Lr`
- Ou utilize o botão **"Acesso Rápido ao Sistema (1-Clique)"** direto na tela de login.
