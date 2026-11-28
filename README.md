
# RemitChain Pakistan


[![Live Demo](https://img.shields.io/badge/Live%20Demo-Online-success)](https://remitchain-pakistan.onrender.com)
![Network](https://img.shields.io/badge/Network-Sepolia-blue)
![Tests](https://img.shields.io/badge/Tests-30%20Passed-success)
![Solidity](https://img.shields.io/badge/Solidity-0.8.34-purple)

## Live Application

**Website:** https://remitchain-pakistan.onrender.com

The application is hosted on Render using a combined
Node.js frontend and backend server.

The free hosting instance may enter sleep mode during
inactivity, resulting in a delay on the first visit.

All blockchain functionality operates on the Ethereum
Sepolia testnet for educational purposes only.



### Blockchain-Based Cross-Border Remittance System

RemitChain Pakistan is an educational decentralized application
(dApp) designed to demonstrate how blockchain technology can
improve transparency, accessibility, traceability and efficiency
in cross-border remittances to Pakistan.

The application combines smart contract escrow, custom digital
tokens, live financial data, simulated Pakistani payout methods
and blockchain-based transaction certificates.

> Educational project operating exclusively on the Ethereum
> Sepolia testnet. No real money or financial payments are
> processed.

---

## Problem Statement

Traditional cross-border remittances can involve expensive
intermediaries, exchange rate differences, processing delays
and limited transaction transparency.

RemitChain Pakistan explores how blockchain technology could
address these challenges through programmable escrow,
transparent transaction records and automated settlement.

---

## Key Features

### 1. Custom ERC-20 Token

- Token name: RemitPK
- Symbol: RPK
- Standard: ERC-20
- Initial supply: 1,000,000 RPK
- Decimal precision: 18
- Educational test tokens only

### 2. Smart Contract Remittance Escrow

- Secure test-token transfers
- Recipient-controlled claims
- Configurable remittance expiry
- Expiry-based sender refunds
- Unauthorized transaction prevention
- Double-claim prevention

### 3. Wallet Integration

- MetaMask wallet connectivity
- Explicit wallet permission requests
- Manual connection and disconnection
- Account-switch session protection
- Sepolia network enforcement
- Live wallet balance information

### 4. Transaction Tracking

- Blockchain-based remittance verification
- Incoming and outgoing transaction history
- Pending, claimed and refunded statuses
- Transaction explorer references

### 5. Financial Comparison Dashboard

- Live USD/PKR exchange rates
- Indicative Wise transfer quotes
- World Bank remittance cost benchmarks
- Traditional bank fee benchmarks
- Measured Sepolia transaction gas consumption
- Estimated Ethereum Mainnet gas costs
- Interactive financial comparison charts

### 6. Pakistani Payout Simulation

The application demonstrates six potential local payout methods:

- Pakistani bank transfer
- JazzCash
- Easypaisa
- NayaPay
- SadaPay
- Cash collection

Payout eligibility is verified against the blockchain.

Simulated receipts include unique reference numbers,
timestamps and payout method information.

These are simulations only, not integrations or partnerships
with the named financial institutions.

### 7. ERC-721 Transaction Certificates

- Non-transferable NFT certificates
- Recipient-only certificate issuance
- Duplicate certificate prevention
- Claimed remittance verification
- On-chain SVG artwork
- On-chain NFT metadata
- Public blockchain verification

### 8. Bilingual and Responsive Interface

- English and Urdu language support
- Right-to-left Urdu layout
- Desktop and mobile responsiveness
- Dedicated application navigation

---

## Technology Stack

| Layer | Technology |
|---|---|
| Blockchain | Ethereum Sepolia |
| Smart contracts | Solidity 0.8.34 |
| Token standards | ERC-20 and ERC-721 |
| Contract libraries | OpenZeppelin |
| Development framework | Hardhat 3 |
| Deployment | Hardhat Ignition |
| Blockchain interaction | Ethers.js |
| Wallet | MetaMask |
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js |
| Testing | Mocha, Chai and Solidity |
| Version control | Git and GitHub |

---

## System Architecture

```text
           RemitChain Pakistan
                    |
          Bilingual Web Interface
                    |
        +-----------+-----------+
        |                       |
     MetaMask              Node.js Backend
        |                       |
  Ethereum Sepolia         Financial APIs
        |                       |
        |                  Wise Quotes
        |                  PublicNode
        |                  Coinbase
        |
        +-- RemitPK Token
        |
        +-- Remittance Escrow
        |
        +-- Receipt NFT

  Browser exchange rate API
  Browser local payout records
```

---

## Deployed Smart Contracts

Network: Ethereum Sepolia

Chain ID: 11155111

| Contract | Address |
|---|---|
| RemitPK Token | `0xFb39A5DC25eB9E47dEB572A6a622E26fA397b4D8` |
| Remittance Escrow | `0xeC674266966404249948C63324a45B8A0b2a346a` |
| Remittance Receipt NFT | `0x6E3818AF23c279B3b04e2A4bADe61eB98aE3AF0e` |

### Blockchain Explorer

- [RemitPK Token](https://sepolia.etherscan.io/address/0xFb39A5DC25eB9E47dEB572A6a622E26fA397b4D8)
- [Remittance Escrow](https://sepolia.etherscan.io/address/0xeC674266966404249948C63324a45B8A0b2a346a)
- [Receipt NFT](https://sepolia.etherscan.io/address/0x6E3818AF23c279B3b04e2A4bADe61eB98aE3AF0e)
- [Example Transaction Certificate #3](https://sepolia.etherscan.io/nft/0x6E3818AF23c279B3b04e2A4bADe61eB98aE3AF0e/3)

---

## Project Structure

```text
RemitChain_Pakistan/
|
|-- Backend/
|   |-- server.mjs
|
|-- Frontend/
|   |-- index.html
|   |-- style.css
|   |-- app.js
|   |-- navigation.js
|   |-- translations.js
|   |-- exchangeRates.js
|   |-- providerQuotes.js
|   |-- financialComparison.js
|   |-- financialTranslations.js
|   |-- blockchainCosts.js
|   |-- costCharts.js
|   |-- payout.js
|   |-- certificates.js
|   |-- ethers.umd.min.js
|   |-- favicon.svg
|
|-- contracts/
|   |-- RemitPKToken.sol
|   |-- RemittanceEscrow.sol
|   |-- RemittanceReceiptNFT.sol
|
|-- ignition/
|   |-- modules/
|
|-- Test/
|   |-- RemitPKToken.ts
|   |-- RemittanceEscrow.ts
|   |-- RemittanceReceiptNFT.ts
|
|-- scripts/
|-- hardhat.config.ts
|-- package.json
|-- package-lock.json
|-- tsconfig.json
|-- .gitignore
|-- README.md
```

---

## Running the Application Locally

### Prerequisites

- Node.js compatible with the project
- A modern web browser
- MetaMask for wallet-dependent features
- Dedicated Sepolia educational test wallet

### Start the Application

From the project root:

```bash
npm start
```

Open the following address:

```text
http://127.0.0.1:5501
```

The Node.js server hosts both the frontend and backend.

Visitors without MetaMask can browse the website, but
wallet-dependent functionality will remain unavailable.

New wallets do not automatically receive RPK tokens.

---

## Smart Contract Development and Testing

Install the project dependencies:

```bash
npm ci
```

Compile the contracts:

```bash
npx hardhat build
```

Run the automated tests:

```bash
npx hardhat test
```

### Recorded Test Results

| Test suite | Passed |
|---|---:|
| RemitPK Token | 3 |
| Remittance Escrow | 12 |
| Remittance Receipt NFT | 10 |
| Hardhat sample tests | 5 |
| Total | 30 |

All 30 automated tests passed during local development.

The project-specific tests cover token functionality,
escrow settlement, unauthorized access, expired remittances,
duplicate certificate prevention, non-transferability
and on-chain certificate metadata.

---

## Backend API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Server health verification |
| GET | `/api/network-costs` | Read-only Ethereum market data |
| POST | `/api/wise/quote` | Indicative USD/PKR pricing |

The backend implements:

- Native Node.js HTTP and fetch APIs
- Cross-platform operation
- API response caching
- Request deduplication
- Input validation
- Basic upstream request rate limiting
- Restricted static file access
- HTTP security headers
- Environment-configured hosting port

No wallet private keys are required by the web server.

---

## Financial Data Sources

| Source | Purpose |
|---|---|
| ExchangeRate-API | USD/PKR reference exchange rates |
| Wise | Indicative remittance pricing |
| World Bank | Historical remittance cost benchmarks |
| Bank of America | Published wire transfer fee benchmarks |
| PublicNode | Ethereum gas price information |
| Coinbase | ETH/USD reference market price |
| Sepolia blockchain | Actual testnet transaction receipts |

Financial information is subject to changes in market
conditions and third-party service availability.

Mainnet gas estimates are illustrative network-cost
projections, not complete commercial remittance costs.

---

## Security Features

- Smart contract access controls
- Reentrancy protection
- Duplicate claim prevention
- Expiry-based refunds
- Recipient-only NFT issuance
- Non-transferable certificates
- Explicit application wallet sessions
- Sepolia network validation
- Credential exclusion rules
- Backend input validation
- Automated smart contract testing

These measures do not constitute a professional
security audit.

---

## Project Limitations

- RPK tokens have no real monetary value.
- No actual Pakistani rupees are transferred.
- Local payout channels are simulated.
- Payout receipts are stored locally in the browser.
- Local payout duplicate prevention is not enforced globally.
- Blockchain records and wallet addresses are public.
- Financial APIs may experience downtime or rate limits.
- Mainnet cost estimates exclude fiat conversion, liquidity,
  compliance and local settlement expenses.
- NFT certificates prove test-token claims, not fiat payments.
- The application is not intended for commercial financial use.

---

## Future Scope

Potential areas for further academic research include:

- Regulatory compliance and identity verification
- Licensed local financial institution partnerships
- Improved privacy-preserving transaction verification
- Scalable blockchain infrastructure
- Independent smart contract security audits
- Enhanced financial cost modelling
- Production-grade backend security

---

## Academic Purpose

Developed as an academic Financial Technology blockchain
project to demonstrate decentralized applications,
programmable financial workflows, smart contracts and
transparent remittance infrastructure.

## Disclaimer

RemitChain Pakistan is an educational blockchain prototype.
It is not a bank, cryptocurrency exchange, licensed remittance
provider or investment platform.

All blockchain transactions are intended exclusively for
Sepolia testnet demonstration.
