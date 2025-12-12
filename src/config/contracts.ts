// RecorrHook Contract Types and ABIs
// Deployed on Sepolia Testnet - December 11, 2025

// Network Configuration
export const SEPOLIA_CHAIN_ID = 11155111;
export const SEPOLIA_RPC = 'https://ethereum-sepolia-rpc.publicnode.com';

// Core Contracts
export const RECORR_HOOK_ADDRESS = '0xfD2984eFe82c1291BAeec241A7D47ef0b87F80c0' as const;
export const RECORR_ROUTER_ADDRESS = '0xA1ee6ACBF604e5c165129694340a9124417DCBf2' as const;
export const POOL_MANAGER_ADDRESS = '0xE03A1074c86CFeDd5C142C4F04F1a1536e203543' as const;

// Token Contracts (Mock for testnet)
export const MOCK_USDC_ADDRESS = '0x9aD20ACF1E3592efF473B510603f5f647994cE9b' as const;
export const MOCK_BOB_ADDRESS = '0xE58DC0658b462510C3A4A17372528A2C4A1a4E6D' as const;
export const MOCK_BRIDGE_ADDRESS = '0x0612A5b0917889000447070849bE035291CA20e8' as const;

// Pool Configuration
export const POOL_ID = '0x3aa9f240666b603b79bd9f409b58b326b30e308c6792065411d368509de145f3' as const;
export const POOL_KEY = {
  currency0: MOCK_USDC_ADDRESS,
  currency1: MOCK_BOB_ADDRESS,
  fee: 0x800000, // Dynamic fee flag
  tickSpacing: 60,
  hooks: RECORR_HOOK_ADDRESS
} as const;

// Uniswap v4 Price Limits
export const MIN_SQRT_PRICE = 4295128739n;
export const MAX_SQRT_PRICE = 1461446703485210103287273052203988822378723970342n;

// Deploy block for efficient log queries (avoid scanning from 0)
export const DEPLOY_BLOCK = 9816876n;
export const MAX_BLOCK_RANGE = 49_000n; // RPC limit for getLogs

// Token decimals
export const DECIMALS = 6n;

// Initial FX rate for USDC/BOB pool (1 USDC ≈ 7 BOB)
export const FX_RATE = 7n;

// RecorrHook ABI - Aligned with deployed contract (JSON format)
export const RECORR_HOOK_ABI = [
  {
    name: 'nextIntentId',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    // mapping(uint256 => Intent) getter
    name: 'intents',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: '', type: 'uint256' }],
    outputs: [
      { name: 'owner', type: 'address' },
      { name: 'zeroForOne', type: 'bool' },
      { name: 'amountSpecified', type: 'uint128' },
      { name: 'sqrtPriceLimitX96', type: 'uint160' },
      { name: 'minOut', type: 'uint256' },
      { name: 'deadline', type: 'uint48' },
      { name: 'settled', type: 'bool' },
      { name: 'poolId', type: 'bytes32' },
    ],
  },
  {
    name: 'getIntent',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'intentId', type: 'uint256' }],
    outputs: [
      {
        name: '',
        type: 'tuple',
        components: [
          { name: 'owner', type: 'address' },
          { name: 'zeroForOne', type: 'bool' },
          { name: 'amountSpecified', type: 'uint128' },
          { name: 'sqrtPriceLimitX96', type: 'uint160' },
          { name: 'minOut', type: 'uint256' },
          { name: 'deadline', type: 'uint48' },
          { name: 'settled', type: 'bool' },
          { name: 'poolId', type: 'bytes32' },
        ],
      },
    ],
  },
  {
    name: 'IntentCreated',
    type: 'event',
    inputs: [
      { name: 'intentId', type: 'uint256', indexed: true },
      { name: 'owner', type: 'address', indexed: true },
      { name: 'poolId', type: 'bytes32', indexed: true },
      { name: 'zeroForOne', type: 'bool', indexed: false },
      { name: 'amountSpecified', type: 'uint128', indexed: false },
      { name: 'minOut', type: 'uint256', indexed: false },
      { name: 'deadline', type: 'uint48', indexed: false },
    ],
  },
  {
    name: 'IntentSettled',
    type: 'event',
    inputs: [
      { name: 'intentId', type: 'uint256', indexed: true },
      { name: 'owner', type: 'address', indexed: true },
      { name: 'amountIn', type: 'uint256', indexed: false },
      { name: 'amountOut', type: 'uint256', indexed: false },
    ],
  },
  {
    name: 'settleCorridorBatch',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'intentIds', type: 'uint256[]' },
      { name: 'amountsOut', type: 'uint256[]' },
    ],
    outputs: [
      {
        name: 'cowStats',
        type: 'tuple',
        components: [
          { name: 'totalIntents', type: 'uint256' },
          { name: 'totalZeroForOne', type: 'uint256' },
          { name: 'totalOneForZero', type: 'uint256' },
          { name: 'matchedAmount', type: 'uint256' },
          { name: 'netAmountToAmm', type: 'uint256' },
          { name: 'netDirection', type: 'bool' },
          { name: 'gasSaved', type: 'uint256' },
        ],
      },
    ],
  },
  {
    name: 'getPoolFee',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'poolId', type: 'bytes32' }],
    outputs: [{ name: '', type: 'uint24' }],
  },
  {
    name: 'netFlow',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'poolId', type: 'bytes32' }],
    outputs: [{ name: '', type: 'int256' }],
  },
  {
    name: 'getIntentCount',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'poolId', type: 'bytes32' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
] as const;

// RecorrRouter ABI - Real deployed signature (6 parameters)
export const RECORR_ROUTER_ABI = [
  {
    name: 'swap',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      {
        name: 'key',
        type: 'tuple',
        components: [
          { name: 'currency0', type: 'address' },
          { name: 'currency1', type: 'address' },
          { name: 'fee', type: 'uint24' },
          { name: 'tickSpacing', type: 'int24' },
          { name: 'hooks', type: 'address' }
        ]
      },
      { name: 'zeroForOne', type: 'bool' },
      { name: 'amountSpecified', type: 'int256' },
      { name: 'sqrtPriceLimitX96', type: 'uint160' },
      { name: 'hookData', type: 'bytes' },
      { name: 'minAmountOut', type: 'uint256' }
    ],
    outputs: [{ name: 'amountOut', type: 'uint256' }]
  }
] as const;

// Backward compatibility aliases
export const USDC_ADDRESS = MOCK_USDC_ADDRESS;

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
  },
  {
    name: 'decimals',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint8' }]
  },
  {
    name: 'symbol',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'string' }]
  },
  {
    name: 'faucet',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [],
    outputs: []
  }
] as const;
