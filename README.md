# 🧪 Solana Lab - Custodial DCA Bot

**Solana Lab** is a full-stack automation tool for Dollar-Cost Averaging (DCA) strategies on the Solana blockchain. It features a custodial execution model that prioritizes security and ease of use, removing the need to share private keys directly with the application interface.

---

## 🚀 Key Features

- **🛡️ Custodial Flow**: Users deposit funds into a secure bot wallet for execution. Keys are never stored in the browser.
- **⚡ Jupiter Integration**: Powered by Jupiter SDK for optimal routing and minimal slippage.
- **📊 Interactive Dashboard**: Real-time monitoring of active schedules and historical trade performance.
- **🔐 Secure Encryption**: Bot private keys are stored encrypted at rest using AES-256-CBC with a master salt.
- **💸 Native Refunds**: Automatically calculates and refunds remaining unspent funds upon schedule cancellation.
- **🧪 Devnet Support**: Pre-configured for Devnet testing with built-in airdrop helpers.

---

## 🛠️ Technology Stack

| Component | Technology |
| :--- | :--- |
| **Frontend** | React, Vite, TailwindCSS, Lucide Icons |
| **Backend** | Node.js, Express, Prisma ORM |
| **Database** | PostgreSQL |
| **Blockchain** | @solana/web3.js, @jup-ag/dca-sdk |

---

## 🏁 Getting Started

### 1. Prerequisites
- Node.js (v18+)
- PostgreSQL instance
- A Solana wallet (Phantom, etc.)

### 2. Installation
```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd solana-frontend && npm install
```

### 3. Environment Setup
Create a `.env` file in the root based on `.env.example`:
```env
NETWORK=mainnet-beta
RPC_URL=your_rpc_url
DATABASE_URL=postgresql://user:password@localhost:5432/solana
ENCRYPTION_KEY=your_secure_32_char_key
```

### 4. Database Initialization
```bash
npx prisma migrate dev --name init
```

### 5. Start Development
```bash
# In the root (starts the backend and scheduler)
npm run dev

# In a new terminal (starts the frontend)
cd solana-frontend && npm run dev
```

---

## 🔒 Security
- **No Shared Keys**: Users authorize a deposit transaction; they do not provide their private keys to the app.
- **Encrypted Bot Wallet**: The bot's execution key is encrypted. Use `npm run encrypt-key <KEY>` to generate the safe string for your database.
- **Isolation**: Each user's DCA is tracked via their public key and unique schedule IDs.

---

## 📄 License
This project is for educational purposes (Solana Lab) and is licensed under the ISC License.

---
*Created as part of an Advanced Agentic Coding session.*
