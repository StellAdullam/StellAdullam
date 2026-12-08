<div align="center">

<img src="apps/webapp/public/logo.png" alt="StellAdullam Logo" width="128" height="128" />

# StellAdullam

**Institutional Real-World Asset (RWA) Tokenization, DeFi Lending & Spatial City Digital Twin on Stellar & Soroban**

[![CI Status](https://github.com/StellAdullam/StellAdullam/actions/workflows/monorepo-ci.yml/badge.svg)](https://github.com/StellAdullam/StellAdullam/actions)
[![Soroban](https://img.shields.io/badge/Soroban-v25.3_Rust_WASM-orange.svg)](https://soroban.stellar.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Status: Live Testnet](https://img.shields.io/badge/Network-Stellar_Testnet-success.svg)](https://stellar.expert/explorer/testnet)
[![Vercel App](https://img.shields.io/badge/Vercel-stelladullam.vercel.app-black?logo=vercel)](https://stelladullam.vercel.app)
[![Vercel Land](https://img.shields.io/badge/Vercel-stelladullam--land.vercel.app-black?logo=vercel)](https://stelladullam-land.vercel.app)

<p align="center">
  <a href="#-live-deployments--smart-contracts">Live Contracts & Demos</a> •
  <a href="#overview">Overview</a> •
  <a href="#key-stellar-blockchain-advantages">Stellar Advantages</a> •
  <a href="#architecture">Architecture</a> •
  <a href="#features">Features</a> •
  <a href="#getting-started">Getting Started</a> •
  <a href="#frontend-deployment">Frontend Deployment</a> •
  <a href="#project-status">Status & Roadmap</a> •
  <a href="#-stellar-drips-wave--community-contributions">Contribute</a> •
  <a href="#governance--security">Governance</a>
</p>

</div>

---

## ⚡ Live Deployments & Smart Contracts

### 🌐 Live Production Frontend Applications

Both applications are deployed to production on **Vercel** with full SSL, global CDN edge routing, and continuous integration:

| Application | Live URL | Description | Status |
| :--- | :--- | :--- | :---: |
| **StellAdullam WebApp** | [https://stelladullam.vercel.app](https://stelladullam.vercel.app) | Institutional DeFi lending, RWA fractional tokenization, and investor dashboard | ![Production](https://img.shields.io/badge/Status-Live_Production-success) |
| **StellAdullam Land** | [https://stelladullam-land.vercel.app](https://stelladullam-land.vercel.app) | 20×20 GPU-accelerated spatial city digital twin, visual asset map, tile trading, and micro-rental yields | ![Production](https://img.shields.io/badge/Status-Live_Production-success) |

---

### 📜 Live Smart Contracts (Stellar Testnet)

All smart contracts are compiled to `wasm32v1-none`, deployed, and initialized on the **Stellar Testnet**:

| Contract Name | Directory | Testnet Contract ID | Block Explorer Links | State |
| :--- | :--- | :--- | :--- | :---: |
| **`defi-rwa`** | `apps/contracts/contracts/defi-rwa` | [`CCONNYJCZGACJW6TBCMQYLGVJX6ZL4TKMON7VU5QFXITZDHW26SXXTXV`](https://stellar.expert/explorer/testnet/contract/CCONNYJCZGACJW6TBCMQYLGVJX6ZL4TKMON7VU5QFXITZDHW26SXXTXV) | [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CCONNYJCZGACJW6TBCMQYLGVJX6ZL4TKMON7VU5QFXITZDHW26SXXTXV) • [Stellar Lab](https://lab.stellar.org/r/testnet/contract/CCONNYJCZGACJW6TBCMQYLGVJX6ZL4TKMON7VU5QFXITZDHW26SXXTXV) | Active / Initialized |
| **`game-property-nft`** | `apps/contracts/contracts/game-property-nft` | [`CBTJWJ2GKNS2CTJEE6BSNKMKLUG7IDPTWBBKDAK36GYU4GPLHLCLIGQK`](https://stellar.expert/explorer/testnet/contract/CBTJWJ2GKNS2CTJEE6BSNKMKLUG7IDPTWBBKDAK36GYU4GPLHLCLIGQK) | [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CBTJWJ2GKNS2CTJEE6BSNKMKLUG7IDPTWBBKDAK36GYU4GPLHLCLIGQK) • [Stellar Lab](https://lab.stellar.org/r/testnet/contract/CBTJWJ2GKNS2CTJEE6BSNKMKLUG7IDPTWBBKDAK36GYU4GPLHLCLIGQK) | Active / Initialized |
| **`game-land-token`** | `apps/contracts/contracts/game-land-token` | [`CCK44Q7XGBBUF2R4HU7WGJMSR5ESZMIDMYA45Y2KAL6LH4FV63NJQDU2`](https://stellar.expert/explorer/testnet/contract/CCK44Q7XGBBUF2R4HU7WGJMSR5ESZMIDMYA45Y2KAL6LH4FV63NJQDU2) | [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CCK44Q7XGBBUF2R4HU7WGJMSR5ESZMIDMYA45Y2KAL6LH4FV63NJQDU2) • [Stellar Lab](https://lab.stellar.org/r/testnet/contract/CCK44Q7XGBBUF2R4HU7WGJMSR5ESZMIDMYA45Y2KAL6LH4FV63NJQDU2) | Active / Initialized |
| **`game-engine`** | `apps/contracts/contracts/game-engine` | [`CDNM4D6EOKXQV7MKPXEZSU2FXU7GHV5YOWPCVHJUA6XBID2HB4KIYIXC`](https://stellar.expert/explorer/testnet/contract/CDNM4D6EOKXQV7MKPXEZSU2FXU7GHV5YOWPCVHJUA6XBID2HB4KIYIXC) | [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CDNM4D6EOKXQV7MKPXEZSU2FXU7GHV5YOWPCVHJUA6XBID2HB4KIYIXC) • [Stellar Lab](https://lab.stellar.org/r/testnet/contract/CDNM4D6EOKXQV7MKPXEZSU2FXU7GHV5YOWPCVHJUA6XBID2HB4KIYIXC) | Active / Initialized |
| **`game-marketplace`** | `apps/contracts/contracts/game-marketplace` | [`CBBE66E4JZXYBQY7AR6KN4ERC4CLVCLNQH6WIKAVLHP2GPXUWE5KCO5V`](https://stellar.expert/explorer/testnet/contract/CBBE66E4JZXYBQY7AR6KN4ERC4CLVCLNQH6WIKAVLHP2GPXUWE5KCO5V) | [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CBBE66E4JZXYBQY7AR6KN4ERC4CLVCLNQH6WIKAVLHP2GPXUWE5KCO5V) • [Stellar Lab](https://lab.stellar.org/r/testnet/contract/CBBE66E4JZXYBQY7AR6KN4ERC4CLVCLNQH6WIKAVLHP2GPXUWE5KCO5V) | Active / Initialized |

#### Network & Identity Configuration
- **Deployer / Protocol Treasury Account**: [`GA7BAGNA4CRTBX5OCDOWQZHB6O6PW6MQ757O7DBEGGRNTAXGHPJURPXL`](https://stellar.expert/explorer/testnet/account/GA7BAGNA4CRTBX5OCDOWQZHB6O6PW6MQ757O7DBEGGRNTAXGHPJURPXL)
- **Soroban RPC Endpoint**: `https://soroban-testnet.stellar.org`
- **Network Passphrase**: `Test SDF Network ; September 2015`

---

## Overview

**StellAdullam** is an open-source decentralized finance protocol and spatial asset engine built on the **Stellar blockchain** and **Soroban smart contracts**. It currently runs on Stellar Testnet (see [Project Status](#project-status)).

Real estate represents over \$330 trillion in global wealth but suffers from crippling illiquidity, multi-week transaction friction, opaque title registries, and restrictive financing barriers. Concurrently, DeFi protocols are oversaturated with volatile, speculative governance tokens that introduce systemic liquidation cascade risks.

StellAdullam resolves both challenges simultaneously:
1. **Fractional Real-World Asset Tokenization**: Property owners tokenize deed-backed assets into divisible, SEP-0041 compliant fungible shares, enabling global retail and institutional investment starting from as little as **\$100**.
2. **Overcollateralized RWA DeFi Lending**: Investors pledge fractional real estate tokens as on-chain collateral to borrow stable liquid capital (USDC/XLM) via an algorithmic interest rate pool, monitored 24/7 by autonomous liquidation keepers.
3. **StellAdullam Land (Spatial Digital Twin & Visual Asset Map)**: A 20×20 GPU-accelerated spatial city digital twin where 400 interactive parcels map on-chain real estate deeds, accrue continuous micro-rental yields, distribute on-chain dividends every ledger close (~5 seconds), and provide visual asset telemetry for tokenized properties.

---

## Key Stellar Blockchain Advantages

StellAdullam leverages the unique technical strengths of the **Stellar Network**:

| Stellar Capability | How StellAdullam Leverages It | Impact |
| :--- | :--- | :--- |
| **Sub-Cent Fees (~0.00001 XLM)** | Enables high-frequency rental dividend distributions and micro-share transfers without fee erosion. | Democratizes real estate investment for emerging markets (LATAM, Africa). |
| **5-Second Consensus Ledger** | Real-time settlement for property order books, borrowing draws, and instant health-factor recomputation. | Institutional execution speed without block reorganization uncertainty. |
| **Soroban Smart Contracts (Rust + WASM)** | Formally structured, resource-budgeted smart contracts (`defi-rwa`, `game-engine`, `game-marketplace`). | Memory-safe, deterministic financial calculations and predictable resource fees. |
| **SEP Compliance (SEP-0008, SEP-0041)** | Smart-contract enforceable KYC accreditation, transfer restrictions, and standard token interoperability. | Direct institutional regulatory compliance and cross-app composability. |
| **Account Sponsorship & Fee Bumps** | Built-in `GasSponsorshipService` and `FeeBumpService` allowing the protocol to sponsor user transactions. | Frictionless Web2-to-Web3 onboarding without requiring users to hold initial XLM. |

---

## Architecture

StellAdullam operates as an enterprise-grade monorepo containing four workspaces and a dedicated Cargo smart-contract suite:

```mermaid
flowchart TD
    subgraph Clients ["Client Applications"]
        WebApp["Webapp (apps/webapp)<br/>Next.js 16 • React 19 • Tailwind 4<br/>Institutional DeFi & RWA Portal"]
        Land["StellAdullam Land (apps/stelladullam-land)<br/>Next.js 16 • 20x20 City Canvas<br/>Real-Time Spatial Economy"]
    end

    subgraph CoreEngine ["Protocol Middleware & Storage"]
        API["Backend API (apps/api)<br/>Elysia • Bun Runtime • Drizzle ORM<br/>Real-Time Stellar Indexer & Keepers"]
        Shared["Shared SDK (apps/shared)<br/>Zod Schemas • Stellar SDK Helpers<br/>Mathematical & Cryptographic Primitives"]
        DB[(PostgreSQL 16<br/>Audit Trails • KYC • Index State)]
        IPFS["IPFS / Filecoin<br/>Deterministic Deeds & Metadata"]
    end

    subgraph StellarNetwork ["Stellar & Soroban Blockchain"]
        Soroban["Soroban Smart Contracts (apps/contracts)<br/>• defi-rwa (Tokenization & Lending)<br/>• game-engine (20x20 State & Rules)<br/>• game-marketplace (Escrow Orderbook)<br/>• game-land-token (SEP-41 LAND Token)"]
        StellarRPC["Soroban RPC & Horizon API<br/>(Live Testnet Consensus)"]
    end

    WebApp -->|Zod Validated API Calls| API
    Land -->|State & Event Subscriptions| API
    WebApp -->|XDR Signing via Kit| StellarRPC
    Land -->|Direct Soroban Invocations| StellarRPC
    API -->|Drizzle ORM| DB
    API -->|Pin & Verify Hashes| IPFS
    API -->|Event Polling & Fee Bumps| StellarRPC
    StellarRPC -->|WASM Execution| Soroban
    Shared -.->|Universal Codebase| WebApp
    Shared -.->|Universal Codebase| Land
    Shared -.->|Universal Codebase| API
```

### Data Flow Sequences

#### 1. RWA Fractionalization & Share Minting
```mermaid
sequenceDiagram
    autonumber
    actor Issuer as Property Owner
    participant App as StellAdullam WebApp
    participant API as Protocol API & IPFS
    participant Soroban as defi-rwa (Soroban)
    participant Ledger as Stellar Ledger

    Issuer->>App: Submit Deed, Valuation & Legal Filings
    App->>API: Upload KYC & Documents
    API->>API: Generate SHA-256 Multi-Hash & Pin to IPFS
    API-->>App: Return Canonical CID
    App->>Soroban: tokenize_property(deed_cid, valuation, share_supply)
    Soroban->>Soroban: Enforce Whitelist & Store Asset State
    Soroban->>Ledger: Mint SEP-0041 Fungible Share Tokens
    Ledger-->>Issuer: Fractional Shares Allocated to Wallet
```

#### 2. Collateralized Borrowing & Liquidation Keepers
```mermaid
sequenceDiagram
    autonumber
    actor Borrower as Token Holder
    participant Pool as defi-rwa Lending Pool
    participant Oracle as Reflector / Band Oracle
    participant Keeper as Liquidator Bot (API)

    Borrower->>Pool: deposit_collateral(property_id, share_count)
    Pool->>Oracle: Fetch Real-Time Valuation
    Oracle-->>Pool: Asset Value Certified
    Borrower->>Pool: borrow(amount_usdc)
    Pool->>Borrower: Transfer Liquid Stablecoins
    Note over Pool,Keeper: Market Downturn: Collateral Value Drops
    Keeper->>Pool: check_health_factor(borrower)
    Pool-->>Keeper: Health Factor < 1.0 (Liquidation Alert)
    Keeper->>Pool: liquidate(borrower, debt_to_cover)
    Pool->>Keeper: Seize Collateral Shares + 5% Liquidator Bonus
```

---

## Features

### 🏢 Real-World Asset Tokenization
- **Fractional Title Deeds**: Divide commercial and residential assets into liquid, transfer-restricted on-chain shares.
- **Accredited Investor Whitelisting**: Automated on-chain compliance validation matching international investor qualification tiers.
- **Automated Dividend Streaming**: Distributes net rental revenues directly to share-holder wallets every ledger close.
- **Auditable IPFS Multi-Hashes**: Permanent cryptographic links connecting on-chain tokens to physical title deeds and legal appraisal filings.

### 💰 DeFi Lending & Risk Engine
- **Overcollateralized Borrowing**: Borrow stablecoins against certified real-world real estate collateral.
- **Dual-Slope Algorithmic APY**: Dynamic utilization curves ($U_{\text{optimal}} = 80\%$) that incentivize liquidity deposits while preventing protocol cash crunches.
- **Interactive Health Factor Simulator**: Real-time what-if modeling allowing borrowers to stress-test their collateral against market price drawdowns.
- **Bad-Debt Socialized Backstop**: Protocol treasury reserve pool absorbing edge-case liquidation slippage.

### 🗺️ StellAdullam Land (Spatial Digital Twin & Visual Asset Map)
- **400-Parcel Spatial Grid**: Interactive GPU-accelerated canvas mapping tokenized real estate parcels into four distinct economic zones (Financial Center, Waterfront, Innovation Park, Residential Heights).
- **Micro-Rental Yield Engine**: Parcels continuously generate LAND tokens based on district density, deed valuation, and architectural upgrade tier.
- **Built-in Atomic Marketplace**: Non-custodial escrow order book for trading land deeds and property NFTs with sub-second execution.
- **Spatial Telemetry HUD**: Live ledger feed pills, coordinate jumping, district density heatmaps, and day/night ambient cycles representing real-time protocol activity.

---

## Frontend Deployment

Both frontend applications are fully production-optimized Next.js 16 suites equipped with native zero-config `vercel.json` configurations.

### Production Environment Variables

#### 1. Main WebApp (`apps/webapp`)
- **Live URL**: [https://stelladullam.vercel.app](https://stelladullam.vercel.app)
- **Root Directory**: `apps/webapp`
- **Framework Preset**: `Next.js`
- **Build Command**: `cd ../.. && bun run build:shared && cd apps/webapp && bun run build`
- **Output Directory**: `.next`
- **Environment Variables**:
  ```env
  # Optional. Set this once the backend API is hosted; leave unset to use on-chain data only.
  # NEXT_PUBLIC_API_URL=https://your-api-host.example.com
  NEXT_PUBLIC_STELLAR_NETWORK=testnet
  NEXT_PUBLIC_SOROBAN_RPC_URL=https://soroban-testnet.stellar.org
  NEXT_PUBLIC_USE_MOCK=false
  NEXT_PUBLIC_DEFI_RWA_CONTRACT_ID=CCONNYJCZGACJW6TBCMQYLGVJX6ZL4TKMON7VU5QFXITZDHW26SXXTXV
  ```

#### 2. StellAdullam Land (`apps/stelladullam-land`)
- **Live URL**: [https://stelladullam-land.vercel.app](https://stelladullam-land.vercel.app)
- **Root Directory**: `apps/stelladullam-land`
- **Framework Preset**: `Next.js`
- **Build Command**: `cd ../.. && bun run build:shared && cd apps/stelladullam-land && bun run build`
- **Output Directory**: `.next`
- **Environment Variables**:
  ```env
  NEXT_PUBLIC_SOROBAN_RPC_URL=https://soroban-testnet.stellar.org
  NEXT_PUBLIC_GAME_ENGINE_CONTRACT_ID=CDNM4D6EOKXQV7MKPXEZSU2FXU7GHV5YOWPCVHJUA6XBID2HB4KIYIXC
  NEXT_PUBLIC_PROPERTY_NFT_CONTRACT_ID=CBTJWJ2GKNS2CTJEE6BSNKMKLUG7IDPTWBBKDAK36GYU4GPLHLCLIGQK
  NEXT_PUBLIC_LAND_TOKEN_CONTRACT_ID=CCK44Q7XGBBUF2R4HU7WGJMSR5ESZMIDMYA45Y2KAL6LH4FV63NJQDU2
  NEXT_PUBLIC_MARKETPLACE_CONTRACT_ID=CBBE66E4JZXYBQY7AR6KN4ERC4CLVCLNQH6WIKAVLHP2GPXUWE5KCO5V
  NEXT_PUBLIC_USE_MOCK=false
  ```

---

## Getting Started

### Prerequisites
- **Bun** (≥1.2.0) — [Install Bun](https://bun.sh)
- **Docker** & **Docker Compose** — for PostgreSQL and Redis
- **Rust** & **cargo** (optional, for contract development) with `wasm32v1-none` target

### Local Development Setup

```bash
# 1. Clone the repository
git clone https://github.com/StellAdullam/StellAdullam.git
cd StellAdullam

# 2. Install monorepo dependencies
bun install

# 3. Build the shared TypeScript library
bun run build:shared

# 4. Start local backing services (PostgreSQL 16 & Redis)
docker compose -f docker-compose.dev.yml up -d

# 5. Execute database schema migrations
cd apps/api && bun run db:migrate && cd ../..

# 6. Start the webapp, API and Land app together
bun run dev
```

### Local Service Map
| Service | Local URL | Description |
| :--- | :--- | :--- |
| **WebApp (DeFi & RWA)** | `http://localhost:3000` | Institutional investor and borrowing portal |
| **Backend REST API** | `http://localhost:3001` | Indexer, valuation service, and keeper worker |
| **Interactive OpenAPI Docs**| `http://localhost:3001/swagger`| Auto-generated Swagger UI |
| **StellAdullam Land** | `http://localhost:3002` | 20×20 city canvas spatial game |

---

## Project Status

StellAdullam is in **active development on Stellar Testnet**. It is not audited and must not be used with real funds.

| Component | Status | Notes |
| :--- | :--- | :--- |
| Soroban contracts (`apps/contracts`) | ✅ Deployed to Testnet | Five contracts, IDs listed above. Unit tests run in CI on every push. |
| WebApp (`apps/webapp`) | ✅ Live on Vercel | Reads on-chain state from Testnet. Features that need the backend API only work when you run the API locally. |
| StellAdullam Land (`apps/stelladullam-land`) | ✅ Live on Vercel | Talks to the game contracts directly through Soroban RPC. |
| Backend API (`apps/api`) | 🛠️ Local only | Not publicly hosted yet. Run it with Docker Compose (see [Getting Started](#getting-started)). |
| Shared SDK (`apps/shared`) | ✅ Used by all apps | Built before every frontend build. |
| Mainnet | ❌ Not planned until an external audit | See [SECURITY.md](SECURITY.md). |

### Roadmap

The near-term roadmap lives in [GitHub Issues](https://github.com/StellAdullam/StellAdullam/issues). The main open themes:

- **Oracles**: SEP-40 price feeds with stale-price checks in `defi-rwa` ([#11](https://github.com/StellAdullam/StellAdullam/issues/11)).
- **Liquidations**: a keeper daemon with fee bumps ([#15](https://github.com/StellAdullam/StellAdullam/issues/15)) and health-factor webhooks ([#20](https://github.com/StellAdullam/StellAdullam/issues/20)).
- **Testing**: property-based fuzz tests for LTV and interest-rate math ([#21](https://github.com/StellAdullam/StellAdullam/issues/21)) and insurance-pool coverage tests ([#16](https://github.com/StellAdullam/StellAdullam/issues/16)).
- **Frontend**: canvas accessibility ([#18](https://github.com/StellAdullam/StellAdullam/issues/18)), trustline status ([#17](https://github.com/StellAdullam/StellAdullam/issues/17)) and transaction previews ([#13](https://github.com/StellAdullam/StellAdullam/issues/13)).

Release notes are in [CHANGELOG.md](CHANGELOG.md).

---

## 🌊 Stellar Drips Wave & Community Contributions

StellAdullam takes part in the **Stellar Drips Wave** program, which rewards open-source contributors.

**How to contribute in a Wave:**

1. Pick an open issue labelled [`drips-wave`](https://github.com/StellAdullam/StellAdullam/issues?q=is%3Aissue+is%3Aopen+label%3Adrips-wave). Issues labelled [`good first issue`](https://github.com/StellAdullam/StellAdullam/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) are scoped for newcomers.
2. Comment on the issue to ask for it to be assigned to you before you start, so two people don't work on the same thing.
3. Fork, branch from `main`, and open a pull request that links the issue (`Closes #<number>`).
4. Make sure CI passes. For first-time contributors, a maintainer has to approve the workflow run before CI starts.

**What maintainers commit to:**

- A first response on new pull requests and issue comments within **72 hours** during an active Wave.
- A clear decision on each pull request: merge, request specific changes, or close with a reason.
- Keeping issue descriptions accurate, with acceptance criteria a reviewer can check.

The full workflow, code standards and PR checklist are in [CONTRIBUTING.md](CONTRIBUTING.md).

---

## Governance & Security

- **Security Policy**: Detailed vulnerability reporting protocol and SLA guarantees in [SECURITY.md](SECURITY.md).
- **Code of Conduct**: Contributor Covenant v2.1 standard documented in [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
- **Contributing Guidelines**: Fork-based pull request workflows and code conventions in [CONTRIBUTING.md](CONTRIBUTING.md).
- **Bug Bounty Program**: Reward schedule for responsible vulnerability disclosure in [docs/security/BUG_BOUNTY_PROGRAM.md](docs/security/BUG_BOUNTY_PROGRAM.md).
- **DAO Governance**: On-chain property onboarding proposal constitution in [docs/governance/DAO_CONSTITUTION.md](docs/governance/DAO_CONSTITUTION.md).

---

## License

This project is open-source software licensed under the [MIT License](LICENSE).
Copyright © 2026 StellAdullam.
