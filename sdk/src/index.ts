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
 * Zero-friction client-side session wallet for popup-free UX.
 * Generates a bounded local session key using Web Crypto without requiring a browser extension.
 */
export interface QuickSession {
  readonly keyId: number;
  readonly maxSpend: bigint;
  readonly remainingSteps: () => number;
  readonly nextAuthTokenHex: () => Promise<string>;
}

export async function createQuickSession(steps = 100, maxSpend = 10_000n): Promise<QuickSession> {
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
  return {
    keyId: Number(BigInt.asUintN(32, BigInt(Date.now()))),
    maxSpend,
    remainingSteps: () => Math.max(0, cursor + 1),
    nextAuthTokenHex: async () => {
      if (cursor < 0) {
        throw new Error("QuickSession exhausted — create a new session");
      }
      const preimage = chain[cursor--];
      return Array.from(preimage, (b) => b.toString(16).padStart(2, "0")).join("");
    },
  };
}

export function normalizeEvmAddress(addr: string): `0x${string}` {
  const clean = addr.toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(clean)) {
    throw new Error(`Invalid 20-byte EVM address: ${addr}`);
  }
  return clean as `0x${string}`;
}
