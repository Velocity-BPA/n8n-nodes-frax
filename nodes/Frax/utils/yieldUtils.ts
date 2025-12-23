/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Yield Calculation Utility Functions
 *
 * Helper functions for calculating yields across Frax products:
 * - sFRAX staking yield
 * - sfrxETH liquid staking yield
 * - Fraxlend lending/borrowing rates
 * - Gauge rewards
 * - veFXS boost calculations
 */

// Seconds in a year for APY calculations
export const SECONDS_PER_YEAR = 31536000;

// Precision for rate calculations
export const RATE_PRECISION = BigInt(1e18);

/**
 * Calculate APY from APR with compound frequency
 *
 * APY = (1 + APR/n)^n - 1
 *
 * @param apr Annual Percentage Rate (as decimal, e.g., 0.05 for 5%)
 * @param compoundingPeriods Number of compounding periods per year
 * @returns APY as decimal
 */
export function aprToApy(apr: number, compoundingPeriods: number = 365): number {
  return Math.pow(1 + apr / compoundingPeriods, compoundingPeriods) - 1;
}

/**
 * Calculate APR from APY
 *
 * APR = n * ((1 + APY)^(1/n) - 1)
 *
 * @param apy Annual Percentage Yield (as decimal)
 * @param compoundingPeriods Number of compounding periods per year
 * @returns APR as decimal
 */
export function apyToApr(apy: number, compoundingPeriods: number = 365): number {
  return compoundingPeriods * (Math.pow(1 + apy, 1 / compoundingPeriods) - 1);
}

/**
 * Calculate ERC-4626 vault APY based on exchange rate changes
 *
 * Used for sFRAX, sfrxETH, sfrxUSD vaults
 *
 * @param currentRate Current share to asset exchange rate
 * @param previousRate Previous exchange rate
 * @param timeDeltaSeconds Time between rate measurements
 * @returns APY as decimal
 */
export function calculateVaultApy(
  currentRate: bigint,
  previousRate: bigint,
  timeDeltaSeconds: number
): number {
  if (previousRate === BigInt(0) || timeDeltaSeconds === 0) {
    return 0;
  }

  // Calculate rate change
  const rateChange = Number(currentRate - previousRate) / Number(previousRate);

  // Annualize the rate
  const annualizedRate = (rateChange * SECONDS_PER_YEAR) / timeDeltaSeconds;

  // Convert to APY (compound continuously)
  return Math.exp(annualizedRate) - 1;
}

/**
 * Calculate projected yield for sFRAX staking
 *
 * @param stakedAmount Amount of FRAX staked
 * @param apy Current APY (as decimal)
 * @param durationDays Duration to project
 * @returns Projected yield in FRAX
 */
export function projectSfraxYield(
  stakedAmount: bigint,
  apy: number,
  durationDays: number
): bigint {
  const dailyRate = Math.pow(1 + apy, 1 / 365) - 1;
  const totalMultiplier = Math.pow(1 + dailyRate, durationDays);
  const yieldAmount = Number(stakedAmount) * (totalMultiplier - 1);
  return BigInt(Math.floor(yieldAmount));
}

/**
 * Calculate sfrxETH staking rewards
 *
 * sfrxETH earns from:
 * 1. Ethereum staking rewards
 * 2. MEV and tips
 * 3. Frax validator optimization
 *
 * @param frxEthStaked Amount of frxETH staked
 * @param exchangeRate Current sfrxETH/frxETH rate
 * @param baseStakingApy Base Ethereum staking APY
 * @param mevBoost Additional MEV boost (as decimal)
 * @returns Expected yield breakdown
 */
export function calculateSfrxEthYield(
  frxEthStaked: bigint,
  exchangeRate: bigint,
  baseStakingApy: number,
  mevBoost: number = 0.005
): {
  totalApy: number;
  stakingYield: bigint;
  mevYield: bigint;
  totalYieldPerYear: bigint;
} {
  const totalApy = baseStakingApy + mevBoost;
  const stakingYield = BigInt(Math.floor(Number(frxEthStaked) * baseStakingApy));
  const mevYield = BigInt(Math.floor(Number(frxEthStaked) * mevBoost));
  const totalYieldPerYear = stakingYield + mevYield;

  return {
    totalApy,
    stakingYield,
    mevYield,
    totalYieldPerYear,
  };
}

/**
 * Calculate gauge reward APY
 *
 * @param fxsRewardsPerSecond FXS rewards distributed per second
 * @param totalStaked Total LP tokens staked in gauge
 * @param fxsPrice Current FXS price in USD
 * @param lpTokenPrice LP token price in USD
 * @param boostMultiplier veFXS boost (10000 = 1x, 25000 = 2.5x)
 * @returns APY as decimal
 */
export function calculateGaugeApy(
  fxsRewardsPerSecond: bigint,
  totalStaked: bigint,
  fxsPrice: number,
  lpTokenPrice: number,
  boostMultiplier: number = 10000
): number {
  if (totalStaked === BigInt(0)) {
    return 0;
  }

  // Calculate annual FXS rewards value
  const annualFxsRewards = Number(fxsRewardsPerSecond) * SECONDS_PER_YEAR;
  const annualRewardsValue = annualFxsRewards * fxsPrice;

  // Calculate staked value
  const stakedValue = Number(totalStaked) * lpTokenPrice;

  // Base APY
  const baseApy = annualRewardsValue / stakedValue;

  // Apply boost
  return baseApy * (boostMultiplier / 10000);
}

/**
 * Calculate combined yield from multiple sources
 *
 * @param yields Array of { source, apy, weight } objects
 * @returns Combined weighted APY
 */
export function calculateCombinedYield(
  yields: Array<{ source: string; apy: number; weight: number }>
): {
  combinedApy: number;
  breakdown: Array<{ source: string; contribution: number }>;
} {
  const totalWeight = yields.reduce((sum, y) => sum + y.weight, 0);
  let combinedApy = 0;
  const breakdown: Array<{ source: string; contribution: number }> = [];

  for (const y of yields) {
    const normalizedWeight = y.weight / totalWeight;
    const contribution = y.apy * normalizedWeight;
    combinedApy += contribution;
    breakdown.push({ source: y.source, contribution });
  }

  return { combinedApy, breakdown };
}

/**
 * Calculate real yield (adjusted for inflation)
 *
 * @param nominalApy Nominal APY
 * @param inflationRate Annual inflation rate (for FPI calculations)
 * @returns Real yield
 */
export function calculateRealYield(nominalApy: number, inflationRate: number): number {
  return (1 + nominalApy) / (1 + inflationRate) - 1;
}

/**
 * Calculate yield on redeemed FRAX from sFRAX
 *
 * @param sFraxAmount Amount of sFRAX to redeem
 * @param exchangeRate Current sFRAX/FRAX exchange rate
 * @param originalRate Exchange rate when deposited
 * @returns Yield earned
 */
export function calculateRedemptionYield(
  sFraxAmount: bigint,
  exchangeRate: bigint,
  originalRate: bigint
): {
  fraxReceived: bigint;
  yieldEarned: bigint;
  percentageGain: number;
} {
  // FRAX received = sFRAX * exchangeRate / 1e18
  const fraxReceived = (sFraxAmount * exchangeRate) / RATE_PRECISION;
  const originalFrax = (sFraxAmount * originalRate) / RATE_PRECISION;
  const yieldEarned = fraxReceived - originalFrax;
  const percentageGain = Number(yieldEarned * BigInt(10000) / originalFrax) / 100;

  return {
    fraxReceived,
    yieldEarned,
    percentageGain,
  };
}

/**
 * Estimate future exchange rate based on current APY
 *
 * @param currentRate Current exchange rate
 * @param apy Current APY
 * @param daysInFuture Days to project
 * @returns Estimated future rate
 */
export function estimateFutureRate(
  currentRate: bigint,
  apy: number,
  daysInFuture: number
): bigint {
  const dailyMultiplier = Math.pow(1 + apy, 1 / 365);
  const futureMultiplier = Math.pow(dailyMultiplier, daysInFuture);
  return BigInt(Math.floor(Number(currentRate) * futureMultiplier));
}

/**
 * Calculate break-even time for yield to cover gas costs
 *
 * @param principal Amount invested
 * @param apy Current APY
 * @param gasCostUsd Gas cost in USD
 * @param tokenPriceUsd Token price in USD
 * @returns Days until break-even
 */
export function calculateBreakEvenDays(
  principal: bigint,
  apy: number,
  gasCostUsd: number,
  tokenPriceUsd: number
): number {
  const principalUsd = Number(principal) * tokenPriceUsd / 1e18;
  const dailyYieldUsd = principalUsd * (Math.pow(1 + apy, 1 / 365) - 1);

  if (dailyYieldUsd <= 0) {
    return Infinity;
  }

  return Math.ceil(gasCostUsd / dailyYieldUsd);
}

/**
 * Format APY for display
 *
 * @param apy APY as decimal
 * @param decimals Number of decimal places
 * @returns Formatted APY string
 */
export function formatApy(apy: number, decimals: number = 2): string {
  return `${(apy * 100).toFixed(decimals)}%`;
}

/**
 * Compare yields across different strategies
 *
 * @param strategies Array of strategy objects
 * @returns Sorted strategies by effective APY
 */
export function compareStrategies(
  strategies: Array<{
    name: string;
    apy: number;
    risk: 'low' | 'medium' | 'high';
    lockPeriod: number;
    minDeposit: bigint;
  }>
): Array<{
  name: string;
  apy: number;
  risk: string;
  lockPeriod: number;
  riskAdjustedApy: number;
}> {
  const riskMultipliers = { low: 1, medium: 0.8, high: 0.6 };

  return strategies
    .map((s) => ({
      name: s.name,
      apy: s.apy,
      risk: s.risk,
      lockPeriod: s.lockPeriod,
      riskAdjustedApy: s.apy * riskMultipliers[s.risk],
    }))
    .sort((a, b) => b.riskAdjustedApy - a.riskAdjustedApy);
}
