import { useState, useEffect } from "react";
import { Card, Chip, Tabs } from "@heroui/react";
import { useAppKitAccount } from '@reown/appkit/react';
import { useOnchainIntents } from "../hooks/useOnchainIntents";
import type { IntentStatus } from "../types";

export function IntentsPage() {
  const { address } = useAppKitAccount();
  const { intents } = useOnchainIntents({
    owner: address as `0x${string}`,
  });
  const [filter, setFilter] = useState<IntentStatus | "all">("all");
  
  // Tiempo vivo que se actualiza cada 10 segundos
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(timer);
  }, []);

  // Los intents ya vienen filtrados por usuario desde useOnchainIntents
  const userIntents = intents;

  const filteredIntents =
    filter === "all" ? userIntents : userIntents.filter((intent) => intent.status === filter);

  const getStatusColor = (status: IntentStatus) => {
    switch (status) {
      case "pending":
        return "warning";
      case "matched":
        return "accent";
      case "settled":
        return "success";
      case "expired":
        return "danger";
    }
  };

  const getDirectionLabel = (direction: string) => {
    return direction === "usdc-to-bob" ? "USDC → BOB" : "BOB → USDC";
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleString();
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
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">My Intents & History</h1>
          <p className="text-muted">
            Track your async corridor intents and settlement history
          </p>
        </div>

        {!address ? (
          <Card variant="default" className="border border-border">
            <Card.Content className="py-12 text-center">
              <p className="text-muted text-lg">Connect your wallet to view your intents</p>
            </Card.Content>
          </Card>
        ) : (
          <>
            {/* Filter Tabs */}
            <div className="mb-6">
              <Tabs defaultSelectedKey={filter} onSelectionChange={(key) => setFilter(key as IntentStatus | "all")}>
                <Tabs.ListContainer>
                  <Tabs.List aria-label="Intent filters">
                    <Tabs.Tab id="all">
                      All ({userIntents.length})
                      <Tabs.Indicator />
                    </Tabs.Tab>
                    <Tabs.Tab id="pending">
                      Pending ({userIntents.filter((i) => i.status === "pending").length})
                      <Tabs.Indicator />
                    </Tabs.Tab>
                    <Tabs.Tab id="settled">
                      Settled ({userIntents.filter((i) => i.status === "settled").length})
                      <Tabs.Indicator />
                    </Tabs.Tab>
                    <Tabs.Tab id="expired">
                      Expired ({userIntents.filter((i) => i.status === "expired").length})
                      <Tabs.Indicator />
                    </Tabs.Tab>
                  </Tabs.List>
                </Tabs.ListContainer>
              </Tabs>
            </div>

            {/* Intents Table */}
            {filteredIntents.length === 0 ? (
              <Card variant="default" className="border border-border">
                <Card.Content className="py-12 text-center">
                  <p className="text-muted">No intents found</p>
                </Card.Content>
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredIntents.map((intent) => (
                  <Card key={intent.id} variant="default" className="border border-border hover:border-accent/50 transition-colors">
                    <Card.Content className="py-4">
                      <div className="grid grid-cols-1 md:grid-cols-6 gap-4 items-center">
                        {/* Direction & Amount */}
                        <div className="md:col-span-2">
                          <p className="text-xs text-muted mb-1">Direction</p>
                          <p className="text-sm font-semibold text-foreground mb-2">
                            {getDirectionLabel(intent.direction)}
                          </p>
                          <div className="flex items-center gap-2">
                            <span className="text-lg font-bold text-cyan-400">{intent.amountIn}</span>
                            <span className="text-xs text-muted">→</span>
                            <span className="text-sm text-muted">≥ {intent.minOut}</span>
                          </div>
                        </div>

                        {/* Mode */}
                        <div>
                          <p className="text-xs text-muted mb-1">Mode</p>
                          <Chip
                            variant="soft"
                            size="sm"
                            className={intent.mode === "async" ? "bg-accent/10 text-accent" : ""}
                          >
                            {intent.mode === "async" ? "Async" : "Instant"}
                          </Chip>
                        </div>

                        {/* Status */}
                        <div>
                          <p className="text-xs text-muted mb-1">Status</p>
                          <Chip color={getStatusColor(intent.status)} variant="soft" size="sm">
                            {intent.status.charAt(0).toUpperCase() + intent.status.slice(1)}
                          </Chip>
                        </div>

                        {/* Time Info */}
                        <div>
                          <p className="text-xs text-muted mb-1">
                            {intent.status === "pending" ? "Deadline" : "Created"}
                          </p>
                          <p className="text-sm text-foreground">
                            {intent.status === "pending"
                              ? getTimeRemaining(intent.deadline)
                              : formatTime(intent.createdAt)}
                          </p>
                        </div>

                        {/* Batch Info */}
                        <div>
                          {intent.batchId ? (
                            <>
                              <p className="text-xs text-muted mb-1">Batch ID</p>
                              <p className="text-xs font-mono text-cyan-400">
                                {intent.batchId.slice(0, 12)}...
                              </p>
                              {intent.nettingAmount && (
                                <p className="text-xs text-muted mt-1">
                                  CoW: {intent.nettingAmount}
                                </p>
                              )}
                            </>
                          ) : (
                            <p className="text-xs text-muted">-</p>
                          )}
                        </div>
                      </div>

                      {/* Expanded Details */}
                      {intent.status === "settled" && (
                        <div className="mt-4 pt-4 border-t border-border">
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div>
                              <p className="text-xs text-muted mb-1">Settled At</p>
                              <p className="text-foreground">
                                {intent.settledAt ? formatTime(intent.settledAt) : "-"}
                              </p>
                            </div>
                            {intent.nettingAmount && (
                              <div>
                                <p className="text-xs text-muted mb-1">Netting (CoW)</p>
                                <p className="text-success">{intent.nettingAmount}</p>
                              </div>
                            )}
                            {intent.ammAmount && (
                              <div>
                                <p className="text-xs text-muted mb-1">AMM Swap</p>
                                <p className="text-cyan-400">{intent.ammAmount}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </Card.Content>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
