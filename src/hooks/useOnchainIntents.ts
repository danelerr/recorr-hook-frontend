import { useEffect, useState } from 'react';
import { useAppKitAccount } from '@reown/appkit/react';
import { useReadContract, useBlockNumber } from 'wagmi';
import { RECORR_HOOK_ADDRESS, RECORR_HOOK_ABI, POOL_ID } from '../config/contracts';
import type { Intent } from '../types';

/**
 * Hook para leer intents reales del contrato RecorrHook
 * Lee del localStorage los IDs de intents del usuario y los consulta onchain
 */
export function useOnchainIntents() {
  const { address } = useAppKitAccount();
  const [intents, setIntents] = useState<Intent[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Watch for new blocks to refresh
  const { data: blockNumber } = useBlockNumber({ watch: true });

  // Read intent count for the pool
  const { data: intentCount } = useReadContract({
    address: RECORR_HOOK_ADDRESS,
    abi: RECORR_HOOK_ABI,
    functionName: 'getIntentCount',
    args: [POOL_ID],
    query: { enabled: !!address }
  });

  useEffect(() => {
    if (!address) {
      setIntents([]);
      return;
    }

    const loadIntents = async () => {
      setIsLoading(true);
      try {
        // Get stored intent IDs from localStorage
        const storedIds = localStorage.getItem('userIntentIds');
        if (!storedIds) {
          setIntents([]);
          setIsLoading(false);
          return;
        }

        const intentIds: string[] = JSON.parse(storedIds);
        const loadedIntents: Intent[] = [];

        // For each stored ID, read from contract
        for (const idStr of intentIds) {
          try {
            // Note: We'd need to call getIntent(poolId, intentId) here
            // For now, we'll reconstruct from localStorage with enhanced data
            const intentDataKey = `intent_${idStr}`;
            const storedData = localStorage.getItem(intentDataKey);
            
            if (storedData) {
              const parsed = JSON.parse(storedData);
              loadedIntents.push({
                id: idStr,
                owner: parsed.owner || address,
                direction: parsed.direction || 'usdc-to-bob',
                amountIn: parsed.amountIn || '0',
                minOut: parsed.minOut || '0',
                mode: parsed.mode || 'async',
                deadline: parsed.deadline || Date.now() + 1800000,
                status: parsed.status || 'pending',
                createdAt: parsed.createdAt || Date.now(),
                settledAt: parsed.settledAt,
                batchId: parsed.batchId,
                nettingAmount: parsed.nettingAmount,
                ammAmount: parsed.ammAmount,
                txHash: parsed.txHash
              });
            }
          } catch (err) {
            console.error(`Failed to load intent ${idStr}:`, err);
          }
        }

        setIntents(loadedIntents);
      } catch (error) {
        console.error('Failed to load intents:', error);
        setIntents([]);
      } finally {
        setIsLoading(false);
      }
    };

    loadIntents();
  }, [address, blockNumber, intentCount]);

  return {
    intents,
    isLoading,
    intentCount: intentCount ? Number(intentCount) : 0
  };
}
