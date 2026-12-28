# Vein 120-Task Engineering & Launch Backlog

High-value tasks organized across 8 workstreams to take Vein from devnet prototype to institutional-grade L1.

---

## 1. Multi-Proposer DAG Consensus & P2P Networking (Tasks 1–15)
- [x] 1. Multi-proposer `DagState` with $2f+1$ quorum calculation
- [x] 2. 2-round Mysticeti-style leader anchor commit rule (`try_commit`)
- [x] 3. Equivocation detection (`DagError.Equivocation`)
- [x] 4. Verified parent digest checks (`DagError.UnknownParent`, `DagError.InvalidDigest`)
- [x] 5. Vertex DoS limits (`MAX_TXS_PER_VERTEX`, `parents <= 2N`)
- [x] 6. Permutation-invariance property test across honest nodes
- [x] 7. DAG epoch pruning (`DagState.prune_before`)
- [ ] 8. Live `pkg/quic` P2P vertex gossip transport between validator containers
- [ ] 9. Mutual-authenticated validator peer handshake (Noise/QUIC peer IDs)
- [ ] 10. Leader-rotation fallback & indirect anchor commit rule for stragglers
- [ ] 11. Stake-weighted quorum calculation wired to `vein_staking`
- [ ] 12. Equivocation evidence gossip & automated slashing trigger
- [ ] 13. Fast state-sync / snapshot catch-up for newly joining validators
- [ ] 14. Multi-region latency & packet-loss Byzantine chaos simulation (`std.sim`)
- [ ] 15. `pkg/verify` finite-state model check for consensus safety & liveness

## 2. Parallel Execution, Gas & State Management (Tasks 16–30)
- [x] 16. Static `EffectFootprint` (`reads`, `writes`, `deltas`) descriptor
- [x] 17. Conflict-free `partition_lanes` scheduler
- [x] 18. Commutative `HotDelta` aggregation for hot accounts
- [x] 19. Swappable `service StateView` effect
- [x] 20. Stateless `WitnessStateView` layer
- [x] 21. HashDoS-safe `std.SecureMap` (SipHash) batch maps
- [x] 22. Deterministic `compute_state_root` over sorted account keys
- [x] 23. `service GasMeter` deterministic compute metering & `OutOfGas` enforcement
- [x] 24. Structured `ChainEvent` emission per executed tx
- [x] 25. Multi-core `std.tasks` parallel lane execution across CPU cores (`PoolTasks` + `partition_sharded_lanes`)
- [ ] 26. `std.soa` + `std.simd` vectorized `HotDelta` batch aggregation
- [ ] 27. Persistent `pkg/kv` + WAL-backed `StateView` layer
- [ ] 28. Multi-dimensional dynamic base-fee + priority-tip fee market
- [ ] 29. Fee burn + proposer tip distribution wired to `StakingPool`
- [ ] 30. KZG/Merkle authenticated state-witness verification in `WitnessStateView`

## 3. Linear Assets & Token Standards (Tasks 31–45)
- [x] 31. Sealed `linear struct Asset` preventing double-spend and silent drops
- [x] 32. `mint_asset`, `split_asset`, `merge_assets`, `burn_asset`, `into_parts`
- [x] 33. Cross-denom merge guard (`AssetError.DenomMismatch`)
- [x] 34. Supply overflow guard (`AssetError.AmountOverflow`)
- [x] 35. Self-transfer inflation guard (`ExecError.SelfTransfer`)
- [ ] 36. Fungible token registry & metadata standard (`vein_token`)
- [ ] 37. Non-fungible linear asset (`linear struct NftAsset`) standard
- [ ] 38. Linear flash-loan receipt invariant (`FlashReceipt`)
- [x] 39. Canonical reference AMM / CLOB orderbook using `HotDelta`s (`vein_dex`)
- [ ] 40. Deterministic escrow & atomic swap module
- [ ] 41. Token decimal & rounding invariant property tests
- [ ] 42. Native fee-token gas payment deduction from sender balance
- [ ] 43. Sponsored / meta-transaction gas-payer capability
- [ ] 44. Zero-allocation hot-path `@budget(max_heap_allocs: 0)` verification
- [ ] 45. Token standard ABI & SDK bindings

## 4. Staking, Governance & Tokenomics (Tasks 46–60)
- [x] 46. `vein_staking` crate with `ValidatorInfo` and `StakingPool`
- [x] 47. Proportional epoch reward distribution (`distribute_rewards`)
- [x] 48. Automated 50% equivocation slashing & jailing (`slash_equivocation`)
- [ ] 49. Delegated staking & unbonding cooldown epochs
- [ ] 50. Slashing for extended validator downtime / liveness failure
- [ ] 51. Unjailing & validator rotation epoch transitions
- [ ] 52. Inflation schedule & fee-burn equilibrium simulation
- [x] 53. On-chain governance proposals with quorum & stake-weighted voting (`vein_gov`)
- [x] 54. Timelocked parameter & runtime upgrade execution (`vein_gov`)
- [ ] 55. Content-addressed protocol upgrade activation by epoch
- [ ] 56. Emergency circuit-breaker multisig with narrow scope & expiry
- [ ] 57. Treasury grant & ecosystem disbursement vault
- [ ] 58. Staking CLI commands (`vein-node stake`, `delegate`, `claim`)
- [ ] 59. Validator APR & commission rate tracking
- [ ] 60. Economic attack simulation (nothing-at-stake, cartel, long-range)

## 5. Institutional Custody & Compliance (Tasks 61–75)
- [x] 61. `vein_custody` crate with M-of-N `ThresholdVault`
- [x] 62. Duplicate-signer & unauthorized-signer rejection
- [x] 63. Round-based timelock enforcement (`TimelockActive`)
- [x] 64. Bounded `SessionCap` (`max_spend`, `expires_round`) for AI agents/HFT
- [ ] 65. PQC multisig aggregation for `ThresholdVault` approvals
- [x] 66. Role-based `Policy` effect for regulated institutional pools (`vein_rwa` `CompliancePolicy`)
- [ ] 67. Read-only auditor `receptor_key` export & verification
- [ ] 68. Encrypted compliance memo attachment for `Exosome` transfers
- [ ] 69. Daily/epoch velocity limits & circuit-breaker caps on vaults
- [ ] 70. WebAuthn / Passkey root key anchoring for `SessionCap`
- [ ] 71. Hardware Security Module (HSM) signing adapter
- [ ] 72. Custodian key-rotation without asset migration
- [x] 73. Proof-of-reserve / state-root attestation endpoint (`vein_rwa` `verify_proof_of_reserve`)
- [ ] 74. Institutional audit-log export (`CSV` / `JSON` via `ChainEvent`)
- [ ] 75. Custody SDK flows & integration tests

## 6. Post-Quantum Cryptography & `Exosome` Privacy (Tasks 76–90)
- [x] 76. Crypto-agile `AuthProof` & `service SigVerifier` effect
- [x] 77. 32-byte `HashChainPQ` preimage verification
- [x] 78. `Exosome` privacy crate (`vein_exosome`) with BLAKE3 commitments
- [x] 79. Nullifier derivation & double-spend rejection (`DuplicateNullifier`)
- [x] 80. 64-bit `receptor_tag` selective disclosure & scanning
- [ ] 81. Audited C/Rust FFI binding for `BLAKE3` (`allow_ffi: true`)
- [ ] 82. Audited C/Rust FFI binding for `PQClean` ML-DSA-44 & Falcon-512
- [ ] 83. Real hash-based STARK batch verifier (`PqStarkBatch`)
- [ ] 84. Client-side `wasm32-unknown-unknown` Exosome prover build
- [ ] 85. Shielded-to-shielded `Exosome` split & merge notes
- [ ] 86. Nullifier set Merkle/accumulator pruning & witness proofs
- [ ] 87. Constant-time secret handling & `volatile_zero` verification
- [ ] 88. Timing-side-channel audit of `SigVerifier` & `Exosome`
- [ ] 89. Browser demo for client-side `wasm32` Exosome encapsulation
- [ ] 90. Post-quantum signature migration policy test (sunsetting legacy auth)

## 7. EVM Compatibility & Cross-Chain Bridges (Tasks 91–105)
- [x] 91. 20-byte `EvmAddr` type & deterministic `to_vein_id()` mapping
- [x] 92. `translate_evm_transfer` into parallel `EffectFootprint`
- [x] 93. Replay-protected `EvmBridgeDeposit` (`DuplicateBridgeNonce`)
- [x] 94. `eth_chainId`, `eth_blockNumber`, `eth_getBalance` JSON-RPC handlers
- [ ] 95. `eth_sendRawTransaction` RLP/EIP-1559 decoder & signer recovery
- [ ] 96. `eth_getTransactionReceipt` & `eth_getLogs` mapped from `ChainEvent`
- [ ] 97. Canonical Ethereum/Arbitrum/Base/AVAX lock-and-mint bridge contracts (Solidity)
- [ ] 98. Bridge withdrawal (`EvmBridgeWithdraw`) with fraud/light-client proofs
- [ ] 99. Multi-relayer threshold attestation for bridge messages
- [ ] 100. MetaMask / WalletConnect custom network & signing verification
- [ ] 101. ERC-20 <-> `linear struct Asset` canonical token mapper
- [ ] 102. Bridge rate-limiter & per-epoch TVL cap
- [ ] 103. Foundry / Hardhat compatibility test suite against `vein-node`
- [ ] 104. Cross-chain replay & reorg-safety adversarial tests
- [ ] 105. Bridge relayer CLI & monitoring alerts

## 8. Supply Chain, Tooling, Explorer & Operations (Tasks 106–120)
- [x] 106. Canonical `GenesisConfig.devnet()` & `genesis_hash` verification
- [x] 107. Reproducible non-root `Dockerfile` (`UID 10001`)
- [x] 108. Hardened 4-node `docker-compose.yml` (`read_only`, `cap_drop: ALL`)
- [x] 109. GitHub Actions CI + `SHA256SUMS.txt` + SLSA build provenance
- [x] 110. MITRE ATT&CK® & CVE threat model (`SECURITY.md`)
- [x] 111. Technical whitepaper (`WHITEPAPER.md`) & roadmap (`ROADMAP.md`)
- [x] 112. `@vein-chain/sdk` TypeScript client with provenance verification
- [ ] 113. OpenTelemetry & Prometheus metrics (`pkg/otel`, `pkg/metrics`)
- [ ] 114. PostgreSQL/SQLite block & transaction indexer (`pkg/sql`)
- [ ] 115. Public Block Explorer web UI (blocks, txs, Exosomes, bridge status)
- [ ] 116. Automated testnet faucet with rate-limiting
- [ ] 117. Continuous property & fuzz testing (`blood test --fuzz`) in CI
- [x] 118. Performance benchmarking harness (`vein-node --bench` TPS & latency)
- [ ] 119. External third-party security audit & bug bounty launch
- [ ] 120. Public incentivized testnet & mainnet genesis ceremony
