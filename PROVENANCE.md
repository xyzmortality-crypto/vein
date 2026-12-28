# Vein Build & Cryptographic Provenance

## Toolchain Pin
- **Language:** Blood `0.0.25` (store vintage `#e480e909`)
- **Installer:** `anomalyco/blood/tools/install/install.sh --version 0.0.25` (fail-closed `SHA256SUMS.txt` verification)
- **Host Target:** `linux-x86_64` (`clang` 18 + `lld`)

## Cryptographic Boundary (Pre-Alpha Disclosure)
- Vein's devnet uses Blood's `std.hash.blake3` for vertex digests, state-root commitments, `HashChainPQ` preimage verification, and `Exosome` commitments/nullifiers.
- Per Blood's `0.0.25` release notes, Blood's built-in `std.crypto` and `std.hash` implementations are **unaudited pre-alpha**. Before carrying real economic value on a public mainnet, replace or wrap critical primitives with audited C/Rust FFI (`BLAKE3` C/ASM, `PQClean` ML-DSA-44 / Falcon-512, and audited hash-based STARK verifiers).

## Reproducing the Binary & Checksums
```sh
docker build -t vein-node:devnet .
sha256sum /usr/local/bin/vein-node
```
Every tagged release on GitHub Actions publishes `vein-node`, `SHA256SUMS.txt`, and a SLSA build provenance attestation (`actions/attest-build-provenance`).
