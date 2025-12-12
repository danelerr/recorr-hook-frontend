import { useState, useEffect } from "react";
import { Card, Button, Label, Alert, Chip } from "@heroui/react";
import { useAppKitAccount } from '@reown/appkit/react';
import { useWriteContract, useWaitForTransactionReceipt, useReadContract, useBlockNumber } from 'wagmi';
import { parseUnits, formatUnits, BaseError, encodeAbiParameters, concatHex, toHex } from 'viem';
import { CorridorStatus } from "../components/CorridorStatus";
import { FaucetButton } from "../components/FaucetButton";
import { Toast } from "../components/Toast";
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
  // NOTE: Removed useRecorr/addIntent - we're 100% onchain now, intents loaded via events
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

  // Log swap transaction status changes
  useEffect(() => {
    if (swapHash) {
      console.log('📝 Swap transaction hash received:', swapHash);
      console.log('  - isSwapLoading:', isSwapLoading);
      console.log('  - isSwapSuccess:', isSwapSuccess);
      console.log('  - View on Etherscan: https://sepolia.etherscan.io/tx/' + swapHash);
    }
  }, [swapHash, isSwapLoading, isSwapSuccess]);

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
  // Note: Intent ID will be captured by useOnchainIntents via IntentCreated event
  useEffect(() => {
    if (!isSwapSuccess || !swapHash || !address) return;

    console.log('🎉 SWAP SUCCESS DETECTED!');
    console.log('  - Transaction hash:', swapHash);
    console.log('  - User address:', address);
    console.log('  - Mode was:', mode);
    console.log('  - If ASYNC mode, intent should be created onchain');
    console.log('  - Intent will appear in useOnchainIntents hook via IntentCreated event');
    console.log('  - Check OperatorPage or IntentsPage to see the new intent');

    // Refetch balances after successful swap
    console.log('🔄 Refetching balances...');
    refetchUsdcBalance();
    refetchBobBalance();
    refetchAllowance();

    // Show success and reset form (use queueMicrotask for React 19)
    queueMicrotask(() => {
      console.log('✅ Showing success message and resetting form');
      setShowSuccess(true);
      setAmountIn("");
    });
  }, [isSwapSuccess, swapHash, address, refetchUsdcBalance, refetchBobBalance, refetchAllowance, mode]);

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
      console.log('📊 Current state:', {
        mode,
        amountIn,
        tokenIn: tokenInSymbol,
        tokenOut: tokenOutSymbol,
        zeroForOne,
        estimatedOut,
        deadline: deadline + ' minutes'
      });
      
      // Fix deadline: convertir correctamente a timestamp en segundos
      const deadlineTimestamp = Math.floor(Date.now() / 1000) + parseInt(deadline) * 60;
      const deadlineInMs = deadlineTimestamp * 1000;
      console.log('⏰ Deadline calculation:', {
        now: Date.now(),
        deadlineMinutes: deadline,
        deadlineTimestamp: deadlineTimestamp,
        deadlineInMs: deadlineInMs,
        deadlineDate: new Date(deadlineInMs).toLocaleString()
      });
      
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
        
        console.log('📝 ASYNC MODE - Creating intent with params:', {
          minOutWei: minOutWei.toString(),
          deadlineTimestamp,
          hookDataLength: hookData.length,
          hookData: hookData.substring(0, 20) + '...'
        });
        console.log('🎯 Intent will be created onchain and loaded via IntentCreated event');
      } else {
        // INSTANT MODE: Empty hookData for immediate settlement
        hookData = "0x";
        console.log('⚡ INSTANT MODE - No intent creation');
      }
      
      // Call Router.swap with correct signature (6 parameters)
      console.log('📤 Calling RecorrRouter.swap with params:');
      console.log('  - Router address:', RECORR_ROUTER_ADDRESS);
      console.log('  - poolKey:', POOL_KEY);
      console.log('  - zeroForOne:', zeroForOne);
      console.log('  - amountSpecified:', amountSpecified.toString());
      console.log('  - sqrtPriceLimitX96:', sqrtPriceLimitX96.toString());
      console.log('  - hookData:', hookData);
      console.log('  - minOutWei:', minOutWei.toString());
      console.log('  - tokenIn:', tokenIn);
      console.log('  - allowance:', allowance?.toString());
      console.log('  - gas limit: 12,000,000');

      try {
        console.log('🔄 Calling executeSwapAsync...');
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
        console.log('✅ Swap transaction submitted successfully!');
        console.log('⏳ Waiting for blockchain confirmation...');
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
          <Alert className="mb-6 border-2 border-danger bg-danger-soft-hover">
            <Alert.Title className="text-danger text-lg font-bold">❌ ERROR</Alert.Title>
            <Alert.Description className="text-foreground font-medium text-base">{errorMessage}</Alert.Description>
            <Alert.Description className="text-muted text-sm mt-2">
              💡 Open browser console (F12) to see detailed logs
            </Alert.Description>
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
          <Alert className="mb-6 border-2 border-cyan-400 bg-cyan-400/20">
            <Alert.Title className="text-cyan-400 text-lg font-bold">
              {isSwapping ? "⏳ CONFIRM IN WALLET" : "⌛ WAITING FOR CONFIRMATION"}
            </Alert.Title>
            <Alert.Description className="text-foreground font-medium">
              {isSwapping 
                ? mode === "async"
                  ? "🎯 Creating ASYNC INTENT - Please confirm in MetaMask/Wallet"
                  : "⚡ Creating INSTANT SWAP - Please confirm in MetaMask/Wallet"
                : mode === "async"
                ? "⏰ Creating intent onchain... Check console for transaction hash"
                : "⏰ Executing swap onchain... Check console for transaction hash"}
            </Alert.Description>
            {swapHash && (
              <Alert.Description className="text-muted text-sm mt-2">
                Tx: <a href={`https://sepolia.etherscan.io/tx/${swapHash}`} target="_blank" rel="noopener noreferrer" className="text-cyan-400 underline">{swapHash.substring(0, 10)}...{swapHash.substring(swapHash.length - 8)}</a>
              </Alert.Description>
            )}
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
                      // Refetch allowance for new tokenIn immediately
                      setTimeout(() => refetchAllowance(), 0);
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

      {/* Success Message */}
      {showSuccess && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-2xl px-4">
          <Alert className="border-2 border-success bg-success-soft-hover shadow-2xl">
            <Alert.Title className="text-success text-xl font-bold">
              ✅ {mode === "async" ? "ASYNC INTENT CREATED!" : "SWAP COMPLETED!"}
            </Alert.Title>
            <Alert.Description className="text-foreground font-medium text-base mt-2">
              {mode === "async" 
                ? "🎯 Your intent has been created onchain! Go to 'My Intents' page to see it, or check OperatorPage for pending intents."
                : "⚡ Your swap has been executed instantly on the AMM."}
            </Alert.Description>
            <Alert.Description className="text-muted text-sm mt-2">
              Check browser console (F12) for transaction details and intent ID.
            </Alert.Description>
            <Button
              variant="ghost"
              size="sm"
              className="mt-3"
              onPress={() => setShowSuccess(false)}
            >
              Close
            </Button>
          </Alert>
        </div>
      )}

      {/* Toast Notification */}
      <Toast
        show={false}
        message=""
        type="success"
        onHide={() => {}}
      />
    </div>
  );
}
