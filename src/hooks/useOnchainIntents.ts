// useOnchainIntents - 100% onchain data loading with pagination and caching
import { useEffect, useState } from 'react';
import { useBlockNumber, usePublicClient } from 'wagmi';
import { formatUnits, zeroAddress } from 'viem';
import { useAppKitAccount } from '@reown/appkit/react';

import {
  RECORR_HOOK_ADDRESS,
  RECORR_HOOK_ABI,
  POOL_ID,
  DEPLOY_BLOCK,
  MAX_BLOCK_RANGE,
} from '../config/contracts';

import type { Intent, IntentStatus } from '../types';

const CHUNK_SIZE = 200;               // multicall chunk (intents)
const LOG_RANGE = MAX_BLOCK_RANGE;    // Use configured max block range
const DEFAULT_LOOKBACK = 200_000n;    // Default lookback for events

function cacheKey(chainId: number, hook: string, intentId: bigint, field: 'createdAt' | 'settledAt' | 'amountOut') {
  return `recorr:${chainId}:${hook.toLowerCase()}:intent:${intentId.toString()}:${field}`;
}

function readCacheNumber(key: string): number | null {
  try {
    const v = localStorage.getItem(key);
    if (!v) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

function writeCacheNumber(key: string, value: number) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Silently fail if localStorage is not available
  }
}

function readCacheBigint(key: string): bigint | null {
  try {
    const v = localStorage.getItem(key);
    if (!v) return null;
    return BigInt(v);
  } catch {
    return null;
  }
}

function writeCacheBigint(key: string, value: bigint) {
  try {
    localStorage.setItem(key, value.toString());
  } catch {
    // Silently fail if localStorage is not available
  }
}

type Options = {
  /** Filter by user (reduces memory, but still reads onchain) */
  owner?: `0x${string}`;
  /** Filter by pool */
  poolId?: `0x${string}`;
  /** For OperatorPage: only pending */
  onlyPending?: boolean;
  /** If your contract is old, increase this or use DEPLOY_BLOCK */
  lookbackBlocks?: bigint;
};

export function useOnchainIntents(options: Options = {}) {
  const { owner, poolId = POOL_ID as `0x${string}`, onlyPending, lookbackBlocks = DEFAULT_LOOKBACK } = options;

  const publicClient = usePublicClient();
  const { address } = useAppKitAccount();
  const { data: blockNumber } = useBlockNumber({ watch: true });

  const [intents, setIntents] = useState<Intent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chainId = publicClient?.chain?.id ?? 11155111;

  // For USDC/BOB demo: both 6 decimals
  const decimals0 = 6;
  const decimals1 = 6;

  // Helper: fetch logs (IntentCreated + IntentSettled) with pagination
  const fetchEventMaps = async (intentIds: bigint[]) => {
    if (!publicClient || intentIds.length === 0) {
      return { 
        createdAtById: new Map<string, number>(), 
        settledAtById: new Map<string, number>(), 
        amountOutById: new Map<string, bigint>() 
      };
    }

    const latest = await publicClient.getBlockNumber();
    const fromStart = latest > lookbackBlocks ? (latest - lookbackBlocks) : DEPLOY_BLOCK;

    const createdAtById = new Map<string, number>();
    const settledAtById = new Map<string, number>();
    const amountOutById = new Map<string, bigint>();

    // 1) Fetch CREATED and SETTLED logs in paginated ranges
    const createdLogs: { intentId: bigint; blockNumber: bigint }[] = [];
    const settledLogs: { intentId: bigint; blockNumber: bigint; amountOut: bigint }[] = [];

    for (let from = fromStart; from <= latest; from += (LOG_RANGE + 1n)) {
      const to = (from + LOG_RANGE) > latest ? latest : (from + LOG_RANGE);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const createdEvent = RECORR_HOOK_ABI.find((x: any) => x?.name === 'IntentCreated');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const settledEvent = RECORR_HOOK_ABI.find((x: any) => x?.name === 'IntentSettled');

      const [c1, s1] = await Promise.all([
        publicClient.getLogs({
          address: RECORR_HOOK_ADDRESS,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          event: createdEvent as any,
          fromBlock: from,
          toBlock: to,
        }),
        publicClient.getLogs({
          address: RECORR_HOOK_ADDRESS,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          event: settledEvent as any,
          fromBlock: from,
          toBlock: to,
        }),
      ]);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      for (const l of c1 as any[]) {
        const id = l.args?.intentId as bigint | undefined;
        const pid = l.args?.poolId as `0x${string}` | undefined;
        if (!id || (poolId && pid?.toLowerCase() !== poolId.toLowerCase())) continue;
        createdLogs.push({ intentId: id, blockNumber: l.blockNumber });
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      for (const l of s1 as any[]) {
        const id = l.args?.intentId as bigint | undefined;
        if (!id) continue;
        const amountOut = l.args?.amountOut as bigint | undefined;
        if (amountOut === undefined) continue;
        settledLogs.push({ intentId: id, blockNumber: l.blockNumber, amountOut });
      }
    }

    // 2) timestamps: blockNumber -> timestamp (in-memory cache)
    const blockTs = new Map<string, number>();
    const needBlocks = new Set<string>();

    for (const l of createdLogs) needBlocks.add(l.blockNumber.toString());
    for (const l of settledLogs) needBlocks.add(l.blockNumber.toString());

    for (const bnStr of needBlocks) {
      const bn = BigInt(bnStr);
      const b = await publicClient.getBlock({ blockNumber: bn });
      blockTs.set(bnStr, Number(b.timestamp) * 1000);
    }

    // 3) Fill maps only for the intentIds we care about
    const wanted = new Set(intentIds.map((x) => x.toString()));

    for (const l of createdLogs) {
      const idStr = l.intentId.toString();
      if (!wanted.has(idStr)) continue;
      createdAtById.set(idStr, blockTs.get(l.blockNumber.toString()) ?? Date.now());
    }

    for (const l of settledLogs) {
      const idStr = l.intentId.toString();
      if (!wanted.has(idStr)) continue;
      settledAtById.set(idStr, blockTs.get(l.blockNumber.toString()) ?? Date.now());
      amountOutById.set(idStr, l.amountOut);
    }

    return { createdAtById, settledAtById, amountOutById };
  };

  useEffect(() => {
    if (!publicClient) {
      console.log('⏸️ useOnchainIntents: No publicClient available');
      return;
    }

    let cancelled = false;

    const load = async () => {
      console.log('🔄 useOnchainIntents: Starting to load intents...', { owner, poolId, onlyPending });
      setIsLoading(true);
      setError(null);

      try {
        // 1) nextIntentId
        console.log('📊 Reading nextIntentId from contract...');
        const nextId = await publicClient.readContract({
          address: RECORR_HOOK_ADDRESS,
          abi: RECORR_HOOK_ABI,
          functionName: 'nextIntentId',
        });

        const total = Number((nextId as bigint) - 1n);
        console.log('📈 Total intents in contract:', total);
        
        if (total <= 0) {
          console.log('ℹ️ No intents found in contract');
          if (!cancelled) setIntents([]);
          setIsLoading(false);
          return;
        }

        // 2) Read intents(i) via multicall chunks
        const raw: {
          intentId: bigint;
          owner: `0x${string}`;
          zeroForOne: boolean;
          amountSpecified: bigint;
          minOut: bigint;
          deadline: bigint;
          settled: boolean;
          poolId: `0x${string}`;
        }[] = [];

        for (let start = 1; start <= total; start += CHUNK_SIZE) {
          const end = Math.min(total, start + CHUNK_SIZE - 1);

          const contracts = [];
          for (let i = start; i <= end; i++) {
            contracts.push({
              address: RECORR_HOOK_ADDRESS,
              abi: RECORR_HOOK_ABI,
              functionName: 'intents',
              args: [BigInt(i)],
            } as const);
          }

          const results = await publicClient.multicall({ contracts, allowFailure: true });

          results.forEach((r, idx) => {
            if (r.status !== 'success') return;

            const intentId = BigInt(start + idx);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const tuple = r.result as unknown as any[];

            const iOwner = tuple[0] as `0x${string}`;
            const iZeroForOne = tuple[1] as boolean;
            const iAmount = tuple[2] as bigint;
            const iMinOut = tuple[4] as bigint;
            const iDeadline = tuple[5] as bigint;
            const iSettled = tuple[6] as boolean;
            const iPoolId = tuple[7] as `0x${string}`;

            if (!iOwner || iOwner.toLowerCase() === zeroAddress) return;
            if (poolId && iPoolId?.toLowerCase() !== poolId.toLowerCase()) return;
            if (owner && iOwner.toLowerCase() !== owner.toLowerCase()) return;

            raw.push({
              intentId,
              owner: iOwner,
              zeroForOne: iZeroForOne,
              amountSpecified: iAmount,
              minOut: iMinOut,
              deadline: iDeadline,
              settled: iSettled,
              poolId: iPoolId,
            });
          });
        }

        // 3) timestamps (cache -> events for missing)
        const missingIds: bigint[] = [];
        const createdAtMap = new Map<string, number>();
        const settledAtMap = new Map<string, number>();
        const amountOutMap = new Map<string, bigint>();

        for (const r of raw) {
          const kC = cacheKey(chainId, RECORR_HOOK_ADDRESS, r.intentId, 'createdAt');
          const c = readCacheNumber(kC);
          if (c) createdAtMap.set(r.intentId.toString(), c);
          else missingIds.push(r.intentId);

          const kS = cacheKey(chainId, RECORR_HOOK_ADDRESS, r.intentId, 'settledAt');
          const s = readCacheNumber(kS);
          if (s) settledAtMap.set(r.intentId.toString(), s);

          const kO = cacheKey(chainId, RECORR_HOOK_ADDRESS, r.intentId, 'amountOut');
          const o = readCacheBigint(kO);
          if (o !== null) amountOutMap.set(r.intentId.toString(), o);
        }

        if (missingIds.length > 0) {
          const { createdAtById, settledAtById, amountOutById } = await fetchEventMaps(missingIds);

          for (const [id, ms] of createdAtById.entries()) {
            createdAtMap.set(id, ms);
            writeCacheNumber(cacheKey(chainId, RECORR_HOOK_ADDRESS, BigInt(id), 'createdAt'), ms);
          }
          for (const [id, ms] of settledAtById.entries()) {
            settledAtMap.set(id, ms);
            writeCacheNumber(cacheKey(chainId, RECORR_HOOK_ADDRESS, BigInt(id), 'settledAt'), ms);
          }
          for (const [id, out] of amountOutById.entries()) {
            amountOutMap.set(id, out);
            writeCacheBigint(cacheKey(chainId, RECORR_HOOK_ADDRESS, BigInt(id), 'amountOut'), out);
          }
        }

        // 4) Map to Intent UI type
        const now = Date.now();

        const mapped: Intent[] = raw.map((r) => {
          const idStr = r.intentId.toString();
          const createdAt = createdAtMap.get(idStr) ?? now;

          const deadlineMs = Number(r.deadline) * 1000;
          let status: IntentStatus = 'pending';
          if (r.settled) status = 'settled';
          else if (deadlineMs <= now) status = 'expired';

          // TokenIn/decimals depend on direction
          const inDecimals = r.zeroForOne ? decimals0 : decimals1;
          const outDecimals = r.zeroForOne ? decimals1 : decimals0;

          const amountIn = formatUnits(r.amountSpecified, inDecimals);
          const minOut = formatUnits(r.minOut, outDecimals);

          const settledAt = settledAtMap.get(idStr);
          const amountOut = amountOutMap.get(idStr);

          return {
            id: idStr,
            owner: r.owner,
            direction: r.zeroForOne ? 'usdc-to-bob' : 'bob-to-usdc',
            amountIn,
            minOut,
            mode: 'async',
            deadline: deadlineMs,
            status,
            createdAt,
            settledAt: settledAt,
            batchId: undefined,
            nettingAmount: undefined,
            ammAmount: undefined,
            txHash: undefined,
            amountOut: amountOut ? formatUnits(amountOut, outDecimals) : undefined,
            poolId: r.poolId,
          } as Intent;
        });

        const finalList = onlyPending ? mapped.filter((i) => i.status === 'pending') : mapped;

        finalList.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));

        console.log('✅ useOnchainIntents: Loaded', finalList.length, 'intents', { 
          total: mapped.length, 
          filtered: finalList.length,
          onlyPending 
        });

        if (!cancelled) setIntents(finalList);
      } catch (e) {
        console.error('❌ useOnchainIntents error:', e);
        const err = e as { shortMessage?: string; message?: string };
        const errorMsg = err?.shortMessage ?? err?.message ?? 'Failed to load onchain intents';
        console.error('Error details:', errorMsg);
        if (!cancelled) setError(errorMsg);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    publicClient,
    chainId,
    blockNumber, // refresh with new blocks
    owner,
    poolId,
    onlyPending,
    lookbackBlocks,
    address, // if wallet changes, refresh
  ]);

  return { intents, isLoading, error };
}
