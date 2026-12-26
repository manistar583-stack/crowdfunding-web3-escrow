# Crowdfunding Platform Using Blockchain (3D Web3 + IPFS)

A decentralized escrow-based crowdfunding platform built with **Solidity**, **Ethereum (Sepolia Testnet)**, **IPFS**, **React**, **Web3.js**, and **Three.js**.

## Live Deployment & Smart Contract
- **Live Web App (Netlify):** https://crowdfunding-web3-escrow.netlify.app/
- **Verified Sepolia Contract:** [`0x1997e9e32f65360aa39AcC5234AA27501E2F3d98`](https://sepolia.etherscan.io/address/0x1997e9e32f65360aa39AcC5234AA27501E2F3d98) (Ethereum Sepolia Testnet, Chain ID `11155111`)

## Key Features
- **Solidity Escrow Smart Contract (`web3/contracts/CrowdFunding.sol`)**
  - Holds contributed ETH safely inside contract escrow until the campaign deadline.
  - Enforces `msg.sender` as immutable creator, positive funding goals, and future deadlines.
  - **Withdrawals (`withdrawFunds`):** Creator withdraws 100% of collected ETH only after the deadline passes and the funding target is met.
  - **Refunds (`claimRefund`):** Backers claim full refunds directly from the contract if the target is missed by the deadline.
  - Reentrancy guard (`nonReentrant`), Checks-Effects-Interactions (CEI) pattern, and on-chain events.
- **IPFS Storage (`client/src/services/ipfs.js`)**
  - Supports **Pinata JWT** (env var or in-browser localStorage key), **local Kubo IPFS**, preset photorealistic cover images, and manual `ipfs://` CIDs / URLs.
  - Stores descriptions, cover images, and supporting documents referenced through content identifiers (CIDs).
- **Interactive 3D Forest-Dark UI (`client/`)**
  - Built with **React 18**, **Vite 5**, **Tailwind CSS**, and **Three.js** (3D orbiting metallic-lime coin hero, floating glass badges, constellation node background, 3D tilt cards).
  - **Web3.js v4** + **MetaMask** (EIP-1193 & EIP-6963 multi-wallet detection, live network/balance sync, error handling, mobile deep link).
  - Built-in **Testnet Testing Hub**: network switcher (`Sepolia` / `Local Hardhat`), free Sepolia faucet links, **1-click Deploy Contract via MetaMask**, on-chain bytecode verifier (`eth_getCode`), and **Seed 4 Sample Campaigns**.
  - Working search (`/` shortcut), sort tabs, abstract categories, direct-link safe campaign details, creator withdraw panel, backer refund panel, and **My Campaigns / My Contributions** tabs.

## Project Structure
```text
crowdfunding-web3-escrow/
├── .github/workflows/deploy.yml     # GitHub Pages auto-deploy workflow
├── netlify.toml                     # Netlify production build config
├── web3/
│   ├── contracts/CrowdFunding.sol   # Escrow smart contract (Solidity 0.8.20)
│   ├── scripts/deploy.js            # Deploys contract & syncs ABI/bytecode/address
│   ├── scripts/seed.js              # Seeds 4 sample campaigns on local Hardhat
│   ├── test/CrowdFunding.test.js    # Hardhat unit tests (6/6 passing)
│   └── hardhat.config.js
└── client/
    ├── public/images/               # 4 photorealistic campaign cover images
    ├── src/config/network.js        # Sepolia (11155111) & Hardhat (31337) config
    ├── src/contracts/CrowdFunding.json
    ├── src/services/ipfs.js         # Pinata / local IPFS upload & CID resolver
    ├── src/context/index.jsx        # Web3.js v4 state, MetaMask sync, 1-click deploy
    ├── src/components/              # Sidebar, Navbar, HeroCanvas3D, BlockchainScene, TestnetModal, FundCard
    └── src/pages/                   # Home, CreateCampaign, CampaignDetails, Profile
```

## Run Locally (Hardhat + Vite)
```bash
# 1. Run smart contract tests
cd web3 && npm install && npm test

# 2. Start local Ethereum node (Terminal 1)
cd web3 && npm run node

# 3. Deploy & seed 4 sample campaigns (Terminal 2)
cd web3 && npm run deploy:local && npx hardhat run scripts/seed.js --network localhost

# 4. Run frontend (Terminal 3)
cd client && cp .env.example .env.local
# set VITE_CHAIN_ID=31337 in client/.env.local
npm install && npm run dev
```

## Security & Dependability
As noted in the project abstract, overall dependability relies on secure contract code, safe wallet usage, network availability, and truthful information from campaign creators. Never commit `.env`, `.env.local`, or private keys.

## References
1. V. Buterin, *Ethereum: A Next-Generation Smart Contract and Decentralized Application Platform*, 2014.
2. J. Benet, *IPFS—Content Addressed, Versioned, P2P File System*, arXiv:1407.3561, 2014.
3. E. Mollick, *The Dynamics of Crowdfunding: An Exploratory Study*, Journal of Business Venturing, vol. 29, no. 1, pp. 1–16, 2014.
