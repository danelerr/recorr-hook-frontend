import { Button } from "@heroui/react";
import { Link, useLocation } from "react-router-dom";
import { useRecorr } from "../context/RecorrContext";

export function Navbar() {
  const { walletAddress, connectWallet, disconnectWallet } = useRecorr();
  const location = useLocation();

  const handleConnect = () => {
    // Mock wallet connection
    const mockAddress = `0x${Math.random().toString(16).substr(2, 8)}...${Math.random().toString(16).substr(2, 4)}`;
    connectWallet(mockAddress);
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="border-b border-border bg-surface">
      <div className="max-w-7xl mx-auto px-8 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-gradient-to-br from-accent to-cyan-400 flex items-center justify-center">
              <span className="text-white font-bold text-lg">R</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">RecorrHook</h1>
              <p className="text-xs text-muted">Async Corridor Protocol</p>
            </div>
          </div>

          {/* Navigation */}
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className={`font-medium transition-colors ${
                isActive("/") ? "text-accent" : "text-muted hover:text-foreground"
              }`}
            >
              Swap
            </Link>
            <Link
              to="/intents"
              className={`font-medium transition-colors ${
                isActive("/intents") ? "text-accent" : "text-muted hover:text-foreground"
              }`}
            >
              Intents
            </Link>
            <Link
              to="/operator"
              className={`font-medium transition-colors ${
                isActive("/operator") ? "text-accent" : "text-muted hover:text-foreground"
              }`}
            >
              Operator
            </Link>
          </div>

          {/* Wallet */}
          {walletAddress ? (
            <div className="flex items-center gap-2">
              <div className="px-3 py-1 rounded-lg bg-success/10 text-success text-sm font-mono">
                {walletAddress}
              </div>
              <Button variant="ghost" size="sm" onPress={disconnectWallet}>
                Disconnect
              </Button>
            </div>
          ) : (
            <Button variant="primary" className="bg-accent hover:bg-accent/90" onPress={handleConnect}>
              Connect Wallet
            </Button>
          )}
        </div>
      </div>
    </nav>
  );
}
