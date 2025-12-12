import { Card, Chip } from "@heroui/react";
import { useCorridorMetrics } from "../hooks/useCorridorMetrics";

export function CorridorStatus() {
  const corridorMetrics = useCorridorMetrics();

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
              {corridorMetrics.netFlowDirection === 'usdc-to-bob' ? 'USDC → BOB' : 'BOB → USDC'}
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

        {/* Note about onchain data */}
        <div className="pt-3 border-t border-border">
          <p className="text-xs text-muted italic">
            Reading real data from RecorrHook contract on Sepolia
          </p>
        </div>
      </Card.Content>
    </Card>
  );
}
