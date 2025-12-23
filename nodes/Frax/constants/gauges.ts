/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Frax Gauge Configuration
 *
 * Registry of liquidity mining gauges for Frax ecosystem.
 * Gauges distribute FXS rewards to liquidity providers.
 */

export interface GaugeInfo {
  name: string;
  address: string;
  stakingToken: string;
  stakingTokenAddress: string;
  rewardToken: string;
  rewardTokenAddress: string;
  pool: string;
  poolAddress: string;
  protocol: string;
  type: 'curve' | 'convex' | 'fraxswap' | 'uniswap' | 'sushiswap';
  isActive: boolean;
}

/**
 * Active gauges on Ethereum mainnet
 */
export const GAUGES_ETHEREUM: GaugeInfo[] = [
  {
    name: 'Curve FRAX/USDC',
    address: '0x3EF26504dbc8Dd7B7aa3E97Bc9f3813a9FC0B4B0',
    stakingToken: 'FRAX3CRV-f',
    stakingTokenAddress: '0xd632f22692FaC7611d2AA1C0D552930D43CAEd3B',
    rewardToken: 'FXS',
    rewardTokenAddress: '0x3432B6A60D23Ca0dFCa7761B7ab56459D9C964D0',
    pool: 'Curve FRAX/3CRV',
    poolAddress: '0xd632f22692FaC7611d2AA1C0D552930D43CAEd3B',
    protocol: 'Curve',
    type: 'curve',
    isActive: true,
  },
  {
    name: 'Convex FRAX/USDC',
    address: '0x963f487796d54d2f27bA6F3Fbe91154cA103b199',
    stakingToken: 'cvxFRAX3CRV-f',
    stakingTokenAddress: '0xbE0F6478E0E4894CFb14f32855603A083A57c7dA',
    rewardToken: 'FXS',
    rewardTokenAddress: '0x3432B6A60D23Ca0dFCa7761B7ab56459D9C964D0',
    pool: 'Convex FRAX/3CRV',
    poolAddress: '0xbE0F6478E0E4894CFb14f32855603A083A57c7dA',
    protocol: 'Convex',
    type: 'convex',
    isActive: true,
  },
  {
    name: 'Fraxswap FRAX/FXS',
    address: '0xda2c338350a0E59Ce71CdCED9679A3A590Dd9BEc',
    stakingToken: 'FRAX-FXS LP',
    stakingTokenAddress: '0xc0B2f8baAED9d44A5C68E8Bce6F8C3E5e8b5A7E0',
    rewardToken: 'FXS',
    rewardTokenAddress: '0x3432B6A60D23Ca0dFCa7761B7ab56459D9C964D0',
    pool: 'Fraxswap FRAX/FXS',
    poolAddress: '0xc0B2f8baAED9d44A5C68E8Bce6F8C3E5e8b5A7E0',
    protocol: 'Fraxswap',
    type: 'fraxswap',
    isActive: true,
  },
  {
    name: 'Curve frxETH/ETH',
    address: '0xa537d64881b84faffb9Ae43c951EEbF368b71cDA',
    stakingToken: 'frxETHCRV',
    stakingTokenAddress: '0xf43211935C781D5ca1a41d2041F397B8A7366C7A',
    rewardToken: 'FXS',
    rewardTokenAddress: '0x3432B6A60D23Ca0dFCa7761B7ab56459D9C964D0',
    pool: 'Curve frxETH/ETH',
    poolAddress: '0xa1F8A6807c402E4A15ef4EBa36528A3FED24E577',
    protocol: 'Curve',
    type: 'curve',
    isActive: true,
  },
  {
    name: 'Convex frxETH/ETH',
    address: '0xB4fdD7444E1d86f2F6C0E2B20165C6095C2F2696',
    stakingToken: 'cvxfrxETHCRV',
    stakingTokenAddress: '0xa1F8A6807c402E4A15ef4EBa36528A3FED24E577',
    rewardToken: 'FXS',
    rewardTokenAddress: '0x3432B6A60D23Ca0dFCa7761B7ab56459D9C964D0',
    pool: 'Convex frxETH/ETH',
    poolAddress: '0xa1F8A6807c402E4A15ef4EBa36528A3FED24E577',
    protocol: 'Convex',
    type: 'convex',
    isActive: true,
  },
];

/**
 * Get all gauges for a network
 */
export function getGauges(network: string, activeOnly = true): GaugeInfo[] {
  let gauges: GaugeInfo[];

  switch (network) {
    case 'ethereum':
      gauges = GAUGES_ETHEREUM;
      break;
    default:
      gauges = [];
  }

  if (activeOnly) {
    return gauges.filter((g) => g.isActive);
  }
  return gauges;
}

/**
 * Get gauge by address
 */
export function getGaugeByAddress(
  network: string,
  address: string
): GaugeInfo | undefined {
  const gauges = getGauges(network, false);
  return gauges.find((g) => g.address.toLowerCase() === address.toLowerCase());
}

/**
 * Get gauges by protocol
 */
export function getGaugesByProtocol(
  network: string,
  protocol: string
): GaugeInfo[] {
  const gauges = getGauges(network);
  return gauges.filter(
    (g) => g.protocol.toLowerCase() === protocol.toLowerCase()
  );
}

/**
 * Get gauges by type
 */
export function getGaugesByType(
  network: string,
  type: GaugeInfo['type']
): GaugeInfo[] {
  const gauges = getGauges(network);
  return gauges.filter((g) => g.type === type);
}

/**
 * Gauge Controller address
 */
export const GAUGE_CONTROLLER = '0x3669C421b77340B2979d1A00a792CC2ee0FcE737';

/**
 * veFXS boost parameters
 */
export const VEFXS_BOOST = {
  // Maximum boost multiplier (2.5x)
  maxBoost: 25000,
  // Minimum veFXS required for any boost
  minVeFxs: '1000000000000000000', // 1 veFXS
  // Decay period for veFXS (4 years in seconds)
  decayPeriod: 126144000,
};
