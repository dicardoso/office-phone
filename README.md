# 📞 Office Phone (Gartic Phone Clone)

Uma versão premium e de código aberto do famoso jogo Gartic Phone, projetada especificamente para diversão em rede local com colegas de trabalho.

## 🚀 Como Rodar Localmente

### Pré-requisitos
- **Node.js 20+** (Recomendado)
- **npm** ou **yarn**

### Passo a Passo
1. Instale as dependências:
   ```bash
   npm install
   ```
2. Inicie o servidor em modo de desenvolvimento:
   ```bash
   npm run dev
   ```
3. O jogo estará disponível em `http://localhost:3000`.

---

## 🏢 Jogando na Rede Local (Office)

Para que seus colegas acessem o jogo na mesma rede Wi-Fi/Ethernet:

1. **Descubra seu IP Local**:
   - No Windows: Abra o terminal e digite `ipconfig`. Procure por `Endereço IPv4` (ex: `192.168.1.15`).
   - No Mac/Linux: Digite `ifconfig` ou `ip addr`.
2. **Compartilhe o Link**:
   - Envie o link `http://SEU_IP:3000` para seus colegas.
3. **Dica**: Certifique-se de que seu Firewall permite conexões de entrada na porta 3000.

---

## 🐳 Rodando com Docker

Se preferir usar Docker para uma instalação limpa:

1. Suba o container:
   ```bash
   docker-compose up -d --build
   ```
2. O jogo rodará na porta `3000`.

---

## 🛡️ Segurança e Boas Práticas
- **Sanitização de Inputs**: Todas as entradas de texto são tratadas.
- **Validations**: A lógica de turns é validada no servidor para evitar "pulo de fase" por clientes maliciosos.
- **No Accounts**: O jogo não armazena dados pessoais; apenas apelidos temporários para a sessão.

## 🎨 Tecnologias
- **Next.js 14** (App Router)
- **Socket.io** (Comunicação em tempo real)
- **Vanilla CSS Modules** (Design Premium & Moderno)
- **TypeScript** (Segurança de Código)

---
Criado com ❤️ para o time!
