# `@vein-chain/sdk`

TypeScript SDK for interacting with `vein-node` validators, verifying genesis/state-root provenance, and constructing EVM bridge / Exosome payloads.

```ts
import { VeinClient } from "@vein-chain/sdk";

const client = new VeinClient("http://localhost:8080");
const status = await client.getVerifiedStatus();
console.log("State root:", status.state_root);
```
