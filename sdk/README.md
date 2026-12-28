# `@vein-chain/sdk`

Zero-friction TypeScript SDK for **Vein** — built for 1-click MetaMask onboarding, popup-free `QuickSession` wallets, devnet faucet funding, and genesis provenance verification.

## 30-Second Quickstart

```ts
import { VeinClient, createQuickSession, getMetaMaskNetworkParams } from "@vein-chain/sdk";

// 1. Connect & verify chain provenance automatically
const client = new VeinClient("http://localhost:8080");
const status = await client.getVerifiedStatus();
console.log("Verified state root:", status.state_root);

// 2. Fund a devnet account in one call
await client.requestFaucet();

// 3. Create a popup-free client session (no browser extension required)
const session = await createQuickSession(100, 5_000n);
const tx = await client.submitTransfer();
console.log("Confirmed in round:", tx.committed_round);

// 4. Optional: 1-click MetaMask network setup
const mmParams = getMetaMaskNetworkParams("http://localhost:8080/rpc");
```
