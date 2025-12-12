import { useState, useEffect } from "react";
import { Card, Button, Label, Alert, Chip } from "@heroui/react";
import { useAppKitAccount } from '@reown/appkit/react';
import { useWriteContract, useWaitForTransactionReceipt, useReadContract, useBlockNumber } from 'wagmi';
import { parseUnits, formatUnits, BaseError, encodeAbiParameters, concatHex, toHex } from 'viem';
import { CorridorStatus } from "../components/CorridorStatus";
import { FaucetButton } from "../components/FaucetButton";
import { Toast } from "../components/Toast";
import { useRecorr } from "../context/RecorrContext";
import { 
  MOCK_USDC_ADDRESS,
  MOCK_BOB_ADDRESS,
  ERC20_ABI,
  POOL_KEY,
  RECORR_ROUTER_ADDRESS,
  RECORR_ROUTER_ABI,
  MIN_SQRT_PRICE,
  MAX_SQRT_PRICE
} from "../config/contracts";
import type { IntentMode } from "../types";

export function SwapPage() {
  const { addIntent } = useRecorr();
  const { address, isConnected } = useAppKitAccount();
  const [amountIn, setAmountIn] = useState("");
  const [mode, setMode] = useState<IntentMode>("async");
  const [deadline, setDeadline] = useState("30"); // minutes
  const [showSuccess, setShowSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [zeroForOne, setZeroForOne] = useState(true); // true: USDC->BOB, false: BOB->USDC
  const [pendingApprovalHash, setPendingApprovalHash] = useState<`0x${string}` | undefined>();

  // Spender is always Router (it handles unlock/settle for both modes)
  const spender = RECORR_ROUTER_ADDRESS;
  
  // Dynamic token addresses based on direction
  const tokenIn = zeroForOne ? MOCK_USDC_ADDRESS : MOCK_BOB_ADDRESS;
  const tokenInSymbol = zeroForOne ? 'USDC' : 'BOB';
  const tokenOutSymbol = zeroForOne ? 'BOB' : 'USDC';
  
  // Watch block number for auto-refresh
  const { data: bn } = useBlockNumber({ watch: true });

  // Read USDC balance
  const { data: usdcBalance, refetch: refetchUsdcBalance } = useReadContract({
    address: MOCK_USDC_ADDRESS,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: address ? [address as `0x${string}`] : undefined,
    query: { enabled: !!address }
  });

  // Read BOB balance
  const { data: bobBalance, refetch: refetchBobBalance } = useReadContract({
    address: MOCK_BOB_ADDRESS,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: address ? [address as `0x${string}`] : undefined,
    query: { enabled: !!address }
  });

  // Read allowance for tokenIn (dynamic based on swap direction)
  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: tokenIn,
    abi: ERC20_ABI,
    functionName: 'allowance',
    args: address ? [address as `0x${string}`, spender] : undefined,
    query: { enabled: !!address }
  });

  // Read BOB allowance (for future BOB -> USDC swaps)
  // const { data: bobAllowance } = useReadContract({
  //   address: MOCK_BOB_ADDRESS,
  //   abi: ERC20_ABI,
  //   functionName: 'allowance',
  //   args: address ? [address as `0x${string}`, RECORR_ROUTER_ADDRESS] : undefined,
  // });

  // Write contract hooks with async support
  const { writeContractAsync: approveAsync, isPending: isApproving } = useWriteContract();
  const { writeContractAsync: executeSwapAsync, data: swapHash, isPending: isSwapping } = useWriteContract();

  // Wait for approval transaction
  const { isLoading: isApprovalLoading, isSuccess: isApprovalSuccess } = useWaitForTransactionReceipt({
    hash: pendingApprovalHash,
  });

  // Wait for swap transaction
  const { isLoading: isSwapLoading, isSuccess: isSwapSuccess } = useWaitForTransactionReceipt({
    hash: swapHash,
  });

  // Auto-refresh balances and allowance on new blocks
  useEffect(() => {
    if (!address) return;
    refetchUsdcBalance();
    refetchBobBalance();
    refetchAllowance();
  }, [bn, address, refetchUsdcBalance, refetchBobBalance, refetchAllowance]);

  // Refetch allowance when approval is confirmed
  useEffect(() => {
    if (isApprovalSuccess && pendingApprovalHash) {
      console.log('✅ Approval confirmed, refreshing allowance...');
      setTimeout(() => {
        refetchAllowance();
        setPendingApprovalHash(undefined);
      }, 1000); // Small delay to ensure blockchain state is updated
    }
  }, [isApprovalSuccess, pendingApprovalHash, refetchAllowance]);

  // Rates dependen de la dirección del swap
  // USDC->BOB: ~1:7 ratio (1 USDC = ~7 BOB)
  // BOB->USDC: ~7:1 ratio (7 BOB = ~1 USDC)
  const baseRate = zeroForOne ? 7.0 : (1.0 / 7.0);
  const estimatedFee = mode === "async" ? 0.08 : 0.15;
  const feeMultiplier = 1 - (estimatedFee / 100);
  const estimatedOut = amountIn ? (parseFloat(amountIn) * baseRate * feeMultiplier).toFixed(2) : "0";

  // Side-effect: Show success when transaction succeeds
  // Note: Intent ID will be captured by useUserIntents via IntentCreated event
  useEffect(() => {
    if (!isSwapSuccess || !swapHash || !address) return;

    // Refetch balances after successful swap
    refetchUsdcBalance();
    refetchBobBalance();
    refetchAllowance();

    // Show success and reset form (use queueMicrotask for React 19)
    queueMicrotask(() => {
      setShowSuccess(true);
      setAmountIn("");
    });
  }, [isSwapSuccess, swapHash, address, refetchUsdcBalance, refetchBobBalance, refetchAllowance]);

  const formattedUsdcBalance = usdcBalance ? formatUnits(usdcBalance as bigint, 6) : "0";
  const formattedBobBalance = bobBalance ? formatUnits(bobBalance as bigint, 6) : "0";
  
  // Dynamic balance for tokenIn
  const tokenInBalance = zeroForOne ? usdcBalance : bobBalance;
  const formattedTokenInBalance = tokenInBalance ? formatUnits(tokenInBalance as bigint, 6) : "0";
  
  // Check if needs approval for current tokenIn
  const needsApproval = !!address && !!amountIn
    ? allowance !== undefined
      ? (allowance as bigint) < parseUnits(amountIn, 6)
      : true
    : false;

  const handleApprove = async () => {
    if (!amountIn) {
      console.warn('⚠️ handleApprove called without amountIn');
      return;
    }
    
    try {
      setErrorMessage("");
      console.log('🔄 Requesting approval for', tokenInSymbol, 'to', spender);
      
      // Approve infinite allowance for better UX (like Uniswap)
      const MAX_UINT256 = (2n ** 256n) - 1n;
      
      try {
        const hash = await approveAsync({
          address: tokenIn,
          abi: ERC20_ABI,
          functionName: 'approve',
          args: [spender, MAX_UINT256]
        });
        
        console.log('📝 Approval tx submitted:', hash);
        setPendingApprovalHash(hash);
        
        // Don't refetch immediately - wait for confirmation in useEffect
      } catch (innerErr) {
        console.error('❌ approveAsync error:', innerErr);
        throw innerErr; // Re-throw to outer catch
      }
    } catch (e) {
      const err = e as BaseError;
      console.error('❌ Approve error (outer catch):', err);
      
      // Provide user-friendly error messages
      let errorMsg = err.shortMessage ?? err.message ?? `Failed to approve ${tokenInSymbol}`;
      
      // Check error code first (more reliable)
      const errorCode = (err as any)?.code;
      if (errorCode === 4001) {
        errorMsg = 'Approval cancelled by user';
      } else if (errorMsg.toLowerCase().includes('user rejected') || errorMsg.toLowerCase().includes('user denied')) {
        errorMsg = 'Approval cancelled by user';
      } else if (errorMsg.toLowerCase().includes('insufficient funds')) {
        errorMsg = 'Insufficient funds for gas';
      }
      
      setErrorMessage(errorMsg);
      setPendingApprovalHash(undefined);
    }
  };

  const handleSubmit = async () => {
    console.log('🚀 handleSubmit called', { isConnected, address, amountIn, mode, needsApproval });
    
    if (!isConnected || !address) {
      setErrorMessage("Please connect your wallet first");
      console.warn('⚠️ Wallet not connected');
      return;
    }

    if (!amountIn || parseFloat(amountIn) <= 0) {
      setErrorMessage("Please enter a valid amount");
      console.warn('⚠️ Invalid amount:', amountIn);
      return;
    }

    // Check balance for tokenIn
    if (parseFloat(amountIn) > parseFloat(formattedTokenInBalance)) {
      setErrorMessage(`Insufficient ${tokenInSymbol} balance`);
      console.warn('⚠️ Insufficient balance:', amountIn, '>', formattedTokenInBalance);
      return;
    }

    // Check approval before swap
    if (needsApproval) {
      setErrorMessage(`Please approve ${tokenInSymbol} first`);
      console.warn('⚠️ Approval needed. Current allowance:', allowance?.toString());
      return;
    }

    try {
      setErrorMessage("");
      console.log('✅ All validations passed, proceeding with swap...');
      // Fix deadline: convertir correctamente a timestamp en segundos
      const deadlineTimestamp = Math.floor(Date.now() / 1000) + parseInt(deadline) * 60;
      const amountWei = parseUnits(amountIn, 6);
      const minOutWei = parseUnits(estimatedOut, 6);
      
      // Uniswap v4: amountSpecified MUST be negative for exactInput
      const amountSpecified = -BigInt(amountWei);
      // sqrtPriceLimitX96 depends on direction
      const sqrtPriceLimitX96 = zeroForOne ? MIN_SQRT_PRICE + 1n : MAX_SQRT_PRICE - 1n;
      
      let hookData: `0x${string}`;
      
      if (mode === "async") {
        // ASYNC MODE: Encode hookData with intent params
        // Format: 0x01 + abi.encode(uint256 minOut, uint48 deadline)
        const intentParams = encodeAbiParameters(
          [{ type: 'uint256', name: 'minOut' }, { type: 'uint48', name: 'deadline' }],
          [minOutWei, deadlineTimestamp]
        ) as `0x${string}`;
        hookData = concatHex([toHex(1, { size: 1 }), intentParams]);
        
        // Add to local state for UI (will be replaced by real intent from events)
        addIntent({
          owner: address,
          direction: zeroForOne ? "usdc-to-bob" : "bob-to-usdc",
          amountIn,
          minOut: estimatedOut,
          mode: mode,
          deadline: deadlineTimestamp * 1000, // Convert to ms for UI
        });
      } else {
        // INSTANT MODE: Empty hookData for immediate settlement
        hookData = "0x";
      }
      
      // Call Router.swap with correct signature (6 parameters)
      console.log('Swap params:', {
        poolKey: POOL_KEY,
        zeroForOne,
        amountSpecified: amountSpecified.toString(),
        sqrtPriceLimitX96: sqrtPriceLimitX96.toString(),
        hookData,
        minOutWei: minOutWei.toString(),
        tokenIn,
        tokenInSymbol,
        allowance: allowance?.toString(),
      });

      try {
        await executeSwapAsync({
          address: RECORR_ROUTER_ADDRESS,
          abi: RECORR_ROUTER_ABI,
          functionName: 'swap',
          args: [
            POOL_KEY,
            zeroForOne,
            amountSpecified,
            sqrtPriceLimitX96,
            hookData,
            minOutWei
          ],
          gas: 12_000_000n, // Explicit gas limit to avoid RPC cap issues
        });
        console.log('✅ Swap transaction submitted successfully');
      } catch (innerErr) {
        // This catches wallet rejections and contract errors
        console.error('❌ executeSwapAsync error:', innerErr);
        throw innerErr; // Re-throw to outer catch
      }

      // Success/reset will be handled by useEffect when isSwapSuccess=true
    } catch (e) {
      const err = e as BaseError;
      console.error('❌ Transaction error (outer catch):', err);
      console.error('Error details:', {
        shortMessage: err.shortMessage,
        message: err.message,
        cause: err.cause,
        name: err.name
      });
      
      // Provide more helpful error messages
      let errorMsg = err.shortMessage ?? err.message ?? `Failed to ${mode === "async" ? "create intent" : "execute swap"}`;
      
      // Check error code first (more reliable than string matching)
      const errorCode = (err as any)?.code;
      if (errorCode === 4001) {
        errorMsg = 'Transaction cancelled by user';
      } else if (errorMsg.toLowerCase().includes('user rejected') || errorMsg.toLowerCase().includes('user denied')) {
        errorMsg = 'Transaction cancelled by user';
      } else if (errorMsg.toLowerCase().includes('insufficient funds')) {
        errorMsg = 'Insufficient funds for gas';
      } else if (errorMsg.toLowerCase().includes('nonce')) {
        errorMsg = 'Transaction conflict - please try again';
      } else if (errorMsg.toLowerCase().includes('gas required exceeds')) {
        errorMsg = 'Transaction would fail - check token balances and allowances';
      }
      
      setErrorMessage(errorMsg);
    }
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Corridor Swap</h1>
          <p className="text-muted">
            Swap USDC ↔ BOB using async intents or instant settlement
          </p>
        </div>

        {errorMessage && (
          <Alert className="mb-6 border border-danger bg-danger/10">
            <Alert.Title className="text-danger">Error</Alert.Title>
            <Alert.Description className="text-muted">{errorMessage}</Alert.Description>
          </Alert>
        )}

        {(isApproving || isApprovalLoading) && (
          <Alert className="mb-6 border border-warning bg-warning/10">
            <Alert.Title className="text-warning">⏳ Approval in Progress</Alert.Title>
            <Alert.Description className="text-muted">
              {isApproving ? "Please confirm the approval in your wallet..." : "Waiting for blockchain confirmation..."}
            </Alert.Description>
          </Alert>
        )}

        {(isSwapping || isSwapLoading) && (
          <Alert className="mb-6 border border-accent bg-accent/10">
            <Alert.Title className="text-accent">🔄 Transaction in Progress</Alert.Title>
            <Alert.Description className="text-muted">
              {isSwapping ? "Please confirm the transaction in your wallet..." : "Waiting for blockchain confirmation..."}
            </Alert.Description>
          </Alert>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Swap Card */}
          <div className="lg:col-span-2 space-y-6">
            {/* Faucet Component */}
            <FaucetButton />

            <Card variant="default" className="border border-border">
              <Card.Header>
                <Card.Title className="text-xl">Recorr Swap</Card.Title>
              </Card.Header>
              <Card.Content className="space-y-6">
                {/* Mode Selector */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-surface rounded-lg border border-border">
                  <button
                    onClick={() => setMode("async")}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                      mode === "async"
                        ? "bg-accent text-white shadow-sm"
                        : "text-muted hover:text-foreground hover:bg-surface-secondary"
                    }`}
                  >
                    <div className="flex items-center justify-center gap-2">
                      <span>⏰</span>
                      <span>Async Intent</span>
                    </div>
                  </button>
                  <button
                    onClick={() => setMode("instant")}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                      mode === "instant"
                        ? "bg-warning text-white shadow-sm"
                        : "text-muted hover:text-foreground hover:bg-surface-secondary"
                    }`}
                  >
                    <div className="flex items-center justify-center gap-2">
                      <span>⚡</span>
                      <span>Instant Swap</span>
                    </div>
                  </button>
                </div>

                {/* Token Input */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label>From</Label>
                    <span className="text-xs text-muted">
                      Balance: {isConnected ? formattedTokenInBalance : "0.00"} {tokenInSymbol}
                    </span>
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
                      <div className={`size-6 rounded-full ${zeroForOne ? 'bg-cyan-400' : 'bg-accent'}`} />
                      <span className="font-semibold">{tokenInSymbol}</span>
                    </div>
                  </div>
                </div>

                {/* Swap Direction Button */}
                <div className="flex justify-center">
                  <button
                    onClick={() => {
                      setZeroForOne((v) => !v);
                      setAmountIn('');
                      setErrorMessage('');
                    }}
                    className="p-2 rounded-lg border border-border bg-surface hover:bg-surface-secondary transition-colors"
                  >
                    <svg className="size-6 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                    </svg>
                  </button>
                </div>

                {/* Token Output */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label>To</Label>
                    <span className="text-xs text-muted">
                      Balance: {isConnected ? (zeroForOne ? formattedBobBalance : formattedUsdcBalance) : "0.00"} {tokenOutSymbol}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 p-4 rounded-lg border border-border bg-surface">
                    <div className="flex-1">
                      <span className="text-2xl font-semibold text-muted">{estimatedOut}</span>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-background">
                      <div className={`size-6 rounded-full ${zeroForOne ? 'bg-accent' : 'bg-cyan-400'}`} />
                      <span className="font-semibold">{tokenOutSymbol}</span>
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
                          Your order will be batched with others. Passes hookData with intent params for CoW matching.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-muted mb-1">Estimated Rate</p>
                        <p className="text-sm font-semibold text-foreground">
                          1 {tokenInSymbol} ≈ {baseRate.toFixed(2)} {tokenOutSymbol}
                        </p>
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
                        min="1"
                        placeholder="30"
                        className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-foreground focus:outline-none focus:border-accent"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 p-4 rounded-lg bg-warning/5 border border-warning-soft-hover">
                    <div className="flex items-start gap-2">
                      <span className="text-warning">⚡</span>
                      <div className="flex-1">
                        <p className="text-sm text-foreground font-medium mb-1">Instant Swap Mode</p>
                        <p className="text-xs text-muted">
                          Executes immediately against AMM. Passes empty hookData (0x) for instant settlement.
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-muted mb-1">Rate</p>
                        <p className="text-sm font-semibold text-foreground">
                          1 {tokenInSymbol} ≈ {baseRate.toFixed(2)} {tokenOutSymbol}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted mb-1">Fee</p>
                        <p className="text-sm font-semibold text-warning">{estimatedFee}%</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-muted mb-1">Min Received</p>
                      <p className="text-sm font-semibold text-foreground">{estimatedOut} {tokenOutSymbol}</p>
                    </div>
                  </div>
                )}

                {/* Submit Button */}
                {needsApproval && isConnected && amountIn ? (
                  <Button
                    variant="secondary"
                    size="lg"
                    className="w-full font-semibold"
                    onPress={handleApprove}
                    isDisabled={isApproving || isApprovalLoading}
                  >
                    {isApproving 
                      ? "Approving..." 
                      : isApprovalLoading 
                      ? "Confirming Approval..." 
                      : `Approve ${tokenInSymbol}`}
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full font-semibold bg-accent hover:bg-accent/90"
                    onPress={handleSubmit}
                    isDisabled={!isConnected || isSwapping || isSwapLoading || isApproving || isApprovalLoading}
                  >
                    {!isConnected
                      ? "Connect Wallet"
                      : isSwapping || isSwapLoading
                      ? mode === "async" ? "Creating Intent..." : "Swapping..."
                      : isApproving || isApprovalLoading
                      ? "Waiting for Approval..."
                      : mode === "async"
                      ? "Submit Async Intent"
                      : "Swap Now"}
                  </Button>
                )}
              </Card.Content>
            </Card>
          </div>

          {/* Corridor Status Sidebar */}
          <div>
            <CorridorStatus />
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      <Toast
        show={showSuccess}
        message={mode === "async" ? "Intent created successfully!" : "Swap completed!"}
        type="success"
        onHide={() => setShowSuccess(false)}
      />
    </div>
  );
}
