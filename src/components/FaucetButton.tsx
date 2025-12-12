import { useState, useEffect, useRef } from 'react';
import { Button, Card, Alert } from '@heroui/react';
import { useAppKitAccount } from '@reown/appkit/react';
import { useWriteContract, useWaitForTransactionReceipt, useReadContract } from 'wagmi';
import { formatUnits } from 'viem';
import { MOCK_USDC_ADDRESS, MOCK_BOB_ADDRESS, ERC20_ABI } from '../config/contracts';

export function FaucetButton() {
  const { address, isConnected } = useAppKitAccount();
  const [showSuccess, setShowSuccess] = useState(false);
  const prevUsdcSuccessRef = useRef(false);
  const prevBobSuccessRef = useRef(false);

  // Read USDC balance
  const { data: usdcBalance, refetch: refetchUsdc } = useReadContract({
    address: MOCK_USDC_ADDRESS,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: address ? [address as `0x${string}`] : undefined,
  });

  // Read BOB balance
  const { data: bobBalance, refetch: refetchBob } = useReadContract({
    address: MOCK_BOB_ADDRESS,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: address ? [address as `0x${string}`] : undefined,
  });

  // Mint USDC
  const { writeContract: mintUsdc, data: usdcHash, isPending: isUsdcPending } = useWriteContract();
  
  // Mint BOB
  const { writeContract: mintBob, data: bobHash, isPending: isBobPending } = useWriteContract();

  // Wait for USDC transaction
  const { isLoading: isUsdcLoading, isSuccess: isUsdcSuccess } = useWaitForTransactionReceipt({
    hash: usdcHash,
  });

  // Wait for BOB transaction
  const { isLoading: isBobLoading, isSuccess: isBobSuccess } = useWaitForTransactionReceipt({
    hash: bobHash,
  });

  const handleMintUsdc = () => {
    if (!isConnected) return;
    mintUsdc({
      address: MOCK_USDC_ADDRESS,
      abi: ERC20_ABI,
      functionName: 'faucet'
    });
  };

  const handleMintBob = () => {
    if (!isConnected) return;
    mintBob({
      address: MOCK_BOB_ADDRESS,
      abi: ERC20_ABI,
      functionName: 'faucet'
    });
  };

  const handleMintBoth = () => {
    if (!isConnected) return;
    
    // Mint USDC
    mintUsdc({
      address: MOCK_USDC_ADDRESS,
      abi: ERC20_ABI,
      functionName: 'faucet'
    });
    
    // Mint BOB after 2 seconds
    setTimeout(() => {
      mintBob({
        address: MOCK_BOB_ADDRESS,
        abi: ERC20_ABI,
        functionName: 'faucet'
      });
    }, 2000);
  };

  // Handle USDC mint success (only on transition from false to true)
  useEffect(() => {
    if (isUsdcSuccess && !prevUsdcSuccessRef.current) {
      prevUsdcSuccessRef.current = true;
      refetchUsdc();
      // Use queueMicrotask to avoid React 19 cascading setState warning
      queueMicrotask(() => {
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
      });
    } else if (!isUsdcSuccess) {
      prevUsdcSuccessRef.current = false;
    }
  }, [isUsdcSuccess, refetchUsdc]);

  // Handle BOB mint success (only on transition from false to true)
  useEffect(() => {
    if (isBobSuccess && !prevBobSuccessRef.current) {
      prevBobSuccessRef.current = true;
      refetchBob();
      // Use queueMicrotask to avoid React 19 cascading setState warning
      queueMicrotask(() => {
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
      });
    } else if (!isBobSuccess) {
      prevBobSuccessRef.current = false;
    }
  }, [isBobSuccess, refetchBob]);

  const isPending = isUsdcPending || isBobPending || isUsdcLoading || isBobLoading;

  const formattedUsdcBalance = usdcBalance ? formatUnits(usdcBalance as bigint, 6) : '0';
  const formattedBobBalance = bobBalance ? formatUnits(bobBalance as bigint, 6) : '0';

  if (!isConnected) {
    return (
      <Card variant="default" className="border border-border">
        <Card.Content className="p-4">
          <p className="text-sm text-muted text-center">Connect wallet to get test tokens</p>
        </Card.Content>
      </Card>
    );
  }

  return (
    <Card variant="default" className="border border-border">
      <Card.Header>
        <Card.Title className="text-lg">🎁 Test Token Faucet</Card.Title>
        <Card.Description>Get free USDC and BOB tokens for testing on Sepolia</Card.Description>
      </Card.Header>
      <Card.Content className="space-y-4">
        {showSuccess && (
          <Alert className="border border-success bg-success/10">
            <Alert.Title className="text-success">Tokens Minted! 🎉</Alert.Title>
            <Alert.Description className="text-muted">
              You received 10,000 tokens. Check your balance below.
            </Alert.Description>
          </Alert>
        )}

        {/* Current Balances */}
        <div className="grid grid-cols-2 gap-4 p-4 rounded-lg bg-surface border border-border">
          <div>
            <p className="text-xs text-muted mb-1">USDC Balance</p>
            <p className="text-lg font-bold text-foreground">{formattedUsdcBalance}</p>
          </div>
          <div>
            <p className="text-xs text-muted mb-1">BOB Balance</p>
            <p className="text-lg font-bold text-foreground">{formattedBobBalance}</p>
          </div>
        </div>

        {/* Faucet Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="secondary"
            size="md"
            onPress={handleMintUsdc}
            isDisabled={isPending}
          >
            {isUsdcPending || isUsdcLoading ? '⏳ Minting...' : '💵 Get USDC'}
          </Button>
          <Button
            variant="secondary"
            size="md"
            onPress={handleMintBob}
            isDisabled={isPending}
          >
            {isBobPending || isBobLoading ? '⏳ Minting...' : '💰 Get BOB'}
          </Button>
        </div>

        <Button
          variant="primary"
          size="lg"
          className="w-full font-semibold bg-accent hover:bg-accent/90"
          onPress={handleMintBoth}
          isDisabled={isPending}
        >
          {isPending ? '⏳ Minting Tokens...' : '🎁 Get Both Tokens (10k each)'}
        </Button>

        <p className="text-xs text-muted text-center">
          Each click gives you 10,000 tokens. No cooldown, unlimited mints for testing!
        </p>
      </Card.Content>
    </Card>
  );
}
