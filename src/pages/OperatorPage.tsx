import { useState, useEffect } from "react";
import { Card, Button, Chip, Alert } from "@heroui/react";
import { useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { RECORR_HOOK_ADDRESS, RECORR_HOOK_ABI, POOL_ID } from "../config/contracts";
import { Toast } from "../components/Toast";
import { useCorridorMetrics } from "../hooks/useCorridorMetrics";
import { useRecorr } from "../context/RecorrContext";

export function OperatorPage() {
  // TODO: Implement useAllIntents() hook to fetch ALL user intents via getLogs without user filter
  // For now, using mock data which shows intents from all users
  const { intents: mockIntents, settleBatch, batchHistory } = useRecorr();
  const corridorMetrics = useCorridorMetrics();
  const [selectedIntents, setSelectedIntents] = useState<Set<string>>(new Set());
  const [simulationResult, setSimulationResult] = useState<{
    totalZeroForOne: string;
    totalOneForZero: string;
    matchedCoW: string;
    netToAMM: string;
    savingsPercent: string;
  } | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  
  // Tiempo vivo que se actualiza
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(timer);
  }, []);

  // Batch settlement transaction
  const { writeContract: settleCorridorBatch, data: settleTxHash, isPending: isSettling } = useWriteContract();
  const { isLoading: isSettleLoading } = useWaitForTransactionReceipt({
    hash: settleTxHash,
  });

  // Filter pending intents (from all users)
  const allIntents = mockIntents;
  const pendingIntents = allIntents.filter((intent) => intent.status === 'pending');

  const toggleIntent = (id: string) => {
    const newSelected = new Set(selectedIntents);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIntents(newSelected);
  };

  const selectAll = () => {
    setSelectedIntents(new Set(pendingIntents.map((i) => i.id)));
  };

  const clearSelection = () => {
    setSelectedIntents(new Set());
  };

  const simulateBatch = () => {
    const selected = pendingIntents.filter((i) => selectedIntents.has(i.id));

    // Calculate netting
    const zeroForOne = selected
      .filter((i) => i.direction === "usdc-to-bob")
      .reduce((sum, i) => sum + parseFloat(i.amountIn), 0);

    const oneForZero = selected
      .filter((i) => i.direction === "bob-to-usdc")
      .reduce((sum, i) => sum + parseFloat(i.amountIn), 0);

    const matchedCoW = Math.min(zeroForOne, oneForZero);
    const netToAMM = Math.abs(zeroForOne - oneForZero);

    setSimulationResult({
      totalZeroForOne: zeroForOne.toFixed(2),
      totalOneForZero: oneForZero.toFixed(2),
      matchedCoW: matchedCoW.toFixed(2),
      netToAMM: netToAMM.toFixed(2),
      savingsPercent: matchedCoW > 0 ? ((matchedCoW / (zeroForOne + oneForZero)) * 100).toFixed(1) : "0",
    });
  };

  const runBatchSettlement = async () => {
    if (!simulationResult) {
      alert("Please simulate batch first");
      return;
    }

    if (selectedIntents.size === 0) {
      alert("No intents selected");
      return;
    }

    try {
      // Convert intent IDs to bigint array
      // En producción, estos serían los IDs reales del contrato
      const intentIds = Array.from(selectedIntents).map(id => BigInt(id.slice(0, 10)));

      // Call settleCorridorBatch onchain (requires poolId and intentIds)
      settleCorridorBatch({
        address: RECORR_HOOK_ADDRESS,
        abi: RECORR_HOOK_ABI,
        functionName: 'settleCorridorBatch',
        args: [POOL_ID, intentIds]
      });

      // Also update local state for UI
      settleBatch(Array.from(selectedIntents), {
        intentsSettled: selectedIntents.size,
        matchedCoW: simulationResult.matchedCoW,
        netToAMM: simulationResult.netToAMM,
      });

      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
      setSelectedIntents(new Set());
      setSimulationResult(null);
    } catch (error) {
      console.error("Batch settlement error:", error);
      alert("Failed to settle batch");
    }
  };

  const getDirectionLabel = (direction: string) => {
    return direction === "usdc-to-bob" ? "USDC → BOB" : "BOB → USDC";
  };

  const getTimeRemaining = (deadline: number) => {
    const remaining = deadline - now;
    if (remaining <= 0) return "Expired";
    const minutes = Math.floor(remaining / 60000);
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ${minutes % 60}m`;
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Batch Settlement & Stats</h1>
          <p className="text-muted">
            Execute batch settlements with CoW netting and monitor corridor metrics
          </p>
        </div>

        {showSuccess && (
          <Alert className="border border-success bg-success/10">
            <Alert.Title className="text-success">Batch Settled Successfully!</Alert.Title>
            <Alert.Description className="text-muted">
              {selectedIntents.size} intents processed with CoW optimization
            </Alert.Description>
          </Alert>
        )}

        {/* Corridor Metrics - Real Onchain Data */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card variant="default" className="border border-border">
            <Card.Content className="py-4">
              <p className="text-xs text-muted mb-2">Net Flow (Onchain)</p>
              <p className="text-2xl font-bold text-cyan-400">
                {corridorMetrics.netFlowDirection === 'usdc-to-bob' ? '+' : '-'}
                {corridorMetrics.netFlow}
              </p>
              <p className="text-xs text-muted mt-1">
                {corridorMetrics.netFlowDirection === 'usdc-to-bob' ? 'USDC → BOB' : 'BOB → USDC'}
              </p>
            </Card.Content>
          </Card>

          <Card variant="default" className="border border-border">
            <Card.Content className="py-4">
              <p className="text-xs text-muted mb-2">Dynamic Fee (Onchain)</p>
              <p className="text-2xl font-bold text-accent">{(corridorMetrics.dynamicFee * 100).toFixed(2)}%</p>
              <Chip color="success" variant="soft" size="sm" className="mt-1">
                Live from Hook
              </Chip>
            </Card.Content>
          </Card>
        </div>

        {/* Pending Intents */}
        <Card variant="default" className="border border-border">
          <Card.Header>
            <div className="flex items-center justify-between w-full">
              <Card.Title className="text-xl">Pending Intents ({pendingIntents.length})</Card.Title>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onPress={selectAll}>
                  Select All
                </Button>
                <Button variant="ghost" size="sm" onPress={clearSelection}>
                  Clear
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onPress={simulateBatch}
                  isDisabled={selectedIntents.size === 0}
                >
                  Simulate Batch
                </Button>
              </div>
            </div>
          </Card.Header>
          <Card.Content>
            {pendingIntents.length === 0 ? (
              <div className="py-8 text-center text-muted">
                No pending intents
              </div>
            ) : (
              <div className="space-y-2">
                {pendingIntents.map((intent) => (
                  <div
                    key={intent.id}
                    className={`p-4 rounded-lg border transition-all cursor-pointer ${
                      selectedIntents.has(intent.id)
                        ? "border-accent bg-accent/5"
                        : "border-border hover:border-accent/50"
                    }`}
                    onClick={() => toggleIntent(intent.id)}
                  >
                    <div className="grid grid-cols-5 gap-4 items-center">
                      <div>
                        <p className="text-xs text-muted mb-1">Owner</p>
                        <p className="text-sm font-mono text-foreground">{intent.owner.slice(0, 10)}...</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted mb-1">Direction</p>
                        <p className="text-sm font-semibold text-foreground">
                          {getDirectionLabel(intent.direction)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted mb-1">Amount</p>
                        <p className="text-sm font-bold text-cyan-400">{intent.amountIn}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted mb-1">Min Out</p>
                        <p className="text-sm text-muted">{intent.minOut}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted mb-1">Deadline</p>
                        <p className="text-sm text-warning">{getTimeRemaining(intent.deadline)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card.Content>
        </Card>

        {/* Simulation Result */}
        {simulationResult && (
          <Card variant="default" className="border border-accent bg-accent/5">
            <Card.Header>
              <Card.Title className="text-xl text-accent">Batch Simulation Result</Card.Title>
            </Card.Header>
            <Card.Content className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-muted mb-1">Total USDC → BOB</p>
                  <p className="text-xl font-bold text-foreground">{simulationResult.totalZeroForOne}</p>
                </div>
                <div>
                  <p className="text-xs text-muted mb-1">Total BOB → USDC</p>
                  <p className="text-xl font-bold text-foreground">{simulationResult.totalOneForZero}</p>
                </div>
                <div>
                  <p className="text-xs text-muted mb-1">Matched P2P (CoW)</p>
                  <p className="text-xl font-bold text-success">{simulationResult.matchedCoW}</p>
                  <Chip color="success" variant="soft" size="sm" className="mt-1">
                    {simulationResult.savingsPercent}% saved
                  </Chip>
                </div>
                <div>
                  <p className="text-xs text-muted mb-1">Net to AMM</p>
                  <p className="text-xl font-bold text-cyan-400">{simulationResult.netToAMM}</p>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-background/50 border border-border">
                <p className="text-sm text-foreground mb-2">
                  <span className="font-semibold text-success">{simulationResult.matchedCoW}</span> will be
                  matched peer-to-peer via CoW, reducing AMM usage and slippage.
                </p>
                <p className="text-sm text-muted">
                  Only <span className="font-semibold text-cyan-400">{simulationResult.netToAMM}</span> needs
                  to be executed on the AMM.
                </p>
              </div>

              <Button
                variant="primary"
                size="lg"
                className="w-full font-semibold bg-accent hover:bg-accent/90"
                onPress={runBatchSettlement}
                isDisabled={isSettling || isSettleLoading}
              >
                {isSettling || isSettleLoading 
                  ? "Settling batch..." 
                  : `Run Batch Settlement (${selectedIntents.size} intents)`}
              </Button>
            </Card.Content>
          </Card>
        )}

        {/* Batch History */}
        {batchHistory.length > 0 && (
          <Card variant="default" className="border border-border">
            <Card.Header>
              <Card.Title className="text-xl">Recent Batch History</Card.Title>
            </Card.Header>
            <Card.Content>
              <div className="space-y-3">
                {batchHistory.slice(0, 5).map((batch) => (
                  <div key={batch.batchId} className="p-4 rounded-lg border border-border bg-surface">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-mono text-cyan-400">{batch.batchId}</p>
                      <p className="text-xs text-muted">
                        {new Date(batch.timestamp).toLocaleString()}
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-xs text-muted mb-1">Intents Settled</p>
                        <p className="font-semibold text-foreground">{batch.intentsSettled}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted mb-1">CoW Matched</p>
                        <p className="font-semibold text-success">{batch.matchedCoW}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted mb-1">Net to AMM</p>
                        <p className="font-semibold text-cyan-400">{batch.netToAMM}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card.Content>
          </Card>
        )}

        {/* Solver Panel */}
        <Card variant="default" className="border border-border">
          <Card.Header>
            <Card.Title className="text-xl">Solver Configuration</Card.Title>
          </Card.Header>
          <Card.Content className="space-y-4">
            <div className="p-4 rounded-lg bg-surface border border-border">
              <p className="text-sm font-semibold text-foreground mb-2">
                Current Solver: Local Bot (EigenLayer AVS Ready)
              </p>
              <p className="text-xs text-muted">
                This settlement system can be operated by an EigenLayer AVS for decentralized, trustless batch execution.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Chip color="success" variant="soft" size="sm">
                Active
              </Chip>
              <Chip className="bg-cyan-400/10 text-cyan-400" variant="soft" size="sm">
                Testnet Mode
              </Chip>
            </div>
          </Card.Content>
        </Card>
      </div>

      {/* Toast Notification */}
      <Toast
        show={showSuccess}
        message={`Batch settled successfully! ${selectedIntents.size} intents processed.`}
        type="success"
        onHide={() => setShowSuccess(false)}
      />
    </div>
  );
}
