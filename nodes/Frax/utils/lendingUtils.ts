/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Fraxlend Utility Functions
 *
 * Helper functions for Fraxlend lending operations including:
 * - Health factor calculations
 * - Liquidation price calculations
 * - Interest rate calculations
 * - Collateral ratio management
 */

// Precision constants
export const PRECISION = BigInt(1e18);
export const BPS_PRECISION = BigInt(10000);

/**
 * Calculate health factor for a lending position
 *
 * Health Factor = (Collateral Value * LTV) / Debt Value
 * Health Factor < 1.0 means position is liquidatable
 *
 * @param collateralValue Value of collateral in USD (scaled by 1e18)
 * @param debtValue Value of debt in USD (scaled by 1e18)
 * @param maxLTV Maximum LTV ratio in basis points (e.g., 7500 = 75%)
 * @returns Health factor scaled by 1e18 (1e18 = 1.0)
 */
export function calculateHealthFactor(
  collateralValue: bigint,
  debtValue: bigint,
  maxLTV: number
): bigint {
  if (debtValue === BigInt(0)) {
    return BigInt('115792089237316195423570985008687907853269984665640564039457584007913129639935'); // Max uint256
  }

  const maxBorrow = (collateralValue * BigInt(maxLTV)) / BPS_PRECISION;
  return (maxBorrow * PRECISION) / debtValue;
}

/**
 * Calculate liquidation price for a position
 *
 * @param collateralAmount Amount of collateral
 * @param debtAmount Amount of debt (FRAX)
 * @param maxLTV Maximum LTV in basis points
 * @param liquidationThreshold Liquidation threshold in basis points (usually maxLTV)
 * @returns Liquidation price (when collateral price drops to this, position is liquidatable)
 */
export function calculateLiquidationPrice(
  collateralAmount: bigint,
  debtAmount: bigint,
  maxLTV: number,
  liquidationThreshold: number = maxLTV
): bigint {
  if (collateralAmount === BigInt(0)) {
    return BigInt(0);
  }

  // Liquidation Price = (Debt * 10000) / (Collateral * LiquidationThreshold)
  return (debtAmount * BPS_PRECISION * PRECISION) / (collateralAmount * BigInt(liquidationThreshold));
}

/**
 * Calculate maximum borrowable amount
 *
 * @param collateralValue Value of collateral in USD
 * @param currentDebt Current debt amount
 * @param maxLTV Maximum LTV in basis points
 * @returns Maximum additional amount that can be borrowed
 */
export function calculateMaxBorrow(
  collateralValue: bigint,
  currentDebt: bigint,
  maxLTV: number
): bigint {
  const maxDebt = (collateralValue * BigInt(maxLTV)) / BPS_PRECISION;
  if (maxDebt <= currentDebt) {
    return BigInt(0);
  }
  return maxDebt - currentDebt;
}

/**
 * Calculate current LTV ratio
 *
 * @param collateralValue Value of collateral
 * @param debtValue Value of debt
 * @returns LTV ratio in basis points (7500 = 75%)
 */
export function calculateCurrentLTV(
  collateralValue: bigint,
  debtValue: bigint
): number {
  if (collateralValue === BigInt(0)) {
    return 0;
  }
  return Number((debtValue * BPS_PRECISION) / collateralValue);
}

/**
 * Calculate interest accrued on debt
 *
 * @param principal Principal amount
 * @param ratePerSecond Interest rate per second (scaled by 1e18)
 * @param timeElapsed Time elapsed in seconds
 * @returns Interest amount accrued
 */
export function calculateInterestAccrued(
  principal: bigint,
  ratePerSecond: bigint,
  timeElapsed: number
): bigint {
  // Compound interest: P * (1 + r)^t - P
  // Simplified as: P * r * t (for small rates)
  return (principal * ratePerSecond * BigInt(timeElapsed)) / PRECISION;
}

/**
 * Calculate APR from rate per second
 *
 * @param ratePerSecond Interest rate per second (scaled by 1e18)
 * @returns APR in basis points (1000 = 10%)
 */
export function calculateAPRFromRatePerSecond(ratePerSecond: bigint): number {
  const secondsPerYear = BigInt(31536000);
  const apr = (ratePerSecond * secondsPerYear * BPS_PRECISION) / PRECISION;
  return Number(apr);
}

/**
 * Calculate utilization rate
 *
 * @param totalBorrowed Total amount borrowed
 * @param totalSupply Total supply available
 * @returns Utilization rate in basis points (8000 = 80%)
 */
export function calculateUtilization(
  totalBorrowed: bigint,
  totalSupply: bigint
): number {
  if (totalSupply === BigInt(0)) {
    return 0;
  }
  return Number((totalBorrowed * BPS_PRECISION) / totalSupply);
}

/**
 * Calculate borrow interest rate based on utilization
 *
 * Uses a kinked rate model:
 * - Below kink: linear increase
 * - Above kink: steeper increase
 *
 * @param utilization Current utilization in basis points
 * @param baseRate Base rate in basis points
 * @param slope1 Slope below kink in basis points
 * @param slope2 Slope above kink in basis points
 * @param kink Kink utilization in basis points
 * @returns Borrow APR in basis points
 */
export function calculateBorrowRate(
  utilization: number,
  baseRate: number = 0,
  slope1: number = 400, // 4% at kink
  slope2: number = 7500, // 75% slope above kink
  kink: number = 8000 // 80% utilization
): number {
  if (utilization <= kink) {
    return baseRate + (slope1 * utilization) / kink;
  }

  const baseAtKink = baseRate + slope1;
  const excessUtilization = utilization - kink;
  const excessRate = (slope2 * excessUtilization) / (10000 - kink);

  return baseAtKink + excessRate;
}

/**
 * Calculate supply interest rate
 *
 * Supply Rate = Borrow Rate * Utilization * (1 - Reserve Factor)
 *
 * @param borrowRate Borrow APR in basis points
 * @param utilization Utilization in basis points
 * @param reserveFactor Reserve factor in basis points (e.g., 1000 = 10%)
 * @returns Supply APR in basis points
 */
export function calculateSupplyRate(
  borrowRate: number,
  utilization: number,
  reserveFactor: number = 1000
): number {
  const effectiveUtilization = utilization / 10000;
  const reserveMultiplier = (10000 - reserveFactor) / 10000;
  return Math.floor(borrowRate * effectiveUtilization * reserveMultiplier);
}

/**
 * Check if position is at risk of liquidation
 *
 * @param healthFactor Current health factor
 * @param warningThreshold Warning threshold (default 1.5)
 * @returns Risk level: 'safe', 'warning', 'danger', 'liquidatable'
 */
export function getPositionRiskLevel(
  healthFactor: bigint,
  warningThreshold: number = 1.5
): 'safe' | 'warning' | 'danger' | 'liquidatable' {
  const hf = Number(healthFactor) / 1e18;

  if (hf < 1.0) {
    return 'liquidatable';
  }
  if (hf < 1.1) {
    return 'danger';
  }
  if (hf < warningThreshold) {
    return 'warning';
  }
  return 'safe';
}

/**
 * Calculate collateral needed to achieve target health factor
 *
 * @param currentDebt Current debt amount
 * @param targetHealthFactor Target health factor (e.g., 2.0)
 * @param collateralPrice Price of collateral
 * @param maxLTV Maximum LTV in basis points
 * @returns Collateral amount needed
 */
export function calculateCollateralNeeded(
  currentDebt: bigint,
  targetHealthFactor: number,
  collateralPrice: bigint,
  maxLTV: number
): bigint {
  // Required Collateral Value = (Debt * Target HF * 10000) / maxLTV
  const requiredCollateralValue =
    (currentDebt * BigInt(Math.floor(targetHealthFactor * 1e18)) * BPS_PRECISION) /
    (BigInt(maxLTV) * PRECISION);

  // Convert to collateral amount
  return (requiredCollateralValue * PRECISION) / collateralPrice;
}

/**
 * Calculate debt that must be repaid to achieve target health factor
 *
 * @param currentDebt Current debt amount
 * @param collateralValue Current collateral value
 * @param targetHealthFactor Target health factor
 * @param maxLTV Maximum LTV in basis points
 * @returns Debt amount to repay
 */
export function calculateDebtToRepay(
  currentDebt: bigint,
  collateralValue: bigint,
  targetHealthFactor: number,
  maxLTV: number
): bigint {
  // Max Debt at Target HF = (Collateral Value * maxLTV) / (Target HF * 10000)
  const maxDebtAtTarget =
    (collateralValue * BigInt(maxLTV) * PRECISION) /
    (BigInt(Math.floor(targetHealthFactor * 1e18)) * BPS_PRECISION);

  if (maxDebtAtTarget >= currentDebt) {
    return BigInt(0);
  }

  return currentDebt - maxDebtAtTarget;
}

/**
 * Calculate liquidation bonus/penalty
 *
 * @param liquidationFee Liquidation fee in basis points
 * @param debtToLiquidate Amount of debt being liquidated
 * @returns Bonus collateral that liquidator receives
 */
export function calculateLiquidationBonus(
  liquidationFee: number,
  debtToLiquidate: bigint
): bigint {
  return (debtToLiquidate * BigInt(liquidationFee)) / BPS_PRECISION;
}
