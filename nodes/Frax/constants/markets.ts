/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Fraxlend Market Configuration
 *
 * Registry of Fraxlend lending markets and their configurations.
 * Each market is an isolated lending pair with specific collateral.
 */

export interface FraxlendMarket {
  name: string;
  address: string;
  collateral: string;
  collateralAddress: string;
  collateralDecimals: number;
  borrowAsset: string;
  borrowAssetAddress: string;
  borrowDecimals: number;
  maxLTV: number; // Maximum Loan-to-Value ratio (in basis points)
  liquidationFee: number; // Liquidation fee (in basis points)
  oracleAddress: string;
}

/**
 * Fraxlend markets on Ethereum mainnet
 */
export const FRAXLEND_MARKETS_ETHEREUM: FraxlendMarket[] = [
  {
    name: 'FRAX/FXS',
    address: '0xDbe88DBAc39263c47629ebbA02b3eF4cf0752A72',
    collateral: 'FXS',
    collateralAddress: '0x3432B6A60D23Ca0dFCa7761B7ab56459D9C964D0',
    collateralDecimals: 18,
    borrowAsset: 'FRAX',
    borrowAssetAddress: '0x853d955aCEf822Db058eb8505911ED77F175b99e',
    borrowDecimals: 18,
    maxLTV: 7500, // 75%
    liquidationFee: 1000, // 10%
    oracleAddress: '0xF5DD2Fb8dF20cC3DE2C79fD55F0c5569C5E8BE39',
  },
  {
    name: 'FRAX/sfrxETH',
    address: '0x78bB3aEC3d855431bd9289fD98dA13F9ebB7ef15',
    collateral: 'sfrxETH',
    collateralAddress: '0xac3E018457B222d93114458476f3E3416Abbe38F',
    collateralDecimals: 18,
    borrowAsset: 'FRAX',
    borrowAssetAddress: '0x853d955aCEf822Db058eb8505911ED77F175b99e',
    borrowDecimals: 18,
    maxLTV: 8500, // 85%
    liquidationFee: 500, // 5%
    oracleAddress: '0x2FE7AE43591E534C256A1594D326e5779E302Ff4',
  },
  {
    name: 'FRAX/CRV',
    address: '0x3835a58CA93Cdb5f912519ad366826aC9a752510',
    collateral: 'CRV',
    collateralAddress: '0xD533a949740bb3306d119CC777fa900bA034cd52',
    collateralDecimals: 18,
    borrowAsset: 'FRAX',
    borrowAssetAddress: '0x853d955aCEf822Db058eb8505911ED77F175b99e',
    borrowDecimals: 18,
    maxLTV: 7000, // 70%
    liquidationFee: 1000, // 10%
    oracleAddress: '0xCd627aA160A6fA45Eb793D19286F5c8f9cC6bbc6',
  },
  {
    name: 'FRAX/CVX',
    address: '0xa1D100a5bf6BFd2736837c97248853D989a9ED84',
    collateral: 'CVX',
    collateralAddress: '0x4e3FBD56CD56c3e72c1403e103b45Db9da5B9D2B',
    collateralDecimals: 18,
    borrowAsset: 'FRAX',
    borrowAssetAddress: '0x853d955aCEf822Db058eb8505911ED77F175b99e',
    borrowDecimals: 18,
    maxLTV: 7500, // 75%
    liquidationFee: 1000, // 10%
    oracleAddress: '0xd962fC30A72A84cE50161031391756Bf2876Af5D',
  },
  {
    name: 'FRAX/WETH',
    address: '0x794F6B13FBd7EB7ef10d1ED4c0dBa786A7e32E3b',
    collateral: 'WETH',
    collateralAddress: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
    collateralDecimals: 18,
    borrowAsset: 'FRAX',
    borrowAssetAddress: '0x853d955aCEf822Db058eb8505911ED77F175b99e',
    borrowDecimals: 18,
    maxLTV: 8500, // 85%
    liquidationFee: 500, // 5%
    oracleAddress: '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419',
  },
  {
    name: 'FRAX/APE',
    address: '0x3a25B9aB8c07FfEFEe614531C75905E810d8A239',
    collateral: 'APE',
    collateralAddress: '0x4d224452801ACEd8B2F0aebE155379bb5D594381',
    collateralDecimals: 18,
    borrowAsset: 'FRAX',
    borrowAssetAddress: '0x853d955aCEf822Db058eb8505911ED77F175b99e',
    borrowDecimals: 18,
    maxLTV: 6500, // 65%
    liquidationFee: 1000, // 10%
    oracleAddress: '0xD10aBbC76679a20055E167BB80A24ac851b37056',
  },
];

/**
 * Get all Fraxlend markets for a network
 */
export function getFraxlendMarkets(network: string): FraxlendMarket[] {
  switch (network) {
    case 'ethereum':
      return FRAXLEND_MARKETS_ETHEREUM;
    default:
      return [];
  }
}

/**
 * Get a specific Fraxlend market by address
 */
export function getFraxlendMarketByAddress(
  network: string,
  address: string
): FraxlendMarket | undefined {
  const markets = getFraxlendMarkets(network);
  return markets.find((m) => m.address.toLowerCase() === address.toLowerCase());
}

/**
 * Get Fraxlend market by collateral type
 */
export function getFraxlendMarketByCollateral(
  network: string,
  collateral: string
): FraxlendMarket | undefined {
  const markets = getFraxlendMarkets(network);
  return markets.find(
    (m) => m.collateral.toLowerCase() === collateral.toLowerCase()
  );
}

/**
 * Interest rate model parameters
 */
export const INTEREST_RATE_MODEL = {
  // Base rate per second (annualized ~0.5%)
  baseRatePerSecond: '158548959',
  // Multiplier per second at utilization = 0 (annualized ~4%)
  multiplierPerSecond: '1268391679',
  // Jump multiplier per second (annualized ~75%)
  jumpMultiplierPerSecond: '23782343987',
  // Kink utilization (80%)
  kink: '800000000000000000',
};

/**
 * Calculate interest rate based on utilization
 * @param utilization Utilization rate (0-1e18)
 * @returns Annual interest rate in basis points
 */
export function calculateInterestRate(utilization: bigint): number {
  const kink = BigInt(INTEREST_RATE_MODEL.kink);
  const baseRate = BigInt(INTEREST_RATE_MODEL.baseRatePerSecond);
  const multiplier = BigInt(INTEREST_RATE_MODEL.multiplierPerSecond);
  const jumpMultiplier = BigInt(INTEREST_RATE_MODEL.jumpMultiplierPerSecond);
  const secondsPerYear = BigInt(31536000);

  let ratePerSecond: bigint;

  if (utilization <= kink) {
    ratePerSecond = baseRate + (utilization * multiplier) / BigInt(1e18);
  } else {
    const normalRate = baseRate + (kink * multiplier) / BigInt(1e18);
    const excessUtil = utilization - kink;
    ratePerSecond = normalRate + (excessUtil * jumpMultiplier) / BigInt(1e18);
  }

  // Convert to annual rate in basis points
  const annualRate = (ratePerSecond * secondsPerYear * BigInt(10000)) / BigInt(1e18);
  return Number(annualRate);
}
