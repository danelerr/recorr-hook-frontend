// RecorrHook Contract Types and ABIs
// This is a placeholder - update with actual deployed contract addresses

export const RECORR_HOOK_ADDRESS = '0x0000000000000000000000000000000000000000' as const;

// Minimal ABI for intent creation
export const RECORR_HOOK_ABI = [
  {
    name: 'createIntent',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'direction', type: 'uint8' },
      { name: 'amountIn', type: 'uint256' },
      { name: 'minOut', type: 'uint256' },
      { name: 'deadline', type: 'uint256' },
      { name: 'mode', type: 'uint8' }
    ],
    outputs: [{ name: 'intentId', type: 'uint256' }]
  },
  {
    name: 'settleBatch',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'intentIds', type: 'uint256[]' }
    ],
    outputs: []
  }
] as const;

// USDC Contract (example for Sepolia testnet)
export const USDC_ADDRESS = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238' as const;

export const ERC20_ABI = [
  {
    name: 'approve',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    outputs: [{ name: '', type: 'bool' }]
  },
  {
    name: 'allowance',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' }
    ],
    outputs: [{ name: '', type: 'uint256' }]
  },
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }]
  }
] as const;
