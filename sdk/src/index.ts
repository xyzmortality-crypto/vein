export interface VeinNodeStatus {
  chain_id: number;
  validator_id: number;
  genesis_hash: string;
  state_root: string;
  committed_round: number;
  committed_txs: number;
  lanes: number;
  executed_txs: number;
  hot_999: number;
  evm_bridged_777: number;
  exosomes: number;
}

export interface EvmBridgeDepositRequest {
  sourceChainId: number;
  evmSender: `0x${string}`;
  recipientAccount: number;
  amount: bigint;
  bridgeNonce: bigint;
}

export interface ExosomeSpendDescriptor {
  nullifierHex: string;
  commitmentHex: string;
  receptorTag: bigint;
}

export const DEVNET_CHAIN_ID = 77701;
export const DEVNET_GENESIS_HASH =
  "9adf4f9f84c644558e16e46f46710ca9aeb23aaef15c8a28ff9e36f98d6fb41a";

export class VeinClient {
  constructor(
    private readonly rpcUrl: string,
    private readonly expectedGenesisHash: string = DEVNET_GENESIS_HASH,
  ) {}

  /**
   * Fetch node status and verify that the node's genesis hash matches
   * the expected canonical chain provenance.
   */
  async getVerifiedStatus(): Promise<VeinNodeStatus> {
    const res = await fetch(`${this.rpcUrl}/status`);
    if (!res.ok) {
      throw new Error(`vein-node RPC error: ${res.status} ${res.statusText}`);
    }
    const status = (await res.json()) as VeinNodeStatus;
    if (status.genesis_hash !== this.expectedGenesisHash) {
      throw new Error(
        `Genesis provenance mismatch: expected ${this.expectedGenesisHash}, got ${status.genesis_hash}`,
      );
    }
    return status;
  }

  async rpcCall<T>(method: string, params: unknown[] = []): Promise<T> {
    const res = await fetch(`${this.rpcUrl}/rpc`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    if (!res.ok) {
      throw new Error(`vein-node RPC error: ${res.status} ${res.statusText}`);
    }
    const payload = (await res.json()) as { result?: T; error?: { code: number; message: string } };
    if (payload.error) {
      throw new Error(`JSON-RPC ${payload.error.code}: ${payload.error.message}`);
    }
    return payload.result as T;
  }

  async ethChainId(): Promise<string> {
    return this.rpcCall<string>("eth_chainId");
  }

  async ethBlockNumber(): Promise<string> {
    return this.rpcCall<string>("eth_blockNumber");
  }

  async ethGetBalance(address: `0x${string}`): Promise<string> {
    return this.rpcCall<string>("eth_getBalance", [address, "latest"]);
  }

  async getEvents(): Promise<{ chain_id: number; committed_round: number; executed_txs: number; exosomes: number }> {
    const res = await fetch(`${this.rpcUrl}/events`);
    if (!res.ok) {
      throw new Error(`vein-node /events error: ${res.status} ${res.statusText}`);
    }
    return (await res.json()) as { chain_id: number; committed_round: number; executed_txs: number; exosomes: number };
  }

  async submitTransfer(): Promise<{ accepted: boolean; committed_round: number; executed_txs: number }> {
    return this.rpcCall("vein_submitTransfer");
  }

  async requestFaucet(): Promise<{ funded: boolean; amount: number; committed_round: number }> {
    return this.rpcCall("vein_faucet");
  }
}

/**
 * EIP-3085 network parameters so any web app can add Vein to MetaMask in one click.
 */
export function getMetaMaskNetworkParams(rpcUrl = "http://localhost:8080/rpc") {
  return {
    chainId: `0x${DEVNET_CHAIN_ID.toString(16)}`,
    chainName: "Vein Devnet",
    nativeCurrency: { name: "Vein", symbol: "VEIN", decimals: 18 },
    rpcUrls: [rpcUrl],
  };
}

/**
 * Zero-friction client-side session wallet for popup-free UX,
 * bound by design to a single origin and strict anti-drainer limits.
 */
export interface QuickSession {
  readonly keyId: number;
  readonly origin: string;
  readonly maxSpend: bigint;
  readonly allowedTargets: readonly number[];
  readonly remainingSteps: () => number;
  readonly nextAuthTokenHex: (target: number, amount: bigint) => Promise<string>;
}

export type TxRiskAction =
  | "TRANSFER"
  | "DEX_SWAP"
  | "EXOSOME_SHIELD"
  | "RECOVERY_APPROVE"
  | "GUARDIAN_CHANGE"
  | "UNBOUNDED_SESSION";

export interface TxGuardInput {
  origin: string;
  action: TxRiskAction;
  target: number;
  amount: bigint;
  userBalance: bigint;
  maxSingleTxAmount?: bigint;
  allowedOrigins?: readonly string[];
}

export interface ClearSignSummary {
  safe: true;
  origin: string;
  summary: string;
  warning?: string;
}

/**
 * By-design anti-phishing origin check:
 * Blocks insecure HTTP (except localhost), punycode lookalike domains (`xn--`),
 * and origins outside an optional allowlist.
 */
export function assertSafeOrigin(origin: string, allowedOrigins?: readonly string[]): void {
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    throw new Error(`Blocked invalid origin: ${origin}`);
  }
  const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !isLocal) {
    throw new Error(`Blocked insecure non-HTTPS origin: ${origin}`);
  }
  if (url.hostname.includes("xn--")) {
    throw new Error(`Blocked potential punycode phishing domain: ${url.hostname}`);
  }
  if (allowedOrigins && allowedOrigins.length > 0 && !allowedOrigins.includes(url.origin)) {
    throw new Error(`Blocked untrusted origin: ${url.origin}`);
  }
}

/**
 * Pre-sign anti-drainer & anti-takeover guard.
 * Blocks account-takeover operations from standard dApp flows, blocks 90%+ wallet drains,
 * and produces a clear-signing summary before any key material is touched.
 */
export function guardTransactionIntent(input: TxGuardInput): ClearSignSummary {
  assertSafeOrigin(input.origin, input.allowedOrigins);

  if (
    input.action === "RECOVERY_APPROVE" ||
    input.action === "GUARDIAN_CHANGE" ||
    input.action === "UNBOUNDED_SESSION"
  ) {
    throw new Error(
      `Blocked high-risk account-takeover action (${input.action}) in standard app session`,
    );
  }

  if (input.amount <= 0n) {
    throw new Error("Blocked zero or negative transaction amount");
  }
  if (input.maxSingleTxAmount !== undefined && input.amount > input.maxSingleTxAmount) {
    throw new Error(
      `Blocked transaction exceeding per-tx safety cap (${input.amount} > ${input.maxSingleTxAmount})`,
    );
  }
  if (input.userBalance > 0n && input.amount * 10n >= input.userBalance * 9n) {
    throw new Error(
      `Blocked potential wallet drainer: attempts to move >=90% of balance (${input.amount}/${input.userBalance})`,
    );
  }

  return {
    safe: true,
    origin: input.origin,
    summary: `[${input.origin}] ${input.action} -> target #${input.target} amount=${input.amount}`,
  };
}

export async function createQuickSession(
  origin: string,
  allowedTargets: readonly number[],
  steps = 100,
  maxSpend = 10_000n,
): Promise<QuickSession> {
  assertSafeOrigin(origin);
  if (allowedTargets.length === 0) {
    throw new Error("By-design safety: QuickSession requires an explicit allowedTargets list");
  }

  const seed = new Uint8Array(32);
  globalThis.crypto.getRandomValues(seed);

  // Build a forward hash chain so each step reveals the previous preimage
  const chain: Uint8Array[] = [seed];
  for (let i = 0; i < steps; i++) {
    const prev = chain[chain.length - 1];
    const digest = await globalThis.crypto.subtle.digest("SHA-256", prev as BufferSource);
    chain.push(new Uint8Array(digest));
  }

  let cursor = chain.length - 2; // chain[chain.length - 1] is the anchored root
  let spent = 0n;
  return {
    keyId: Number(BigInt.asUintN(32, BigInt(Date.now()))),
    origin,
    maxSpend,
    allowedTargets,
    remainingSteps: () => Math.max(0, cursor + 1),
    nextAuthTokenHex: async (target: number, amount: bigint) => {
      if (!allowedTargets.includes(target)) {
        throw new Error(`Blocked target #${target}: not in session allowedTargets`);
      }
      if (amount <= 0n || spent + amount > maxSpend) {
        throw new Error(`Blocked spend ${amount}: exceeds session maxSpend ${maxSpend}`);
      }
      if (cursor < 0) {
        throw new Error("QuickSession exhausted — create a new session");
      }
      spent += amount;
      const preimage = chain[cursor--];
      return Array.from(preimage, (b) => b.toString(16).padStart(2, "0")).join("");
    },
  };
}

export interface PrivateDeviceAttestation {
  readonly deviceIdHashHex: string;
  readonly geoIpHashHex: string;
  readonly deviceCounter: number;
}

async function sha256Hex(domain: string, parts: string[]): Promise<string> {
  const payload = new TextEncoder().encode(`${domain}:${parts.join("|")}`);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", payload as BufferSource);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Derive opaque device-ID (serial + enclave) and geo/IP commitments client-side.
 * Raw serial numbers, IP addresses, and geolocation are never sent to public endpoints.
 */
export async function buildPrivateDeviceAttestation(params: {
  hardwareSerial: string;
  enclaveId: string;
  ipAddress: string;
  geoRegionCode: string;
  saltHex: string;
  deviceCounter: number;
}): Promise<PrivateDeviceAttestation> {
  if (params.deviceCounter <= 0) {
    throw new Error("Monotonic deviceCounter must be > 0");
  }
  const [deviceIdHashHex, geoIpHashHex] = await Promise.all([
    sha256Hex("vein-dev-v1", [params.hardwareSerial, params.enclaveId, params.saltHex]),
    sha256Hex("vein-geo-v1", [params.ipAddress, params.geoRegionCode, params.saltHex]),
  ]);
  return {
    deviceIdHashHex,
    geoIpHashHex,
    deviceCounter: params.deviceCounter,
  };
}

export type SecuritySeverity = "SAFE" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface RiskAssessment {
  readonly score: number; // 0 (safest) .. 100 (critical risk)
  readonly severity: SecuritySeverity;
  readonly allowExecution: boolean;
  readonly findings: readonly string[];
}

export interface NodeAuditReport {
  readonly healthy: boolean;
  readonly consensusConsistent: boolean;
  readonly committedRound: number;
  readonly stateRoot: string;
  readonly alerts: readonly string[];
}

/**
 * CertiK Skynet-style security & risk intelligence client built into `@vein-chain/sdk`.
 * Performs pre-transaction threat scoring, drainer/blocklist checks, and multi-validator
 * state-root divergence monitoring.
 */
export class VeinSecurityClient {
  constructor(
    private readonly blockedTargets: ReadonlySet<number> = new Set<number>(),
    private readonly allowedOrigins: readonly string[] = [],
  ) {}

  /**
   * Pre-execution risk scoring (0-100) combining origin checks, blocklist intel,
   * balance-drain heuristics, and privilege-escalation detection.
   */
  scoreTransactionRisk(input: TxGuardInput): RiskAssessment {
    const findings: string[] = [];
    let score = 0;

    try {
      assertSafeOrigin(
        input.origin,
        this.allowedOrigins.length > 0 ? this.allowedOrigins : undefined,
      );
    } catch (err) {
      findings.push(err instanceof Error ? err.message : "Untrusted origin");
      score += 60;
    }

    if (this.blockedTargets.has(input.target)) {
      findings.push(`Target #${input.target} is on the known drainer/exploit blocklist`);
      score += 90;
    }

    if (
      input.action === "RECOVERY_APPROVE" ||
      input.action === "GUARDIAN_CHANGE" ||
      input.action === "UNBOUNDED_SESSION"
    ) {
      findings.push(`High-risk privilege/takeover action: ${input.action}`);
      score += 85;
    }

    if (input.userBalance > 0n) {
      if (input.amount * 10n >= input.userBalance * 9n) {
        findings.push("Attempts to move >=90% of total balance (drainer pattern)");
        score += 75;
      } else if (input.amount * 2n >= input.userBalance) {
        findings.push("High-value transfer (>=50% of balance) — step-up verification advised");
        score += 30;
      }
    }

    const boundedScore = Math.min(100, score);
    let severity: SecuritySeverity = "SAFE";
    if (boundedScore >= 80) severity = "CRITICAL";
    else if (boundedScore >= 60) severity = "HIGH";
    else if (boundedScore >= 30) severity = "MEDIUM";
    else if (boundedScore > 0) severity = "LOW";

    return {
      score: boundedScore,
      severity,
      allowExecution: boundedScore < 60,
      findings,
    };
  }

  /**
   * Cross-check multiple validator RPC endpoints to detect consensus splits,
   * state-root divergence, or genesis provenance mismatches in real time.
   */
  async auditValidatorQuorum(
    rpcUrls: readonly string[],
    expectedGenesisHash: string = DEVNET_GENESIS_HASH,
  ): Promise<NodeAuditReport> {
    if (rpcUrls.length === 0) {
      throw new Error("auditValidatorQuorum requires at least one RPC URL");
    }
    const alerts: string[] = [];
    const statuses = await Promise.all(
      rpcUrls.map((url) => new VeinClient(url, expectedGenesisHash).getVerifiedStatus()),
    );

    const ref = statuses[0];
    let consensusConsistent = true;
    for (let i = 1; i < statuses.length; i++) {
      const s = statuses[i];
      if (s.committed_round === ref.committed_round && s.state_root !== ref.state_root) {
        consensusConsistent = false;
        alerts.push(
          `CRITICAL: state_root divergence at round ${ref.committed_round} (${ref.state_root} != ${s.state_root})`,
        );
      }
    }

    return {
      healthy: consensusConsistent && alerts.length === 0,
      consensusConsistent,
      committedRound: ref.committed_round,
      stateRoot: ref.state_root,
      alerts,
    };
  }
}

export function normalizeEvmAddress(addr: string): `0x${string}` {
  const clean = addr.toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(clean)) {
    throw new Error(`Invalid 20-byte EVM address: ${addr}`);
  }
  return clean as `0x${string}`;
}
