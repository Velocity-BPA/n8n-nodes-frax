/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Network Configuration Constants
 *
 * Defines RPC endpoints, chain IDs, and network-specific settings
 * for all supported blockchains in the Frax ecosystem.
 */

export interface NetworkConfig {
  name: string;
  chainId: number;
  rpcUrl: string;
  blockExplorer: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  isL2: boolean;
  fraxtalBridge?: string;
}

export const NETWORKS: Record<string, NetworkConfig> = {
  ethereum: {
    name: 'Ethereum Mainnet',
    chainId: 1,
    rpcUrl: 'https://eth.llamarpc.com',
    blockExplorer: 'https://etherscan.io',
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18,
    },
    isL2: false,
  },
  fraxtal: {
    name: 'Fraxtal',
    chainId: 252,
    rpcUrl: 'https://rpc.frax.com',
    blockExplorer: 'https://fraxscan.com',
    nativeCurrency: {
      name: 'Frax Ether',
      symbol: 'frxETH',
      decimals: 18,
    },
    isL2: true,
    fraxtalBridge: '0x34C0bD5877A5Ee7099D0f5688D65F4bB9158BDE2',
  },
  arbitrum: {
    name: 'Arbitrum One',
    chainId: 42161,
    rpcUrl: 'https://arb1.arbitrum.io/rpc',
    blockExplorer: 'https://arbiscan.io',
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18,
    },
    isL2: true,
  },
  optimism: {
    name: 'Optimism',
    chainId: 10,
    rpcUrl: 'https://mainnet.optimism.io',
    blockExplorer: 'https://optimistic.etherscan.io',
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18,
    },
    isL2: true,
  },
  polygon: {
    name: 'Polygon',
    chainId: 137,
    rpcUrl: 'https://polygon-rpc.com',
    blockExplorer: 'https://polygonscan.com',
    nativeCurrency: {
      name: 'MATIC',
      symbol: 'MATIC',
      decimals: 18,
    },
    isL2: false,
  },
  base: {
    name: 'Base',
    chainId: 8453,
    rpcUrl: 'https://mainnet.base.org',
    blockExplorer: 'https://basescan.org',
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18,
    },
    isL2: true,
  },
  bnb: {
    name: 'BNB Chain',
    chainId: 56,
    rpcUrl: 'https://bsc-dataseed.binance.org',
    blockExplorer: 'https://bscscan.com',
    nativeCurrency: {
      name: 'BNB',
      symbol: 'BNB',
      decimals: 18,
    },
    isL2: false,
  },
  avalanche: {
    name: 'Avalanche',
    chainId: 43114,
    rpcUrl: 'https://api.avax.network/ext/bc/C/rpc',
    blockExplorer: 'https://snowtrace.io',
    nativeCurrency: {
      name: 'AVAX',
      symbol: 'AVAX',
      decimals: 18,
    },
    isL2: false,
  },
};

/**
 * Get network configuration by network key
 */
export function getNetworkConfig(network: string): NetworkConfig {
  const config = NETWORKS[network];
  if (!config) {
    throw new Error(`Unknown network: ${network}. Supported networks: ${Object.keys(NETWORKS).join(', ')}`);
  }
  return config;
}

/**
 * Get chain ID for a network
 */
export function getChainId(network: string): number {
  return getNetworkConfig(network).chainId;
}

/**
 * Get RPC URL for a network
 */
export function getRpcUrl(network: string, customRpcUrl?: string): string {
  if (customRpcUrl) {
    return customRpcUrl;
  }
  return getNetworkConfig(network).rpcUrl;
}

/**
 * Get block explorer URL for a network
 */
export function getBlockExplorerUrl(network: string): string {
  return getNetworkConfig(network).blockExplorer;
}

/**
 * Check if network is supported
 */
export function isNetworkSupported(network: string): boolean {
  return network in NETWORKS;
}

/**
 * Get all supported network keys
 */
export function getSupportedNetworks(): string[] {
  return Object.keys(NETWORKS);
}
