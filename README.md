# Vein

**High-throughput, post-quantum-ready Layer-1 blockchain written in [Blood](https://github.com/anomalyco/blood).**

Vein is designed around Blood's **typed algebraic effects**, **linear types**, **zero-GC native LLVM execution**, and **freestanding `wasm32` targets** to exceed single-leader ingress bottlenecks and sub-sampled finality latency—with **optional post-quantum Exosome privacy** and **EVM bridge compatibility**.

> **Status:** Early Devnet / Architecture Prototype (`blood 0.0.25`). Blood's built-in `std.crypto` and `std.hash` are pre-alpha and unaudited; see [PROVENANCE.md](PROVENANCE.md) before any production use.

---

## Key Capabilities

- **Multi-Proposer Uncertified DAG (`vein_dag`):** Every validator streams transaction batches in parallel with $2f+1$ quorum checks, equivocation rejection, and a 2-round commit rule.
- **Effect-Partitioned Parallel Execution (`vein_exec`):** Static `EffectFootprint` (`reads`, `writes`, `deltas`) partitions disjoint transactions into conflict-free parallel lanes with zero speculative rollbacks. Hot accounts (AMMs, orderbooks) aggregate commutative `HotDelta`s in parallel.
- **Linear-Type Assets (`vein_types`):** `linear struct Asset` enforces conservation of value at compile time—preventing double-spends and dropped funds without a separate bytecode VM.
- **Post-Quantum Ready (`AuthProof` + `SigVerifier`):** Supports 32-byte `HashChainPQ` session preimages and constant-size `PqStarkBatch` proofs without bloating blocks.
- **Optional Exosome Privacy (`vein_exosome`):** Encapsulates linear `Asset`s into BLAKE3 commitments, nullifiers, and 64-bit `receptor_tag`s in a dedicated lane without slowing public throughput.
- **EVM Address & Bridge Compatibility (`vein_evm`):** Deterministic 20-byte `EvmAddr` mapping and replay-protected `EvmBridgeDeposit`s.

---

## Quick Start

### 1. Check, Test, and Run the 4-Validator Simulation (with Blood `0.0.25`)
```sh
blood check
blood test
blood run crates/node
```

### 2. Run a 4-Node Local Devnet via Docker Compose
```sh
docker compose up --build
```
Validators expose HTTP JSON status endpoints on `http://localhost:8080` through `http://localhost:8083`:
```sh
curl -s http://localhost:8080/status
```

### 3. TypeScript SDK
See [`sdk/`](sdk/README.md) for `VeinClient`, `genesisHash` provenance verification, `Exosome` helpers, and EVM bridge payload builders.

---

## Repository Layout

| Path | Description |
| :--- | :--- |
| [`crates/types`](crates/types/) | `linear struct Asset`, `EffectFootprint`, `AuthProof`, `EvmAddr`, `GenesisConfig` |
| [`crates/dag`](crates/dag/) | Multi-proposer uncertified DAG, equivocation checks, 2-round commit, property tests |
| [`crates/exec`](crates/exec/) | `StateView` & `SigVerifier` effects, parallel lane scheduler, commutative deltas, state root |
| [`crates/exosome`](crates/exosome/) | Optional post-quantum Exosome privacy commitments, nullifiers, and `receptor_tag`s |
| [`crates/evm`](crates/evm/) | 20-byte `EvmAddr` mapping and replay-protected cross-chain bridge adapter |
| [`crates/staking`](crates/staking/) | Stake-weighted validator pool, epoch rewards, and automated equivocation slashing |
| [`crates/custody`](crates/custody/) | Institutional M-of-N `ThresholdVault` (timelocked) and bounded `SessionCap`s |
| [`crates/rwa`](crates/rwa/) | Tokenized `YieldBond`s, `CompliancePolicy` KYC effect, and Proof-of-Reserve checks |
| [`crates/dex`](crates/dex/) | Constant-product `LiquidityPool` AMM with slippage protection for `HotDelta` lanes |
| [`crates/gov`](crates/gov/) | On-chain governance `Proposal`s with quorum, majority, and timelock enforcement |
| [`crates/node`](crates/node/) | Validator node CLI (`--sim` / `--serve <id> <port>`), JSON-RPC, and faucet |
| [`sdk`](sdk/) | TypeScript SDK (`VeinClient`, PQ session helpers, EVM bridge types) |
| [`.github/workflows/ci.yml`](.github/workflows/ci.yml) | Reproducible CI build, `SHA256SUMS.txt`, and SLSA build provenance attestation |

---

## Provenance, Security & Docs

- [WHITEPAPER.md](WHITEPAPER.md) — Protocol architecture, linear-type safety, PQC design, and `Exosome` privacy.
- [ROADMAP.md](ROADMAP.md) — Phased path from devnet prototype to audited mainnet.
- [SECURITY.md](SECURITY.md) — MITRE ATT&CK®, known exploit, and CVE mitigation matrix.
- [PROVENANCE.md](PROVENANCE.md) — Toolchain pins, `SHA256SUMS.txt` verification, and SLSA build attestation details.

## License

[MIT](LICENSE)
