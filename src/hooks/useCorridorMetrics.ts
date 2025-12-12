import { useReadContract } from 'wagmi';
import { RECORR_HOOK_ADDRESS, RECORR_HOOK_ABI } from '../config/contracts';

/**
 * Hook para leer métricas reales del RecorrHook
 * Lee datos onchain sin usar mocks
 */
export function useCorridorMetrics() {
  // Leer netFlow del hook
  const { data: netFlowData } = useReadContract({
    address: RECORR_HOOK_ADDRESS,
    abi: RECORR_HOOK_ABI,
    functionName: 'netFlow',
  });

  // Leer dynamic fee del hook
  const { data: poolFeeData } = useReadContract({
    address: RECORR_HOOK_ADDRESS,
    abi: RECORR_HOOK_ABI,
    functionName: 'getPoolFee',
  });

  // Convertir netFlow a número legible
  const netFlow = netFlowData ? Number(netFlowData) / 1e6 : 0; // Asumiendo 6 decimals
  const netFlowDirection = netFlow >= 0 ? 'usdc-to-bob' : 'bob-to-usdc';
  const netFlowAbs = Math.abs(netFlow);

  // Convertir fee a porcentaje (Uniswap v4 usa 24 bits para fees)
  // 0x800000 = dynamic fee flag, valores típicos: 0-10000 (0-1%)
  const dynamicFee = poolFeeData ? (Number(poolFeeData) / 10000) : 0.08;

  return {
    netFlow: netFlowAbs.toFixed(2),
    netFlowDirection,
    dynamicFee: Number(dynamicFee.toFixed(4)),
    // Estos datos requerirían eventos o subgraph para calcular
    // Por ahora retornamos undefined para indicar que no están disponibles
    pendingIntents: undefined,
    totalVolume24h: undefined,
    lpApy: undefined,
  };
}
