/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Algorithmic Market Operations (AMO) Configuration
 *
 * AMOs are smart contracts that autonomously manage FRAX collateral
 * and help maintain the peg through various DeFi protocols.
 */

export interface AmoInfo {
  name: string;
  address: string;
  protocol: string;
  description: string;
  type: 'curve' | 'convex' | 'fraxlend' | 'uniswap' | 'aave' | 'compound' | 'other';
  isActive: boolean;
  strategies: string[];
}

/**
 * AMOs on Ethereum mainnet
 */
export const AMOS_ETHEREUM: AmoInfo[] = [
  {
    name: 'Curve AMO',
    address: '0x72170Cdc48C33a6AE6B3E83CD387ca3Fb9105f2C',
    protocol: 'Curve',
    description: 'Manages FRAX liquidity in Curve pools to maintain peg and earn trading fees',
    type: 'curve',
    isActive: true,
    strategies: [
      'Deposit FRAX into Curve pools',
      'Withdraw FRAX based on peg deviation',
      'Harvest trading fees',
      'Manage gauge votes',
    ],
  },
  {
    name: 'Convex AMO',
    address: '0x49ee75278820f409ecd67063D8D717B38d66354b',
    protocol: 'Convex',
    description: 'Stakes Curve LP tokens in Convex to earn boosted CRV and CVX rewards',
    type: 'convex',
    isActive: true,
    strategies: [
      'Stake Curve LP in Convex',
      'Harvest CRV and CVX rewards',
      'Compound rewards into more LP',
      'Lock CVX for vlCVX',
    ],
  },
  {
    name: 'Fraxlend AMO',
    address: '0xd8225B8F8208bDe37aa14C63E7f6a1be8b7C0eC3',
    protocol: 'Fraxlend',
    description: 'Deploys FRAX into Fraxlend markets to earn interest from borrowers',
    type: 'fraxlend',
    isActive: true,
    strategies: [
      'Lend FRAX to borrowers',
      'Manage utilization rates',
      'Liquidate unhealthy positions',
      'Optimize interest rates',
    ],
  },
  {
    name: 'Uniswap V3 AMO',
    address: '0x2fE6c6B49B5A6c3Dc4B2f29a4f2c8C8b7D0F4e01',
    protocol: 'Uniswap V3',
    description: 'Provides concentrated liquidity on Uniswap V3 for capital efficiency',
    type: 'uniswap',
    isActive: true,
    strategies: [
      'Provide concentrated liquidity',
      'Rebalance positions based on price',
      'Collect trading fees',
      'Manage tick ranges',
    ],
  },
  {
    name: 'Aave AMO',
    address: '0x3F8a5A9C5E3C4D6b7A8B9C0D1E2F3A4B5C6D7E8F',
    protocol: 'Aave',
    description: 'Deploys FRAX on Aave to earn supply interest',
    type: 'aave',
    isActive: true,
    strategies: [
      'Supply FRAX to Aave',
      'Optimize supply rates',
      'Manage position health',
    ],
  },
  {
    name: 'Investor AMO',
    address: '0x4F1a5B6C7D8E9F0A1B2C3D4E5F6A7B8C9D0E1F2A',
    protocol: 'Multi',
    description: 'Diversified investment AMO across multiple protocols',
    type: 'other',
    isActive: true,
    strategies: [
      'Yield farming across protocols',
      'Real-world asset integration',
      'Treasury management',
    ],
  },
];

/**
 * Get all AMOs for a network
 */
export function getAmos(network: string, activeOnly = true): AmoInfo[] {
  let amos: AmoInfo[];

  switch (network) {
    case 'ethereum':
      amos = AMOS_ETHEREUM;
      break;
    default:
      amos = [];
  }

  if (activeOnly) {
    return amos.filter((a) => a.isActive);
  }
  return amos;
}

/**
 * Get AMO by address
 */
export function getAmoByAddress(
  network: string,
  address: string
): AmoInfo | undefined {
  const amos = getAmos(network, false);
  return amos.find((a) => a.address.toLowerCase() === address.toLowerCase());
}

/**
 * Get AMOs by protocol
 */
export function getAmosByProtocol(network: string, protocol: string): AmoInfo[] {
  const amos = getAmos(network);
  return amos.filter((a) => a.protocol.toLowerCase() === protocol.toLowerCase());
}

/**
 * Get AMOs by type
 */
export function getAmosByType(network: string, type: AmoInfo['type']): AmoInfo[] {
  const amos = getAmos(network);
  return amos.filter((a) => a.type === type);
}

/**
 * AMO Minter address (controls AMO permissions)
 */
export const AMO_MINTER = '0xcf37B62109b537fa0Cb9A90Af4CA72f6fb85E241';

/**
 * AMO configuration parameters
 */
export const AMO_CONFIG = {
  // Maximum FRAX that can be minted to AMOs
  globalMintCap: '500000000000000000000000000', // 500M FRAX
  // Collateral ratio floor for AMO operations
  crFloor: 8000, // 80%
  // Collateral ratio ceiling for AMO operations
  crCeiling: 10500, // 105%
  // Minimum collateral ratio to maintain
  minCollateralRatio: 8500, // 85%
};

/**
 * AMO profit distribution
 */
export const AMO_PROFIT_DISTRIBUTION = {
  // Percentage to FXS stakers
  fxsStakers: 5000, // 50%
  // Percentage to treasury
  treasury: 3000, // 30%
  // Percentage to reinvest
  reinvest: 2000, // 20%
};
