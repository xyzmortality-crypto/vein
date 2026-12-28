# Vein: A High-Throughput, Post-Quantum-Ready Layer-1 Blockchain in Blood

**Version:** 0.1 (Devnet Specification)  
**Repository:** [github.com/xyzmortality-crypto/vein](https://github.com/xyzmortality-crypto/vein)

---

## Abstract

High-throughput Layer-1 blockchains face a recurring set of structural trade-offs: single-leader architectures saturate one node's network ingress and serialize on hot state; sub-sampled consensus protocols trade finality latency or fragment liquidity across isolated subnets; and naive post-quantum cryptography (PQC) bloats block sizes by an order of magnitude.

**Vein** resolves these bottlenecks by co-designing the blockchain protocol with the **Blood** systems programming language (`blood-lang.org`). By leveraging Blood's **typed algebraic effects**, **linear types**, **zero-garbage-collector native LLVM execution**, and **freestanding `wasm32` compilation**, Vein achieves:

1. **Multi-Proposer Uncertified DAG Consensus** with 2-round finality and verified causal ordering.
2. **Effect-Partitioned Parallel Execution** with **commutative `HotDelta` lanes**, eliminating speculative rollbacks and hot-account write locks.
3. **Compile-Time Asset Safety** via sealed `linear struct Asset` types—preventing double-spends, cross-denom confusion, and dropped funds at compile time.
4. **Post-Quantum Crypto-Agility Without Block Bloat** using 32-byte `HashChainPQ` session preimages and constant-size `PqStarkBatch` proofs.
5. **Optional `Exosome` Privacy** using hash-only commitments, nullifiers, and 64-bit `receptor_tag` selective disclosure in a dedicated lane that never slows public throughput.
6. **EVM Address & Bridge Compatibility** allowing existing Ethereum/EVM ecosystems to bridge liquidity into Vein's parallel execution engine.

---

## 1. Motivation: Breaking Existing L1 Ceilings

| Bottleneck | Legacy Approach | Vein's Blood-Native Solution |
| :--- | :--- | :--- |
| **Ingress Saturation** | Single-leader block/shred propagation bottlenecks on one validator's NIC/CPU. | **Multi-Proposer Uncertified DAG:** Every validator streams batches in parallel; network ingress scales with $N$ validators. |
| **Hot-State Contention** | Exclusive account write locks serialize AMMs/orderbooks; optimistic concurrency pays rollback penalties. | **Static `EffectFootprint` + Commutative `HotDelta`s:** Disjoint state runs in parallel lanes; hot keys aggregate commutative deltas without locks. |
| **Finality & Fragmentation** | Sub-sampled voting takes ~1–2s; scaling via subnets fragments liquidity. | **2-Round DAG Commit + Effect Shards:** Sub-second finality target on a single shared liquidity layer. |
| **PQC Block Bloat** | Raw ML-DSA (~2.4 KB) or SLH-DSA (~8–49 KB) signatures multiply block size by 30x–100x. | **`HashChainPQ` (32 B) + `PqStarkBatch`:** 32-byte hash-chain session auth for hot paths and constant-size hash-based STARK batch proofs for general txs. |
| **All-or-Nothing Privacy** | Global ZK proving slows down every user; separate privacy chains isolate liquidity. | **Optional `Exosome` Lane:** Client-side `wasm32` encapsulation into hash-only commitments/nullifiers verified in a separate lane. |

---

## 2. Protocol Architecture

### 2.1 Linear-Type Native Assets (`vein_types`)
In Vein, digital value is represented as a sealed `linear struct Asset { denom_id: u64, amount: u64 }` inside `vein_types`. Blood's linear type checker enforces *at compile time* that an `Asset` cannot be duplicated (no double-spend) and cannot be silently dropped (no lost funds). Value transfers and mutations occur only through explicit, overflow-checked transitions (`mint_asset`, `split_asset`, `merge_assets`, `burn_asset`, `into_parts`) that enforce `AssetError.DenomMismatch` and `AssetError.AmountOverflow`.

### 2.2 Multi-Proposer Uncertified DAG (`vein_dag`)
For a validator set of size $N = 3f + 1$ with quorum $Q = 2f + 1$:
- Validators continuously propose `DagVertex` objects containing batches of transactions and references (`VertexRef`) to round $r - 1$.
- Every incoming vertex undergoes deterministic admission checks:
  - **Bounds & DoS limits:** `author < N`, `txs.len() <= 10_000`, `parents.len() <= 2N`.
  - **Digest integrity:** `v.digest == compute_vertex_digest(...)` (`DagError.InvalidDigest`).
  - **Equivocation rejection:** At most one distinct digest per `(round, author)` (`DagError.Equivocation`).
  - **Verified parent quorum:** Every parent in `round - 1` must exist in the DAG with a matching digest (`DagError.UnknownParent`), spanning at least $Q$ distinct authors (`DagError.InsufficientParents`).
- **2-Round Commit Rule:** A round-$r$ leader anchor `(r, r % N)` commits once round $r + 2$ accumulates $\ge Q$ vertices whose round-$r+1$ parents reference the anchor. Committed vertices are linearized deterministically by `(round, author)`.

### 2.3 Effect-Partitioned Parallel Execution (`vein_exec`)
Transactions declare a static `EffectFootprint { reads, writes, deltas }`:
- `partition_lanes` groups non-exosome transactions with disjoint `reads`/`writes` into conflict-free parallel `Lane`s.
- Transactions touching hot `deltas` keys do not conflict with each other and pack into the same parallel lane.
- `execute_lane` operates purely through Blood's typed effects:
  - `service StateView` (`get_balance`, `has_nullifier`): allows the exact same execution code to run against in-memory state, NVMe KV storage, or stateless KZG/Merkle witness handlers.
  - `service SigVerifier` (`verify_auth`): provides epoch-level post-quantum crypto-agility.
- `apply_batches` atomically applies disjoint writes, aggregates commutative `deltas`, records unique nullifiers, and computes a deterministic BLAKE3 **state root** (`compute_state_root`) over sorted account keys.

---

## 3. Post-Quantum Security & `Exosome` Privacy

### 3.1 Crypto-Agility Without Block Bloat
Vein's `AuthProof` decouples transaction authorization from block storage:
- **`HashChainPQ { key_id, preimage }`:** Clients anchor a session root once and authenticate subsequent high-frequency transactions with a **32-byte BLAKE3 preimage** (`blake3_hash_chain_step(preimage) == anchor`). This is post-quantum secure, half the size of Ed25519, and requires zero ZK proving.
- **`PqStarkBatch { batch_id }`:** General PQC signatures (ML-DSA-44 / Falcon-512) are verified at the DAG ingress edge and folded into a constant-size hash-based STARK proof per batch.

### 3.2 `Exosome` Privacy Vesicles (`vein_exosome`)
Inspired by biological exosomes—lipid-bilayer vesicles that carry protected cargo through the bloodstream and deliver only to cells with matching surface receptors—`vein_exosome` lets users encapsulate any linear `Asset` client-side (`wasm32-unknown-unknown`):
- **Commitment:** $H(\texttt{0x10} \parallel \text{denom\_id} \parallel \text{amount} \parallel \text{blinding})$
- **Nullifier:** $H(\texttt{0x11} \parallel \text{sk} \parallel \text{commitment})$ (prevents double-spends)
- **Receptor Tag:** 64-bit $H(\texttt{0x12} \parallel \text{receptor\_key} \parallel \text{commitment})[0..8]$ (enables fast client-side scanning and optional read-only audit disclosure)

Because all primitives are hash-based (no elliptic curves or pairings), `Exosome` privacy is **post-quantum by design** and executes in a dedicated lane without slowing public DeFi.

---

## 4. EVM Compatibility & Cross-Chain Bridging (`vein_evm`)
To bridge liquidity from Ethereum, Arbitrum, Base, and Avalanche C-Chain without inheriting sequential EVM execution:
- 20-byte `EvmAddr` values deterministically map into Vein's high 64-bit account space (`| 0x8000000000000000`).
- `translate_evm_transfer` converts EVM-addressed transfers into Vein transactions with static `EffectFootprint`s for parallel lane execution.
- `build_bridge_deposit` creates replay-protected cross-chain deposits (`bridge_replay_key(source_chain_id, bridge_nonce)`), rejecting duplicate nonces with `ExecError.DuplicateBridgeNonce`.

---

## 5. Security, Provenance & Current Boundaries
Full MITRE ATT&CK®, CWE, and blockchain exploit mappings are maintained in [SECURITY.md](SECURITY.md), and build/toolchain provenance is documented in [PROVENANCE.md](PROVENANCE.md). As an early `blood 0.0.25` devnet, Vein's built-in `std.hash` primitives are pre-alpha and unaudited; audited C/Rust FFI bindings (`BLAKE3`, `PQClean`, STARK verifier) are required before mainnet value transfer.
