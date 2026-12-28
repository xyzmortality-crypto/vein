# `@vein-chain/sdk`

Zero-friction TypeScript SDK for **Vein** — built with **by-design browser & app anti-drainer, anti-phishing, and anti-account-takeover protections**.

## 30-Second Quickstart

```ts
import {
  VeinClient,
  createQuickSession,
  guardTransactionIntent,
  getMetaMaskNetworkParams,
} from "@vein-chain/sdk";

// 1. Connect & verify chain provenance automatically
const client = new VeinClient("http://localhost:8080");
const status = await client.getVerifiedStatus();

// 2. Origin-bound, target-allowlisted session (blocks drainer links & cross-site reuse)
const session = await createQuickSession("https://app.vein.example", [42, 43], 100, 5_000n);

// 3. Pre-sign anti-drainer & clear-signing guard
const check = guardTransactionIntent({
  origin: "https://app.vein.example",
  action: "TRANSFER",
  target: 42,
  amount: 100n,
  userBalance: 1_000n,
});
console.log("Clear-sign summary:", check.summary);

// 4. Fund devnet account & submit
await client.requestFaucet();
const tx = await client.submitTransfer();
```

## By-Design Browser Protections & Security Intelligence (`VeinSecurityClient`)
- **`VeinSecurityClient`:** CertiK Skynet-style pre-transaction risk scoring (`scoreTransactionRisk` 0–100 with `CRITICAL`/`HIGH`/`MEDIUM`/`LOW`/`SAFE` verdicts) and live multi-validator consensus/state-root divergence monitoring (`auditValidatorQuorum`).
- **`assertSafeOrigin`:** Blocks non-HTTPS origins (except `localhost`), punycode phishing domains (`xn--`), and untrusted origins.
- **`guardTransactionIntent`:** Blocks `90%+` full-balance drainers, blocks account-takeover ops (`RECOVERY_APPROVE`, `GUARDIAN_CHANGE`, `UNBOUNDED_SESSION`) in standard app flows, and generates a clear-signing summary before any key material is touched.
- **`createQuickSession`:** Requires an explicit `origin` and non-empty `allowedTargets` list, enforcing `maxSpend` client-side before releasing each hash-chain preimage.
