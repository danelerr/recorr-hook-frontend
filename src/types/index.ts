// Types for RecorrHook Dashboard

export type IntentMode = 'instant' | 'async';
export type IntentStatus = 'pending' | 'matched' | 'settled' | 'expired' | 'cancelled';
export type Direction = 'usdc-to-bob' | 'bob-to-usdc';

export interface Intent {
  id: string;
  owner: string;
  direction: Direction;
  amountIn: string;
  minOut: string;
  mode: IntentMode;
  deadline: number; // timestamp
  status: IntentStatus;
  createdAt: number;
  settledAt?: number;
  batchId?: string;
  nettingAmount?: string;
  ammAmount?: string;
  txHash?: string;
  amountOut?: string;
  poolId?: string;
}

export interface BatchResult {
  batchId: string;
  intentsSettled: number;
  matchedCoW: string;
  netToAMM: string;
  timestamp: number;
}

export interface CorridorMetrics {
  netFlow: string; // +X USDC → BOB
  netFlowDirection: Direction;
  dynamicFee: number; // percentage
  pendingIntents: number;
  totalVolume24h: string;
  lpApy: number;
}

export interface SwapParams {
  tokenIn: string;
  tokenOut: string;
  amountIn: string;
  minAmountOut: string;
  mode: IntentMode;
  deadline?: number;
  destinationChain?: string;
  recipientAddress?: string;
}
