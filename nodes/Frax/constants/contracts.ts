/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Frax Finance Contract Addresses
 *
 * Complete registry of Frax contract addresses across all supported networks.
 * These addresses are used for interacting with the Frax ecosystem.
 */

export interface ContractAddresses {
  // Core Stablecoins
  frax: string;
  frxUsd: string;
  fpi: string;

  // Staking/Yield
  sFrax: string;
  sfrxUsd: string;
  frxEth: string;
  sfrxEth: string;

  // Governance
  fxs: string;
  veFxs: string;
  fpis: string;

  // Infrastructure
  fraxlendFactory: string;
  fraxswapFactory: string;
  fraxswapRouter: string;
  fraxFerry: string;
  gaugeController: string;

  // Frax Ether
  frxEthMinter: string;
  frxEthRedemptionQueue: string;

  // AMOs
  curveAmo: string;
  convexAmo: string;
  fraxlendAmo: string;

  // Oracles
  fraxOracle: string;
  fxsOracle: string;

  // Governance
  timelock: string;
  governor: string;
}

/**
 * Contract addresses by network
 * Note: Not all contracts are available on all networks
 */
export const CONTRACTS: Record<string, Partial<ContractAddresses>> = {
  ethereum: {
    // Core Stablecoins
    frax: '0x853d955aCEf822Db058eb8505911ED77F175b99e',
    frxUsd: '0xCAcd6fd266aF91b8AeD52aCCc382b4e165586E29',
    fpi: '0x5Ca135cB8527d76e932f34B5145575F9d8cbE08E',

    // Staking/Yield
    sFrax: '0xA663B02CF0a4b149d2aD41910CB81e23e1c41c32',
    sfrxUsd: '0xcf62F905562626CfcDD2261162a51fd02Fc9c5b6',
    frxEth: '0x5E8422345238F34275888049021821E8E08CAa1f',
    sfrxEth: '0xac3E018457B222d93114458476f3E3416Abbe38F',

    // Governance
    fxs: '0x3432B6A60D23Ca0dFCa7761B7ab56459D9C964D0',
    veFxs: '0xc8418aF6358FFddA74e09Ca9CC3Fe03Ca6aDC5b0',
    fpis: '0xc2544A32872A91F4A553b404C6950e89De901fdb',

    // Infrastructure
    fraxlendFactory: '0x5d6e79Bcf90140585CE88c7119b7E43CAaD67b22',
    fraxswapFactory: '0x43eC799eAdd63848443E2347C49f5f52e8Fe0F6f',
    fraxswapRouter: '0xC14d550632db8592D1243Edc8B95b0Ad06703867',
    fraxFerry: '0x5e1D94021484642863Ea8E7Cb4F0188e56B18FEE',
    gaugeController: '0x3669C421b77340B2979d1A00a792CC2ee0FcE737',

    // Frax Ether
    frxEthMinter: '0xbAFA44EFE7901E04E39Dad13167D089C559c1138',
    frxEthRedemptionQueue: '0x82bA8da44Cd5261762e629dd5c605b17715727d9',

    // AMOs
    curveAmo: '0x72170Cdc48C33a6AE6B3E83CD387ca3Fb9105f2C',
    convexAmo: '0x49ee75278820f409ecd67063D8D717B38d66354b',
    fraxlendAmo: '0xd8225B8F8208bDe37aa14C63E7f6a1be8b7C0eC3',

    // Oracles
    fraxOracle: '0x2FE7AE43591E534C256A1594D326e5779E302Ff4',
    fxsOracle: '0xF5DD2Fb8dF20cC3DE2C79fD55F0c5569C5E8BE39',

    // Governance
    timelock: '0x8412ebf45bAC1B340BbE8F318b928C466c4E39CA',
    governor: '0xd74034C6109A23B6c7657144cAcBbBB82BDCB00E',
  },

  fraxtal: {
    frax: '0xFc00000000000000000000000000000000000001',
    frxUsd: '0xFc00000000000000000000000000000000000002',
    frxEth: '0xFC00000000000000000000000000000000000005',
    sfrxEth: '0xFC00000000000000000000000000000000000006',
    fxs: '0xFc00000000000000000000000000000000000003',
    sFrax: '0xfc00000000000000000000000000000000000008',
    sfrxUsd: '0xfc00000000000000000000000000000000000009',
    fraxswapFactory: '0x43eC799eAdd63848443E2347C49f5f52e8Fe0F6f',
    fraxswapRouter: '0x39cd4db6460d8B5961F73E997E86DdbB7Ca4D5F6',
    fraxFerry: '0x5e1D94021484642863Ea8E7Cb4F0188e56B18FEE',
  },

  arbitrum: {
    frax: '0x17FC002b466eEc40DaE837Fc4bE5c67993ddBd6F',
    frxEth: '0x178412e79c25968a32e89b11f63B33F733770c2A',
    sfrxEth: '0x95aB45875cFFdba1E5f451B950bC2E42c0053f39',
    fxs: '0x9d2F299715D94d8A7E6F5eaa8E654E8c74a988A7',
    fraxswapFactory: '0x5Ca135cB8527d76e932f34B5145575F9d8cbE08E',
    fraxswapRouter: '0x16e71B13fE6079B4312063F7E81F76d165Ad32Ad',
    fraxFerry: '0x5e1D94021484642863Ea8E7Cb4F0188e56B18FEE',
  },

  optimism: {
    frax: '0x2E3D870790dC77A83DD1d18184Acc7439A53f475',
    frxEth: '0x6806411765Af15Bddd26f8f544A34cC40cb9838B',
    sfrxEth: '0x484c2D6e3cDd945a8B2DF735e079178C1036578c',
    fxs: '0x67CCEA5bb16181E7b4109c9c2143c24a1c2205Be',
    fraxswapFactory: '0xE30521fe7f3bEB6Ad556887b50739d6C7CA667E6',
    fraxswapRouter: '0xB9A55F455e46e8D717eEA5E47D2c449416A0437F',
    fraxFerry: '0x5e1D94021484642863Ea8E7Cb4F0188e56B18FEE',
  },

  polygon: {
    frax: '0x45c32fA6DF82ead1e2EF74d17b76547EDdFaFF89',
    fxs: '0x1a3acf6D19267E2d3e7f898f42803e90C9219062',
    fraxswapFactory: '0x54F454D747e037Da288dB568D4121117EAb34e79',
    fraxswapRouter: '0x8F76483523E95EB56746eED14d9C47c2d0C0d5c3',
    fraxFerry: '0x5e1D94021484642863Ea8E7Cb4F0188e56B18FEE',
  },

  base: {
    frax: '0x909DBd8f50BdBfFe5C0d651Bb0A2F86b927F3995',
    frxEth: '0x43edb88c4b80fDD2AdFF2412A7BebF9dF42cB40e',
    sfrxEth: '0x5C4989C34f9C41B0d9A6AAe3a38E3c3b3d7a9C21',
    fxs: '0xaDE57C90eD8EC73DB1c0D7F42F9E0CA1D75C9d3C',
  },

  bnb: {
    frax: '0x90C97F71E18723b0Cf0dfa30ee176Ab653E89F40',
    fxs: '0xe48A3d7d0Bc88d552f730B62c006bC925eadB9eE',
    fraxFerry: '0x5e1D94021484642863Ea8E7Cb4F0188e56B18FEE',
  },

  avalanche: {
    frax: '0xD24C2Ad096400B6FBcd2ad8B24E7acBc21A1da64',
    fxs: '0x214DB107654fF987AD859F34125307783fC8e387',
    fraxFerry: '0x5e1D94021484642863Ea8E7Cb4F0188e56B18FEE',
  },
};

/**
 * Get contract address for a specific network
 */
export function getContractAddress(
  network: string,
  contract: keyof ContractAddresses
): string | undefined {
  const networkContracts = CONTRACTS[network];
  if (!networkContracts) {
    throw new Error(`Unknown network: ${network}`);
  }
  return networkContracts[contract];
}

/**
 * Get all available contracts for a network
 */
export function getAvailableContracts(network: string): string[] {
  const networkContracts = CONTRACTS[network];
  if (!networkContracts) {
    throw new Error(`Unknown network: ${network}`);
  }
  return Object.keys(networkContracts).filter(
    (key) => networkContracts[key as keyof ContractAddresses] !== undefined
  );
}

/**
 * Check if a contract is available on a network
 */
export function isContractAvailable(
  network: string,
  contract: keyof ContractAddresses
): boolean {
  const networkContracts = CONTRACTS[network];
  if (!networkContracts) {
    return false;
  }
  return networkContracts[contract] !== undefined;
}

/**
 * Zero address constant
 */
export const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

/**
 * Max uint256 for unlimited approvals
 */
export const MAX_UINT256 = '0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';
