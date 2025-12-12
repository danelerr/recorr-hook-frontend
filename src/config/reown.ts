import { createAppKit } from '@reown/appkit/react'
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi'
import { arbitrum, mainnet, sepolia, polygon, base } from '@reown/appkit/networks'
import type { AppKitNetwork } from '@reown/appkit/networks'
import { QueryClient } from '@tanstack/react-query'

// 1. Get projectId from environment variables
export const projectId = import.meta.env.VITE_REOWN_PROJECT_ID

if (!projectId) {
  throw new Error('VITE_REOWN_PROJECT_ID is not defined in .env file')
}

// 2. Set up Wagmi adapter  
// Sepolia primero para RecorrHook demo
export const networks: [AppKitNetwork, ...AppKitNetwork[]] = [sepolia, mainnet, arbitrum, polygon, base]

export const wagmiAdapter = new WagmiAdapter({
  networks,
  projectId,
  ssr: false
})

// 3. Create modal
export const metadata = {
  name: 'RecorrHook',
  description: 'Async Corridor Protocol for Uniswap v4',
  url: 'https://recorrhook.app',
  icons: ['https://avatars.githubusercontent.com/u/37784886']
}

// 4. Create QueryClient
export const queryClient = new QueryClient()

// 5. Create modal instance
createAppKit({
  adapters: [wagmiAdapter],
  networks,
  metadata: {
    ...metadata,
    url: typeof window !== 'undefined' ? window.location.origin : 'https://recorrhook.app'
  },
  projectId,
  features: {
    analytics: false, // Disable to avoid blocked requests
    email: false,
    socials: []
  },
  themeMode: 'dark',
  themeVariables: {
    '--w3m-accent': '#ec4899',
    '--w3m-color-mix': '#020617',
    '--w3m-border-radius-master': '8px'
  }
})
