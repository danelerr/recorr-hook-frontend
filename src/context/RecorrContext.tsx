import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Intent, CorridorMetrics, BatchResult, IntentStatus } from '../types';

interface RecorrContextType {
  intents: Intent[];
  corridorMetrics: CorridorMetrics;
  batchHistory: BatchResult[];
  walletAddress: string | null;
  
  addIntent: (intent: Omit<Intent, 'id' | 'createdAt' | 'status'>) => void;
  updateIntentStatus: (id: string, status: IntentStatus, batchId?: string) => void;
  settleBatch: (intentIds: string[], result: Omit<BatchResult, 'timestamp' | 'batchId'>) => void;
  connectWallet: (address: string) => void;
  disconnectWallet: () => void;
  getUserIntents: () => Intent[];
  getPendingIntents: () => Intent[];
}

const RecorrContext = createContext<RecorrContextType | undefined>(undefined);

// Mock data generator (moved outside component to avoid Date.now() during render)
const getInitialIntents = (): Intent[] => {
  const now = Date.now();
  return [
    {
      id: '1',
      owner: '0x1234...5678',
      direction: 'usdc-to-latam',
      amountIn: '100',
      minOut: '99.2',
      mode: 'async',
      deadline: now + 1800000,
      status: 'pending',
      createdAt: now - 300000,
    },
    {
      id: '2',
      owner: '0x8765...4321',
      direction: 'latam-to-usdc',
      amountIn: '80',
      minOut: '79.5',
      mode: 'async',
      deadline: now + 1200000,
      status: 'pending',
      createdAt: now - 600000,
    },
  ];
};

export function RecorrProvider({ children }: { children: ReactNode }) {
  const [intents, setIntents] = useState<Intent[]>(getInitialIntents);

  const [corridorMetrics, setCorridorMetrics] = useState<CorridorMetrics>({
    netFlow: '2000',
    netFlowDirection: 'usdc-to-latam',
    dynamicFee: 0.08,
    pendingIntents: 2,
    totalVolume24h: '125000',
    lpApy: 12.5,
  });

  const [batchHistory, setBatchHistory] = useState<BatchResult[]>([]);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);

  const addIntent = (intentData: Omit<Intent, 'id' | 'createdAt' | 'status'>) => {
    const newIntent: Intent = {
      ...intentData,
      id: Math.random().toString(36).substr(2, 9),
      createdAt: Date.now(),
      status: 'pending',
    };
    setIntents((prev) => [...prev, newIntent]);
    setCorridorMetrics((prev) => ({
      ...prev,
      pendingIntents: prev.pendingIntents + 1,
    }));
  };

  const updateIntentStatus = (id: string, status: IntentStatus, batchId?: string) => {
    setIntents((prev) =>
      prev.map((intent) =>
        intent.id === id
          ? { ...intent, status, batchId, settledAt: status === 'settled' ? Date.now() : undefined }
          : intent
      )
    );
  };

  const settleBatch = (intentIds: string[], result: Omit<BatchResult, 'timestamp' | 'batchId'>) => {
    const batchId = `batch-${Date.now()}`;
    const newBatch: BatchResult = {
      ...result,
      batchId,
      timestamp: Date.now(),
    };

    intentIds.forEach((id) => updateIntentStatus(id, 'settled', batchId));
    setBatchHistory((prev) => [newBatch, ...prev]);
    setCorridorMetrics((prev) => ({
      ...prev,
      pendingIntents: Math.max(0, prev.pendingIntents - intentIds.length),
    }));
  };

  const connectWallet = (address: string) => {
    setWalletAddress(address);
  };

  const disconnectWallet = () => {
    setWalletAddress(null);
  };

  const getUserIntents = () => {
    if (!walletAddress) return [];
    return intents.filter((intent) => intent.owner === walletAddress);
  };

  const getPendingIntents = () => {
    return intents.filter((intent) => intent.status === 'pending');
  };

  return (
    <RecorrContext.Provider
      value={{
        intents,
        corridorMetrics,
        batchHistory,
        walletAddress,
        addIntent,
        updateIntentStatus,
        settleBatch,
        connectWallet,
        disconnectWallet,
        getUserIntents,
        getPendingIntents,
      }}
    >
      {children}
    </RecorrContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useRecorr() {
  const context = useContext(RecorrContext);
  if (!context) {
    throw new Error('useRecorr must be used within RecorrProvider');
  }
  return context;
}
