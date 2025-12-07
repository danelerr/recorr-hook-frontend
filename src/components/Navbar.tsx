import { Button } from "@heroui/react";
import { Link, useLocation } from "react-router-dom";
import { useAppKit, useAppKitAccount } from '@reown/appkit/react'

export function Navbar() {
  const { open } = useAppKit()
  const { address, isConnected } = useAppKitAccount()
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="border-b border-border bg-surface">
      <div className="max-w-7xl mx-auto px-8 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-linear-to-br from-accent to-cyan-400 flex items-center justify-center">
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
          {isConnected && address ? (
            <div className="flex items-center gap-2">
              <div className="px-3 py-1 rounded-lg bg-success/10 text-success text-sm font-mono">
                {address.slice(0, 6)}...{address.slice(-4)}
              </div>
              <Button variant="ghost" size="sm" onPress={() => open()}>
                Manage
              </Button>
            </div>
          ) : (
            <Button variant="primary" className="bg-accent hover:bg-accent/90" onPress={() => open()}>
              Connect Wallet
            </Button>
          )}
        </div>
      </div>
    </nav>
  );
}
