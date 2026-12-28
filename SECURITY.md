# Vein Security Policy, Threat Model & Hardening Matrix

> **Scope & Honesty Disclosure:** Vein is an early devnet (`blood 0.0.25`). No software can claim immunity to all zero-days; this document maps **MITRE ATT&CK®**, **known blockchain/DeFi exploit classes**, and **common CVE classes** to concrete controls implemented today and remaining items required before public mainnet.

---

## 1. MITRE ATT&CK® Coverage (Node, Runtime & Supply Chain)

| MITRE Technique | Attack Vector | Vein Control | Status |
| :--- | :--- | :--- | :--- |
| **T1195.002** Supply Chain Compromise | Malicious compiler/dependency or tampered release binary | Fail-closed SHA-256 toolchain install (`install.sh`), `SHA256SUMS.txt`, SLSA provenance (`actions/attest-build-provenance@v2` in [ci.yml](.github/workflows/ci.yml)), canonical `GenesisConfig.genesis_hash()` | **Implemented** |
| **T1611 / T1068** Escape to Host / PrivEsc | Compromised validator container gaining root or host capabilities | Dedicated non-root `vein` user (UID `10001`) in [Dockerfile](Dockerfile); `read_only: true`, `cap_drop: [ALL]`, `no-new-privileges:true` in [docker-compose.yml](docker-compose.yml) | **Implemented** |
| **T1499** Endpoint Denial of Service | Oversized DAG vertices, ghost parents, or malformed HTTP requests | `MAX_TXS_PER_VERTEX = 10_000`, `parents <= 2N`, `http_response_for` method/route allowlist + `4096`B read cap | **Implemented** |
| **T1499.004** Algorithmic Complexity (HashDoS) | Crafted colliding keys against unseeded hash tables | `StateDeltaBatch` (`writes`, `deltas`), `balances`, and `PeerGuard` all use `std.SecureMap` (SipHash) | **Implemented** |
| **T1565** Data Manipulation | Tampered vertex digests, non-deterministic execution, or fake state roots | `DagError.InvalidDigest`, `DagError.UnknownParent`, deterministic `compute_state_root` over sorted keys, static `StateView`/`SigVerifier` effects | **Implemented** |
| **T1557 / T1040** MitM / Eavesdropping | Unauthenticated P2P gossip or RPC spoofing | `VeinClient.getVerifiedStatus()` checks `genesis_hash`; full P2P QUIC/Noise mutual auth + TLS (`audited FFI`) needed for multi-host WAN | **Partial (Devnet)** |

---

## 2. Known Blockchain Exploits & CVE Classes

| Exploit / CVE Class | Historical Example / Mechanism | Vein Mitigation | Status |
| :--- | :--- | :--- | :--- |
| **Self-Transfer Inflation** | `from == to` reading pre-debit balance and crediting `balance + amount` | `ExecError.SelfTransfer` & `ExecError.ZeroAmount` enforced in `execute_lane` ([crates/exec/lib.blood](crates/exec/lib.blood)) | **Mitigated & Tested** |
| **Integer Overflow / Underflow (CWE-190)** | Wrapping `u64` balances or token supply minting | Checked bounds (`AssetError.AmountOverflow`, `ExecError.BalanceOverflow`, `ExecError.InsufficientBalance`, `ExecError.NegativeHotBalance`) | **Mitigated & Tested** |
| **Cross-Asset / Type Confusion** | Merging or swapping mismatched token denoms | `Asset` is a sealed `linear struct` in `vein_types`; `merge_assets` enforces `AssetError.DenomMismatch` | **Mitigated & Tested** |
| **Reentrancy / Double-Spend / Dropped Funds** | Recursive calls draining pools or duplicating/losing tokens | No ambient mutable state in contracts; `linear struct Asset` cannot be copied or dropped (compile-time error) | **Mitigated by Type System** |
| **Bridge Replay / Forged Deposit (Wormhole/Ronin class)** | Replaying a bridge deposit nonce or forging cross-chain messages | `bridge_replay_key(source_chain_id, bridge_nonce)` checked against `StateView` + `batch.new_nullifiers` (`ExecError.DuplicateBridgeNonce`); audited FFI verifier required for mainnet relayers | **Replay Mitigated; Mainnet Relayer Auth Tracked** |
| **Byzantine Equivocation & Ghost Parents** | Validator signing two vertices for `(round, author)` or faking parent quorum | `DagError.Equivocation`, `DagError.UnknownParent`, `Set<u64>` distinct-author quorum check | **Mitigated & Tested** |
| **Memory Corruption (CWE-119/416/787)** | Buffer overflows, UAF, double-free in C/C++ node clients | Blood compile-time ownership checking, zero `unsafe` in `.blood`, zero GC pauses | **Mitigated by Language** |
| **Quantum / Shor's Algorithm** | Breaking ECDSA/Ed25519/BLS signatures and pairing SNARKs | `AuthProof.HashChainPQ` (32B BLAKE3), `AuthProof.PqStarkBatch`, and hash-only `Exosome` commitments/nullifiers | **Architecture Ready** |
| **Unaudited Pre-Alpha Crypto** | Blood `0.0.25` `std.crypto` / `std.hash` explicitly marked unaudited | Disclosed in [PROVENANCE.md](PROVENANCE.md); swap via `allow_ffi: true` to audited `BLAKE3` + `PQClean` ML-DSA/Falcon before mainnet | **Tracked for Mainnet** |

---

## 3. Social Engineering & Autonomous Agentic Attack Guardrails

| Threat | Mechanism | Vein Control | Status |
| :--- | :--- | :--- | :--- |
| **Blind Signing / UI Spoofing** *(Bybit / Safe{Wallet} class)* | Compromised frontend swaps destination/amount while displaying benign UI | `compute_clear_intent` / `verify_clear_intent` binds `(action_code, target, amount, nonce)` into a hardware-signed BLAKE3 intent digest; `ThresholdVault` M-of-N + timelocks | **Implemented & Tested** |
| **Prompt-Injected / Compromised AI Agent** | Malicious memo/webpage tricks an agent into draining funds or sending to an attacker | `SessionCap` enforces `allowed_targets` (target allowlist), `max_per_round` (velocity limit), `max_spend`, and `expires_round` | **Implemented & Tested** |
| **Guardian / Support Social Engineering** | Attacker tricks or bribes a recovery guardian to rotate investor keys | `MfaVestingVault` requires M-of-N guardians + `recovery_delay_rounds` challenge window; live primary key can immediately `cancel_recovery()` | **Implemented & Tested** |
| **Validator Reward Redirect** | Attacker attempts to claim another validator's rewards | `StakingPool.claim_rewards` requires `reward_key_anchor`, `claim_nonce`, and pays strictly to pre-registered `reward_destination` | **Implemented & Tested** |
| **Mass Extraction / Automated Drain** | High-speed exploit drains bridge or treasury before human response | `CircuitBreaker` caps per-epoch outflow (`max_epoch_extraction`) and auto-freezes outflows; `StateCheckpoint` supports governance rollback | **Implemented & Tested** |
| **Browser Drainer Links & Phishing** | Malicious dApp tricks user into 100% wallet drain, punycode phishing, or takeover ops | `@vein-chain/sdk` enforces `assertSafeOrigin` (blocks `xn--` / HTTP), `guardTransactionIntent` (blocks >=90% drains & takeover ops), and origin-bound `QuickSession` allowlists | **Implemented (SDK)** |
| **Device Cloning, SIM Swaps & Geo/IP Spoofing** | Cloned software keys, SIM swaps, or foreign IP/device takeovers | Zero SMS/phone recovery; `MfaVestingVault` enforces opaque `enrolled_device_id` (serial+enclave hash), monotonic `last_device_counter`, and `enrolled_geo_ip` hold (`TelemetryAnomalyHold`) without exposing raw serials/IPs/geo on public endpoints | **Implemented & Tested** |

---

## 4. Immunefi Top 10 Web3 Vulnerability Cross-Reference

1. **Improper Input Validation:** `ZeroAmount`, `ZeroInput`, `InvalidDigest`, `UnknownParent`, `http_response_for` allowlist (**Implemented & Tested**).
2. **Incorrect Calculation:** `DenomMismatch`, `AmountOverflow`, `BalanceOverflow`, `SelfTransfer` (**Implemented & Tested**).
3. **Oracle / Price Manipulation:** `SlippageExceeded` in `vein_dex`; **TWAP / medianized oracle feeds** tracked for lending/perps mainnet.
4. **Weak Access Control:** `ThresholdVault`, `MfaVestingVault` (2FA + device/geo hashes), `CompliancePolicy`, `StakingPool.claim_rewards` (**Implemented & Tested**).
5. **Replay / Signature Malleability:** `DuplicateBridgeNonce`, `DuplicateNullifier`, `claim_nonce`, `mfa_nonce`, `ClonedCounterDetected` (**Implemented & Tested**).
6. **Rounding Errors:** `vein_dex` ceiling fee rounding + `ZeroOutput` guard (**Implemented & Tested**).
7. **Reentrancy:** Eliminated by `linear struct Asset` and absence of ambient mutable contract state (**Mitigated by Language**).
8. **Frontrunning / MEV:** `CommitRevealBeacon` for unbiased RNG; encrypted/threshold mempool ordering tracked for DEX mainnet.
9. **Business Logic / Flash-Loan Governance:** `Proposal.snapshot_round` (`FlashLoanVoteRejected`) + `eta_round` timelock (**Implemented & Tested**).
10. **Trusting Trust / Infrastructure & Keys:** SLSA CI provenance, non-root `read_only` containers, `assertSafeOrigin`, `guardTransactionIntent`, 256-bit salts (**Implemented**; audited FFI crypto tracked for mainnet).

---

## 5. Pre-Mainnet Hardening Checklist

Before inviting external stake or real value:
1. Replace pre-alpha `std.hash.blake3` and stubbed `PqStarkBatch` checks with **audited C/Rust FFI** (`BLAKE3`, `PQClean` ML-DSA-44 / Falcon-512, and a real hash-based STARK verifier).
2. Migrate all untrusted-key mempool/RPC hash tables to **`std.SecureMap`** (SipHash) to eliminate HashDoS.
3. Add **per-transaction gas/compute metering** (`GasMeter` effect) and epoch-based DAG state pruning.
4. Enable **mutual-authenticated P2P QUIC** between validators and run continuous fuzzing (`blood test --fuzz`) + `pkg/verify` model checking on consensus transitions.
5. Engage an independent third-party security audit.

## Reporting a Vulnerability
Please report security issues privately via GitHub Security Advisories on `xyzmortality-crypto/vein` rather than opening a public issue.
