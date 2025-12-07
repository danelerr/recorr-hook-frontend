import { useState } from "react";
import { Card, Button, Label, Tabs, Alert, Chip } from "@heroui/react";
import { CorridorStatus } from "../components/CorridorStatus";
import { useRecorr } from "../context/RecorrContext";
import type { IntentMode } from "../types";

export function SwapPage() {
  const { addIntent, walletAddress } = useRecorr();
  const [amountIn, setAmountIn] = useState("");
  const [mode, setMode] = useState<IntentMode>("async");
  const [deadline, setDeadline] = useState("30"); // minutes
  const [showSuccess, setShowSuccess] = useState(false);

  const estimatedRate = mode === "async" ? 0.992 : 0.988;
  const estimatedFee = mode === "async" ? 0.08 : 0.15;
  const estimatedOut = amountIn ? (parseFloat(amountIn) * estimatedRate).toFixed(2) : "0";

  const handleSubmit = () => {
    if (!walletAddress) {
      alert("Please connect your wallet first");
      return;
    }

    if (!amountIn || parseFloat(amountIn) <= 0) {
      alert("Please enter a valid amount");
      return;
    }

    addIntent({
      owner: walletAddress,
      direction: "usdc-to-latam",
      amountIn,
      minOut: estimatedOut,
      mode,
      deadline: Date.now() + parseInt(deadline) * 60 * 1000,
    });

    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
    setAmountIn("");
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Corridor Swap</h1>
          <p className="text-muted">
            Swap USDC ↔ LATAM-USD using async intents or instant settlement
          </p>
        </div>

        {showSuccess && (
          <Alert className="mb-6 border border-success bg-success/10">
            <Alert.Title className="text-success">
              {mode === "async" ? "Async Intent Created!" : "Swap Executed!"}
            </Alert.Title>
            <Alert.Description className="text-muted">
              {mode === "async"
                ? "Your order will be batched with others for optimal execution"
                : "Your swap has been executed instantly"}
            </Alert.Description>
          </Alert>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Swap Card */}
          <div className="lg:col-span-2">
            <Card variant="default" className="border border-border">
              <Card.Header>
                <Card.Title className="text-xl">Recorr Swap</Card.Title>
              </Card.Header>
              <Card.Content className="space-y-6">
                {/* Mode Selector */}
                <Tabs defaultSelectedKey={mode} onSelectionChange={(key) => setMode(key as IntentMode)}>
                  <Tabs.ListContainer>
                    <Tabs.List aria-label="Swap mode">
                      <Tabs.Tab id="async">
                        Async Corridor
                        <Tabs.Indicator />
                      </Tabs.Tab>
                      <Tabs.Tab id="instant">
                        Instant Swap
                        <Tabs.Indicator />
                      </Tabs.Tab>
                    </Tabs.List>
                  </Tabs.ListContainer>
                </Tabs>

                {/* Token Input */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label>From</Label>
                    <span className="text-xs text-muted">Balance: 1,000 USDC</span>
                  </div>
                  <div className="flex items-center gap-2 p-4 rounded-lg border border-border bg-surface">
                    <input
                      type="number"
                      placeholder="0.00"
                      value={amountIn}
                      onChange={(e) => setAmountIn(e.target.value)}
                      className="flex-1 bg-transparent border-none text-2xl font-semibold text-foreground focus:outline-none"
                    />
                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-background">
                      <div className="size-6 rounded-full bg-cyan-400" />
                      <span className="font-semibold">USDC</span>
                    </div>
                  </div>
                </div>

                {/* Swap Direction Button */}
                <div className="flex justify-center">
                  <button className="p-2 rounded-lg border border-border bg-surface hover:bg-surface-secondary transition-colors">
                    <svg className="size-6 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                    </svg>
                  </button>
                </div>

                {/* Token Output */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label>To</Label>
                    <span className="text-xs text-muted">≈ {estimatedOut}</span>
                  </div>
                  <div className="flex items-center gap-2 p-4 rounded-lg border border-border bg-surface">
                    <div className="flex-1">
                      <span className="text-2xl font-semibold text-muted">{estimatedOut}</span>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-background">
                      <div className="size-6 rounded-full bg-accent" />
                      <span className="font-semibold">LATAM-USD</span>
                    </div>
                  </div>
                </div>

                {/* Mode-specific Info */}
                {mode === "async" ? (
                  <div className="space-y-4 p-4 rounded-lg bg-accent/5 border border-accent-soft-hover">
                    <div className="flex items-start gap-2">
                      <span className="text-accent">ℹ️</span>
                      <div className="flex-1">
                        <p className="text-sm text-foreground font-medium mb-1">Async Corridor Mode</p>
                        <p className="text-xs text-muted">
                          Your order will be batched with other users. It may be settled later via CoW to reduce slippage and MEV.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-muted mb-1">Estimated Rate</p>
                        <p className="text-sm font-semibold text-foreground">1 USDC = {estimatedRate} LATAM</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted mb-1">Fee</p>
                        <div className="flex items-center gap-1">
                          <p className="text-sm font-semibold text-success">{estimatedFee}%</p>
                          <Chip color="success" variant="soft" size="sm">Lower</Chip>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm">Deadline (minutes)</Label>
                      <input
                        type="number"
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-foreground focus:outline-none focus:border-accent"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 p-4 rounded-lg bg-surface border border-border">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-muted mb-1">Rate</p>
                        <p className="text-sm font-semibold text-foreground">1 USDC = {estimatedRate} LATAM</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted mb-1">Fee</p>
                        <p className="text-sm font-semibold text-warning">{estimatedFee}%</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-muted mb-1">Min Received</p>
                      <p className="text-sm font-semibold text-foreground">{estimatedOut} LATAM-USD</p>
                    </div>
                  </div>
                )}

                {/* Submit Button */}
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full font-semibold bg-accent hover:bg-accent/90"
                  onPress={handleSubmit}
                  isDisabled={!walletAddress}
                >
                  {!walletAddress
                    ? "Connect Wallet"
                    : mode === "async"
                    ? "Submit Async Intent"
                    : "Swap Now"}
                </Button>
              </Card.Content>
            </Card>
          </div>

          {/* Corridor Status Sidebar */}
          <div>
            <CorridorStatus />
          </div>
        </div>
      </div>
    </div>
  );
}
