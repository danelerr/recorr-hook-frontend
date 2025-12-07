import { Card, Chip } from "@heroui/react";
import { useRecorr } from "../context/RecorrContext";

export function CorridorStatus() {
  const { corridorMetrics } = useRecorr();

  return (
    <Card variant="default" className="border border-border">
      <Card.Header>
        <Card.Title className="text-lg">Corridor Status</Card.Title>
      </Card.Header>
      <Card.Content className="space-y-4">
        {/* Net Flow */}
        <div>
          <p className="text-xs text-muted mb-1">Net Flow</p>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold text-cyan-400">
              +{corridorMetrics.netFlow}
            </span>
            <span className="text-sm text-muted">
              USDC → LATAM
            </span>
          </div>
        </div>

        {/* Dynamic Fee */}
        <div>
          <p className="text-xs text-muted mb-1">Dynamic Fee</p>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold text-accent">
              {corridorMetrics.dynamicFee}%
            </span>
            <Chip color="success" variant="soft" size="sm">
              Lower fees
            </Chip>
          </div>
        </div>

        {/* Pending Intents */}
        <div>
          <p className="text-xs text-muted mb-1">Pending Intents</p>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold text-warning">
              {corridorMetrics.pendingIntents}
            </span>
            <span className="text-sm text-muted">awaiting batch</span>
          </div>
        </div>

        {/* 24h Volume */}
        <div className="pt-3 border-t border-border">
          <p className="text-xs text-muted mb-1">24h Volume</p>
          <span className="text-lg font-semibold text-foreground">
            ${parseFloat(corridorMetrics.totalVolume24h).toLocaleString()}
          </span>
        </div>

        {/* LP APY */}
        <div>
          <p className="text-xs text-muted mb-1">LP Effective APY</p>
          <span className="text-lg font-semibold text-success">
            {corridorMetrics.lpApy}%
          </span>
        </div>
      </Card.Content>
    </Card>
  );
}
