# Vein — High-Throughput, PQC-Ready Blood-Native Blockchain

Vein is a Layer-1 blockchain designed around Blood's **typed algebraic effects**, **linear types**, **zero-GC native LLVM execution**, and **freestanding `wasm32` targets** to exceed Solana's single-leader ingress ceiling and Avalanche's sub-sampled finality latency, with **optional post-quantum Exosome privacy**.

## Workspace Layout

- [`crates/types`](crates/types/) (`vein_types`): Linear assets (`linear struct Asset`), static `EffectFootprint` descriptors (`reads`, `writes`, `deltas`), `AuthProof` (PQC crypto-agility), `Exosome`, and `Tx`.
- [`crates/dag`](crates/dag/) (`vein_dag`): Multi-proposer uncertified DAG mempool and 2-round BFT commit rule.
- [`crates/exec`](crates/exec/) (`vein_exec`): Effect-partitioned parallel lane scheduler (`StateView`, `SigVerifier`), commutative delta aggregator for hot accounts, and dual-lane public/Exosome execution.
- [`crates/exosome`](crates/exosome/) (`vein_exosome`): Client-side Exosome privacy vesicles (BLAKE3 commitments, nullifiers, and 64-bit `receptor_tag` selective disclosure).
- [`crates/node`](crates/node/) (`vein_node`): Validator node entry point, storage/PQC effect handlers, and deterministic simulation harness.

## Core Design Pillars

1. **Multi-Proposer Uncertified DAG (Beats Solana Single-Leader Bottleneck):**
   Every validator streams transaction batches in parallel, scaling network ingress with validator count and committing in 2 network round-trips (<200ms).
2. **Effect-Partitioned + Commutative Delta Execution (Beats Sealevel & EVM):**
   Static `EffectFootprint` metadata partitions transactions into conflict-free parallel lanes with zero speculative rollbacks. Hot accounts (e.g. AMMs/orderbooks) use commutative `deltas` aggregated in parallel rather than exclusive write locks.
3. **PQC-Ready Without Block-Size Bloat (`AuthProof` + `SigVerifier`):**
   - `HashChainPQ`: 32-byte BLAKE3 preimages against anchored session roots (post-quantum, zero proving overhead, faster than Ed25519).
   - `PqStarkBatch`: Constant-size hash-based STARK batch proofs folded off-chain at the DAG edge so raw PQC signatures never bloat committed blocks.
4. **Exosome Privacy Lane (Optional, Post-Quantum, Zero Public Slowdown):**
   Just as biological exosomes encapsulate sensitive cargo in a lipid bilayer as they travel through the bloodstream and deliver only to cells with matching surface receptors, `vein_exosome` lets users encapsulate linear `Asset`s client-side (`wasm32`) into hash-only commitments, nullifiers, and 64-bit `receptor_tag`s—executed in a dedicated lane without slowing public throughput.
