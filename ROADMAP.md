# Vein Roadmap

## Phase 0: Core Prototype & Provenance Foundation (Completed)
- [x] **Core Crates:** `vein_types` (linear `Asset`, `EffectFootprint`, `AuthProof`, `EvmAddr`, `GenesisConfig`), `vein_dag` (multi-proposer DAG + 2-round commit), `vein_exec` (`StateView`/`SigVerifier` effects, parallel lanes, commutative `HotDelta`s, deterministic state root), `vein_exosome` (hash-only privacy), `vein_evm` (EVM address & bridge adapter), and `vein_node`.
- [x] **Security & Hardening:** Self-transfer, overflow, cross-denom, ghost-parent, tampered-digest, and HTTP route protections + 20 passing unit/property/adversarial tests.
- [x] **Supply Chain & Containers:** Reproducible non-root `Dockerfile`, `read_only` + `cap_drop: [ALL]` 4-node `docker-compose.yml`, TypeScript SDK scaffold (`sdk/`), [SECURITY.md](SECURITY.md), [PROVENANCE.md](PROVENANCE.md), and GitHub Actions CI with `SHA256SUMS.txt` + SLSA attestation.

---

## Phase 1: Multi-Node Networked Devnet (In Progress)
- [x] **Gas Metering Effect (`GasMeter`):** Deterministic gas accounting per `TxOp` (`HotDelta`, `Transfer`, `EvmBridgeDeposit`, `ExosomeSpend`) with `ExecError.OutOfGas`.
- [x] **Live Transaction Submission RPC:** `POST /rpc` supporting `eth_chainId`, `eth_blockNumber`, `vein_status`, and `vein_submitTransfer` wired into `@vein-chain/sdk`.
- [ ] **P2P DAG Gossip:** Connect the 4 `vein-node` containers over `pkg/quic` / TCP so validators exchange live `DagVertex` messages across the network rather than in-process simulation.
- [ ] **Persistent Storage Handler:** Implement a `pkg/kv` + WAL-backed `StateView` layer so validator state and nullifier sets survive restarts.
- [ ] **Client-Side `wasm32` Wallet:** Compile `vein_exosome` and `HashChainPQ` key-stepping to `wasm32-unknown-unknown` with a minimal browser demo.

---

## Phase 2: Public Incentivized Testnet & Cryptographic Hardening (In Progress)
- [x] **HashDoS & Epoch Pruning:** Migrated `StateDeltaBatch` hot maps to `std.SecureMap` (SipHash) and added `DagState.prune_before()` epoch pruning.
- [x] **Stateless Witness Mode:** Implemented `WitnessStateView` proving `execute_lane` runs identically without full local state.
- [ ] **Audited FFI Cryptography:** Bind audited C/Rust implementations of `BLAKE3`, `PQClean` (ML-DSA-44 / Falcon-512), and a hash-based STARK batch verifier via Blood FFI (`allow_ffi: true`).
- [ ] **Formal Model Checking & Fuzzing:** Add `pkg/verify` finite-state model checks for consensus safety/liveness and continuous `blood test --fuzz` in CI.

---

## Phase 3: Mainnet Readiness & Ecosystem Launch
- [ ] **Independent Security Audit:** External audit of consensus, FFI crypto boundaries, bridge replay logic, and `Exosome` circuit/verification.
- [ ] **EVM Bridge Relayer Network:** Productionize cross-chain bridge lock-and-mint relayers for Ethereum, Arbitrum, Base, and Avalanche C-Chain.
- [ ] **Validator & Developer Tooling:** Public testnet faucet, block explorer API, `@vein-chain/sdk` v1.0, and decentralized validator onboarding.
