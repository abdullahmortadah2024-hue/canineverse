/**
 * Voluntary Community Support via USDT on Polygon POS (POL / Chain ID 137).
 * Canineverse itself is 100% free for every user; no payment is ever required.
 */

export const USDT_POLYGON_DEPOSIT_ADDRESS = "0x7e0a502f96a52132a52c077c9fe4f0a8de572da0";
export const USDT_POLYGON_CONTRACT = "0xc2132D05D31c914a87C6611C10748AEb04B58e8F";
export const POLYGON_CHAIN_ID = 137;
const ERC20_TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

export interface UsdtTxVerificationResult {
  validFormat: boolean;
  verifiedOnChain: boolean;
  pendingConfirmation: boolean;
  amountUsdt: number | null;
  blockNumber: string | null;
  reason?: string;
}

export function isValidPolygonTxHash(txHash: string): boolean {
  return /^0x[0-9a-fA-F]{64}$/.test(txHash.trim());
}

/**
 * Verifies a submitted Polygon POS transaction hash against the official
 * Polygon USDT ERC-20 Transfer event targeting USDT_POLYGON_DEPOSIT_ADDRESS.
 */
export async function verifyPolygonUsdtTransfer(txHash: string): Promise<UsdtTxVerificationResult> {
  const cleanHash = txHash.trim().toLowerCase();
  if (!isValidPolygonTxHash(cleanHash)) {
    return {
      validFormat: false,
      verifiedOnChain: false,
      pendingConfirmation: false,
      amountUsdt: null,
      blockNumber: null,
      reason: "صيغة معرف المعاملة (TXID) غير صالحة؛ يجب أن يبدأ بـ 0x ويتكون من 66 محرفاً."
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const rpcRes = await fetch("https://polygon-rpc.com", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "eth_getTransactionReceipt",
        params: [cleanHash]
      })
    });
    clearTimeout(timer);

    if (!rpcRes.ok) {
      return {
        validFormat: true,
        verifiedOnChain: false,
        pendingConfirmation: true,
        amountUsdt: null,
        blockNumber: null
      };
    }

    const rpcJson = (await rpcRes.json()) as {
      result?: {
        status?: string;
        blockNumber?: string;
        logs?: Array<{ address?: string; topics?: string[]; data?: string }>;
      } | null;
    };

    const receipt = rpcJson?.result;
    if (!receipt) {
      return {
        validFormat: true,
        verifiedOnChain: false,
        pendingConfirmation: true,
        amountUsdt: null,
        blockNumber: null
      };
    }

    if (receipt.status !== "0x1") {
      return {
        validFormat: true,
        verifiedOnChain: false,
        pendingConfirmation: false,
        amountUsdt: null,
        blockNumber: receipt.blockNumber || null,
        reason: "المعاملة فشلت على شبكة Polygon ولم تكتمل."
      };
    }

    const targetContract = USDT_POLYGON_CONTRACT.toLowerCase();
    const expectedRecipientPadded = `0x${USDT_POLYGON_DEPOSIT_ADDRESS.slice(2).toLowerCase().padStart(64, "0")}`;

    let totalUnits = BigInt(0);
    for (const log of receipt.logs || []) {
      const addr = (log.address || "").toLowerCase();
      const topics = log.topics || [];
      if (
        addr === targetContract &&
        (topics[0] || "").toLowerCase() === ERC20_TRANSFER_TOPIC &&
        (topics[2] || "").toLowerCase() === expectedRecipientPadded &&
        log.data
      ) {
        totalUnits += BigInt(log.data);
      }
    }

    if (totalUnits <= BigInt(0)) {
      return {
        validFormat: true,
        verifiedOnChain: false,
        pendingConfirmation: false,
        amountUsdt: null,
        blockNumber: receipt.blockNumber || null,
        reason: "لم يُعثر في هذه المعاملة على تحويل USDT موجه إلى محفظة المنصة على شبكة Polygon (POL)."
      };
    }

    const wholeUnits = Number(totalUnits / BigInt(10000)) / 100;
    return {
      validFormat: true,
      verifiedOnChain: true,
      pendingConfirmation: false,
      amountUsdt: wholeUnits,
      blockNumber: receipt.blockNumber || null
    };
  } catch {
    return {
      validFormat: true,
      verifiedOnChain: false,
      pendingConfirmation: true,
      amountUsdt: null,
      blockNumber: null
    };
  }
}
