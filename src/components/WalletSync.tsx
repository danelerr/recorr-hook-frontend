import { useEffect } from 'react';
import { useAppKitAccount } from '@reown/appkit/react';
import { useRecorr } from '../context/RecorrContext';

export function WalletSync() {
  const { address, isConnected } = useAppKitAccount();
  const { connectWallet, disconnectWallet, walletAddress } = useRecorr();

  useEffect(() => {
    if (isConnected && address && address !== walletAddress) {
      console.log('Wallet connected:', address);
      connectWallet(address);
    } else if (!isConnected && walletAddress) {
      console.log('Wallet disconnected');
      disconnectWallet();
    }
  }, [isConnected, address, walletAddress, connectWallet, disconnectWallet]);

  return null; // This component doesn't render anything
}
