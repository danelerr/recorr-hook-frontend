# RecorrHook Frontend

> FX Corridor Dashboard for Uniswap V4  
> Async intents + CoW matching + Dynamic fees for stablecoin corridors

[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Wagmi v2](https://img.shields.io/badge/Wagmi-v2-black)](https://wagmi.sh/)
[![Deployed on Sepolia](https://img.shields.io/badge/Deployed-Sepolia-blue)](https://sepolia.etherscan.io/address/0xfD2984eFe82c1291BAeec241A7D47ef0b87F80c0)

## Hookathon Submission - Uniswap Hook Incubator V7

**Project Name:** RecorrHook Frontend  
**Category:** Cross-Border Remittances & CoW Optimization  
**Submission Date:** December 11, 2025  
**Author:** Daniel ([@danelerr](https://github.com/danelerr))

### Links

- **Live Demo:** [https://recorr-hook-frontend-8izgn4oqf-danelerrs-projects.vercel.app](https://recorr-hook-frontend.vercel.app/)
- **Video Demo:** [https://youtu.be/BelSjPyDTxk](https://youtu.be/BelSjPyDTxk)
- **Smart Contracts:** [github.com/danelerr/recorr-hook](https://github.com/danelerr/recorr-hook)
- **Frontend Demo:** [github.com/danelerr/recorr-hook-frontend](https://github.com/danelerr/recorr-hook-frontend)
- **Pitch Deck:** [View on Canva](https://www.canva.com/design/DAG63IzsR5s/En0mDD2VR4ujJvvsEc_7EQ/view?utm_content=DAG63IzsR5s&utm_campaign=designshare&utm_medium=link2&utm_source=uniquelinks&utlId=he74500b53d)

---

## Overview

RecorrHook Frontend is a fully functional React dashboard for interacting with the RecorrHook protocol on Uniswap V4. It provides:

- **Swap Interface**: Create async swap intents with slippage protection
- **Intent Management**: View and track your pending/settled intents
- **Operator Dashboard**: Batch settlement interface with CoW simulation
- **Live Metrics**: Real-time corridor metrics (net flow, dynamic fees)
- **100% Onchain Data**: Direct contract reads via multicall + event logs

### Features

- **Async Swap Intents**: Convert swaps into deferred intents for optimized settlement
- **CoW Matching**: Visualize peer-to-peer netting of opposing flows
- **Dynamic Fees**: Real-time fee display based on directional imbalances
- **Batch Settlement**: Operator interface for executing settlements
- **Wallet Integration**: WalletConnect v2 via Reown AppKit

### Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **HeroUI v3** - Component library
- **Tailwind CSS v4** - Styling
- **Wagmi v2** + **Viem 2.41.2** - Ethereum interactions
- **Reown AppKit** - Wallet connectivity
- **React Router v7** - Client-side routing

---

## Quick Start

### Prerequisites

- Node.js 18+
- Sepolia testnet ETH (for gas)
- Test tokens (USDC/BOB faucets available)

### Installation

```bash
# 1. Clone repository
git clone https://github.com/danelerr/recorr-hook-frontend.git
cd recorr-hook-frontend

# 2. Install dependencies
npm install

# 3. Start development server
npm run dev
```

### Get Test Tokens (Sepolia)

```bash
# Get USDC from faucet
cast send 0x9aD20ACF1E3592efF473B510603f5f647994cE9b "faucet()" \
  --rpc-url https://ethereum-sepolia-rpc.publicnode.com \
  --private-key <your-key>

# Get BOB from faucet
cast send 0xE58DC0658b462510C3A4A17372528A2C4A1a4E6D "faucet()" \
  --rpc-url https://ethereum-sepolia-rpc.publicnode.com \
  --private-key <your-key>
```

---

## Deployed Contracts (Sepolia)

All contracts are deployed and operational:

- **RecorrHook**: `0xfD2984eFe82c1291BAeec241A7D47ef0b87F80c0`
- **RecorrRouter**: `0xA1ee6ACBF604e5c165129694340a9124417DCBf2`
- **MockUSDC**: `0x9aD20ACF1E3592efF473B510603f5f647994cE9b`
- **MockBOB**: `0xE58DC0658b462510C3A4A17372528A2C4A1a4E6D`
- **Pool ID**: `0x3aa9f240666b603b79bd9f409b58b326b30e308c6792065411d368509de145f3`
- **Deploy Block**: `9816876`

**Frontend Configuration:**  
The dashboard is configured to use these Sepolia addresses via `src/config/contracts.ts`. All data is loaded 100% onchain via multicall and event logs.

---

## Application Features

### 1. Swap Page (`/`)
Create async swap intents with full onchain execution:

- ✅ WalletConnect integration (Reown AppKit)
- ✅ Token faucets (USDC + BOB)
- ✅ Live balance reading
- ✅ Token approval workflow
- ✅ Intent creation via `RecorrRouter.swap()`
- ✅ Comprehensive error handling
- ✅ Transaction confirmation tracking

### 2. Intents Page (`/intents`)
View and track all your swap intents:

- ✅ User intent history (filtered by wallet)
- ✅ Status filters: pending, settled, expired
- ✅ 100% onchain data via `useOnchainIntents` hook
- ✅ Detailed intent information (amounts, deadlines, CoW savings)
- ✅ Live status updates

### 3. Operator Page (`/operator`)
Batch settlement dashboard for CoW execution:

- ✅ View all pending intents (all users)
- ✅ Select intents for batch settlement
- ✅ CoW matching simulation
- ✅ Execute `settleCorridorBatch()` onchain
- ✅ Live corridor metrics: net flow, dynamic fees
- ✅ AVS-ready architecture

---

## Architecture & Implementation

### 100% Onchain Data Loading

The frontend uses **zero mock data**. All information is read directly from the blockchain:

**useOnchainIntents Hook:**
- Reads `nextIntentId` to determine total intents
- Multicalls `intents(i)` mapping in 200-intent chunks
- Fetches `IntentCreated` and `IntentSettled` events with pagination (49k block ranges)
- Caches timestamps in localStorage for performance
- Derives intent status: `settled` | `expired` | `pending`

**Key Features:**
- No centralized backend required
- Censorship-resistant
- Trustless verification
- Real-time updates via block polling

### Error Handling

Comprehensive error handling for wallet interactions:

- Nested try-catch blocks for approval + swap workflows
- Error code detection (4001 = user rejection)
- Visual feedback for pending transactions
- Global promise rejection handler to prevent console spam

### Design Choices

**WalletConnect Integration:**  
Uses Reown AppKit (WalletConnect v2) for multi-wallet support. Configured in `src/config/reown.ts`.

**Wagmi v2 + Viem:**  
Modern Ethereum interaction stack with full TypeScript support. All contract calls use typed ABIs.

**localStorage Caching:**  
Timestamps (createdAt, settledAt, amountOut) cached to reduce RPC calls. Cache keys: `recorr:{chainId}:{hook}:intent:{id}:{field}`

---

## Development

### Environment Variables

Create `.env` file:

```bash
VITE_REOWN_PROJECT_ID=
```

### Run Locally

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

### Build for Production

```bash
npm run build
npm run preview
```

---

## Design System

**Color Palette:**
- Background: `#020617` (slate-950)
- Accent: `#ec4899` (pink-500) - Uniswap magenta
- Cyan: `#22d3ee` (cyan-400)
- Success: `#10b981` (green-500)
- Warning: `#f59e0b` (amber-500)
- Danger: `#ef4444` (red-500)

**Components:**  
Built with HeroUI v3 + Tailwind CSS v4. Fully responsive with mobile-first approach.

---

## Project Structure

```
src/
├── components/
│   ├── Navbar.tsx           # Navigation with wallet connection
│   ├── CorridorStatus.tsx   # Live metrics sidebar
│   └── Toast.tsx            # Notification system
├── pages/
│   ├── SwapPage.tsx         # Main swap interface
│   ├── IntentsPage.tsx      # User intent history
│   └── OperatorPage.tsx     # Batch settlement dashboard
├── hooks/
│   ├── useOnchainIntents.ts # 100% onchain data loading
│   ├── useCorridorMetrics.ts # Live corridor metrics
│   └── useTokenBalances.ts  # Token balance tracking
├── config/
│   ├── reown.ts            # Reown AppKit configuration
│   └── contracts.ts        # ABIs and addresses
├── types/
│   └── index.ts            # TypeScript type definitions
└── App.tsx                 # Main router
```

---

## User Flows

### End User (Swap)

1. Connect wallet via Reown AppKit
2. Get test tokens from faucets (USDC/BOB)
3. Enter swap amount (USDC → BOB or BOB → USDC)
4. Approve token if needed
5. Create async intent via RecorrRouter
6. Track intent status in `/intents` page

### Operator (Batch Settlement)

1. Navigate to `/operator` dashboard
2. View all pending intents from all users
3. Select intents for batch settlement
4. Simulate CoW matching to preview savings
5. Execute `settleCorridorBatch()` onchain
6. View settlement results and metrics

---

## Testing on Sepolia

The application is fully operational on Sepolia testnet with real contract interactions:

**Get Test Tokens:**
```bash
# Using cast (Foundry)
cast send 0x9aD20ACF1E3592efF473B510603f5f647994cE9b "faucet()" \
  --rpc-url https://ethereum-sepolia-rpc.publicnode.com \
  --private-key <your-key>
```

Or use the built-in faucet buttons in the UI (SwapPage).

**Verify on Etherscan:**
- RecorrHook: https://sepolia.etherscan.io/address/0xfD2984eFe82c1291BAeec241A7D47ef0b87F80c0
- View all `IntentCreated` and `IntentSettled` events

---

## Important Notes for Production

### PoC Design Choices

**Async Mode Behavior:**
- Current: Intents created + swap executes (coordination layer)
- Production: Dedicated router to create intents without swap execution
- Reason: Demonstrates CoW concept for Hookathon scope

**Data Loading Strategy:**
- 100% onchain via multicall and event logs
- No centralized backend required
- localStorage caching for timestamps (performance optimization)
- Real-time updates via block polling

**tx.origin Usage:**
Using `tx.origin` for intent owner is a **hackathon shortcut** only. Production version should pass `owner` explicitly via `hookData`. See smart contracts README for details.

---

## Future Roadmap: EigenLayer AVS Integration

The architecture is AVS-ready for decentralized solver networks:

**Why EigenLayer AVS?**
1. **Decentralized Solver Network**: Replace centralized operator with distributed network
2. **Cryptoeconomic Guarantees**: Slashing for malicious behavior, rewards for correct settlements
3. **Censorship Resistance**: Multiple operators compete, no single point of failure
4. **Scalability**: Horizontal scaling via operator pool

**Implementation Plan:**
- Phase 1: Proof-of-Concept AVS operator (current Hackathon scope)
- Phase 2: Multi-Operator Network with staking and batch auctions
- Phase 3: Full decentralization with slashing and dispute resolution

See smart contracts repository for complete AVS architecture details.

---

## Additional Resources

- **Smart Contracts Repo**: [github.com/danelerr/recorr-hook](https://github.com/danelerr/recorr-hook)
- **Pitch Deck**: [View on Canva](https://www.canva.com/design/DAG63IzsR5s/En0mDD2VR4ujJvvsEc_7EQ/view)
- **Uniswap V4 Docs**: https://docs.uniswap.org/contracts/v4/overview
- **Reown (WalletConnect)**: https://docs.reown.com/appkit/overview

---

## License

MIT

---

**Note**: This is a Hookathon proof-of-concept. Some features are experimental.

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
