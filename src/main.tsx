import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { WagmiProvider } from 'wagmi'
import { QueryClientProvider } from '@tanstack/react-query'
import { wagmiAdapter, queryClient } from './config/reown'
import './index.css'
import App from './App.tsx'

// Handle unhandled promise rejections (wallet rejections, etc)
window.addEventListener('unhandledrejection', (event) => {
  const error = event.reason;
  
  // Log wallet rejection errors but don't show them as uncaught
  if (error?.code === 4001 || error?.message?.includes('User rejected')) {
    console.log('ℹ️ User rejected transaction (caught by global handler)');
    event.preventDefault(); // Prevent "Uncaught (in promise)" in console
    return;
  }
  
  // Log other unhandled rejections normally
  console.error('⚠️ Unhandled promise rejection:', error);
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <WagmiProvider config={wagmiAdapter.wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </WagmiProvider>
  </StrictMode>,
)
