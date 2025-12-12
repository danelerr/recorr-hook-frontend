// Hook to fetch user's intents from blockchain events and onchain state
import { useEffect, useMemo, useState } from 'react';
import { useAppKitAccount } from '@reown/appkit/react';
import { usePublicClient, useWatchContractEvent, useBlockNumber, useReadContracts } from 'wagmi';
import { parseAbiItem, formatUnits } from 'viem';
import { RECORR_HOOK_ADDRESS, RECORR_HOOK_ABI, POOL_ID, DEPLOY_BLOCK, MAX_BLOCK_RANGE } from '../config/contracts';
import type { Intent } from '../types';

// Event signature - indexed order: intentId, owner, poolId
const IntentCreatedEvent = parseAbiItem(
  'event IntentCreated(uint256 indexed intentId, address indexed owner, bytes32 indexed poolId, bool zeroForOne, uint128 amountSpecified, uint256 minOut, uint48 deadline)'
);

// Type helper for getLogs result
type IntentCreatedLog = {
  blockNumber: bigint;
  args: {
    intentId: bigint;
    owner: string;
    poolId: string;
    zeroForOne: boolean;
    amountSpecified: bigint;
    minOut: bigint;
    deadline: number;
  };
};

export function useUserIntents() {
  const { address } = useAppKitAccount();
  const publicClient = usePublicClient();
  const { data: blockNumber } = useBlockNumber({ watch: true });

  const [intentIds, setIntentIds] = useState<bigint[]>([]);
  const [createdAtById, setCreatedAtById] = useState<Record<string, number>>({});

  // 1) Load historical logs and cache timestamps
  useEffect(() => {
    if (!address || !publicClient) {
      queueMicrotask(() => {
        setIntentIds([]);
        setCreatedAtById({});
      });
      return;
    }

    (async () => {
      try {
        const latest = await publicClient.getBlockNumber();
        const allLogs: IntentCreatedLog[] = [];

        // Page through blocks to avoid RPC limit (50k blocks)
        for (let from = DEPLOY_BLOCK; from <= latest; from += (MAX_BLOCK_RANGE + 1n)) {
          const to = (from + MAX_BLOCK_RANGE) > latest ? latest : (from + MAX_BLOCK_RANGE);

          const chunk = await publicClient.getLogs({
            address: RECORR_HOOK_ADDRESS,
            event: IntentCreatedEvent,
            args: { owner: address as `0x${string}`, poolId: POOL_ID }, // Correct indexed order
            fromBlock: from,
            toBlock: to,
          }) as unknown as IntentCreatedLog[];

          allLogs.push(...chunk);
        }

        // Get unique intent IDs
        const ids = Array.from(new Set(allLogs.map((l) => l.args.intentId))) as bigint[];
        setIntentIds(ids);

        // Load timestamps from cache or fetch blocks
        const nextMap: Record<string, number> = {};
        
        // Pre-load cached timestamps
        for (const id of ids) {
          const k = `intent_${id}_createdAt`;
          const cached = Number(localStorage.getItem(k) || '0');
          if (cached) nextMap[id.toString()] = cached * 1000;
        }

        // Get unique block numbers
        const uniqueBlocks = Array.from(new Set(allLogs.map((l) => l.blockNumber)));
        
        // Fetch block data for timestamps
        const blocks = await Promise.all(
          uniqueBlocks.map((bn) => publicClient.getBlock({ blockNumber: bn! }))
        );

        // Map blockNumber -> timestamp(ms)
        const tsByBlock = new Map<bigint, number>();
        blocks.forEach((b) => tsByBlock.set(b.number, Number(b.timestamp) * 1000));

        // Assign createdAt by intentId (using first log found)
        for (const log of allLogs) {
          const id = log.args.intentId.toString();
          if (nextMap[id]) continue;
          const ts = tsByBlock.get(log.blockNumber!);
          if (!ts) continue;
          nextMap[id] = ts;
          localStorage.setItem(`intent_${id}_createdAt`, String(Math.floor(ts / 1000)));
        }

        setCreatedAtById(nextMap);
      } catch (error) {
        console.error('Error loading intent logs:', error);
      }
    })();
  }, [address, publicClient, blockNumber]);

  // 2) Watch for new IntentCreated events in real-time
  useWatchContractEvent({
    address: RECORR_HOOK_ADDRESS,
    abi: RECORR_HOOK_ABI as any,
    eventName: 'IntentCreated',
    args: address ? { owner: address as `0x${string}`, poolId: POOL_ID } : undefined,
    enabled: !!address,
    onLogs: async (logs) => {
      if (!publicClient) return;
      for (const l of logs as unknown as IntentCreatedLog[]) {
        const id = l.args.intentId;
        try {
          const blockNum = l.blockNumber;
          if (!blockNum) continue;
          const block = await publicClient.getBlock({ blockNumber: blockNum });
          const createdAtMs = Number(block.timestamp) * 1000;

          setIntentIds((prev) => (prev.includes(id) ? prev : [id, ...prev]));
          setCreatedAtById((prev) => ({ ...prev, [id.toString()]: createdAtMs }));
          localStorage.setItem(`intent_${id}_createdAt`, String(Math.floor(createdAtMs / 1000)));
        } catch (error) {
          console.error('Error processing new intent:', error);
        }
      }
    },
  });

  // 3) Watch for IntentSettled events to update status
  useWatchContractEvent({
    address: RECORR_HOOK_ADDRESS,
    abi: RECORR_HOOK_ABI as any,
    eventName: 'IntentSettled',
    args: { poolId: POOL_ID },
    onLogs: (logs) => {
      for (const l of logs as any[]) {
        const id = l.args?.intentId as bigint;
        const amountOut = l.args?.amountOut as bigint;
        
        if (!id || !amountOut) continue;
        
        // Cache settlement info
        localStorage.setItem(`intent_${id}_settledAt`, String(Math.floor(Date.now() / 1000)));
        localStorage.setItem(`intent_${id}_amountOut`, amountOut.toString());
      }
    },
  });

  // 4) Read intent data from blockchain using multicall
  const { data: intentsRaw, isLoading, refetch } = useReadContracts({
    contracts: intentIds.map((id) => ({
      address: RECORR_HOOK_ADDRESS,
      abi: RECORR_HOOK_ABI as any,
      functionName: 'getIntent',
      args: [id] as const,
    })),
    query: { enabled: intentIds.length > 0 },
  });

  // 5) Transform raw blockchain data into UI-friendly format
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(timer);
  }, []);

  const intents: Intent[] = useMemo(() => {
    if (!intentsRaw) return [];

    return intentsRaw
      .map((row, i) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const rowData = row as any;
        if (!rowData?.result) return null;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const r = rowData.result as any;
        const id = intentIds[i];
        
        // Intent struct: (owner, zeroForOne, amountSpecified, sqrtPriceLimitX96, minOut, deadline, settled, poolId)
        const owner = r[0] as string;
        const zeroForOne = r[1] as boolean;
        const amountSpecified = r[2] as bigint;
        const minOut = r[4] as bigint;
        const deadline = r[5] as bigint;
        const settled = r[6] as boolean;

        const deadlineMs = Number(deadline) * 1000;
        const createdAtMs = createdAtById[id.toString()] ?? now;

        const expired = deadlineMs <= now;
        const status: Intent['status'] =
          settled ? 'settled' :
          expired ? 'expired' : 'pending';

        // Load cached settlement data
        const settledAtCache = localStorage.getItem(`intent_${id}_settledAt`);
        const settledAt = settledAtCache ? Number(settledAtCache) * 1000 : undefined;

        return {
          id: id.toString(),
          owner,
          direction: zeroForOne ? 'usdc-to-bob' : 'bob-to-usdc',
          amountIn: formatUnits(amountSpecified, 6),
          minOut: formatUnits(minOut, 6),
          deadline: deadlineMs,
          createdAt: createdAtMs,
          status,
          mode: 'async' as const,
          settledAt,
        } satisfies Intent;
      })
      .filter(Boolean)
      .sort((a, b) => b!.createdAt - a!.createdAt) as Intent[];
  }, [intentsRaw, intentIds, createdAtById, now]);

  return { intents, isLoading, refetch, intentCount: intentIds.length };
}
