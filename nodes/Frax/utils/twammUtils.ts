/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * TWAMM (Time-Weighted Average Market Maker) Utility Functions
 *
 * TWAMM allows users to split large orders into smaller pieces
 * executed over time, reducing price impact and MEV exposure.
 *
 * Fraxswap's TWAMM features:
 * - Long-term orders split across multiple blocks
 * - Reduced slippage for large trades
 * - MEV protection
 * - Continuous execution
 */

// Minimum order duration (1 hour in seconds)
export const MIN_ORDER_DURATION = 3600;

// Maximum order duration (7 days in seconds)
export const MAX_ORDER_DURATION = 7 * 24 * 60 * 60;

// Order interval (execution happens every hour)
export const ORDER_INTERVAL = 3600;

/**
 * Calculate TWAMM order parameters
 *
 * @param totalAmount Total amount to sell
 * @param durationSeconds Order duration in seconds
 * @returns Order parameters
 */
export function calculateTwammOrderParams(
  totalAmount: bigint,
  durationSeconds: number
): {
  amountPerInterval: bigint;
  intervals: number;
  totalDuration: number;
  expiryTimestamp: number;
} {
  if (durationSeconds < MIN_ORDER_DURATION) {
    throw new Error(`Order duration must be at least ${MIN_ORDER_DURATION / 3600} hour(s)`);
  }
  if (durationSeconds > MAX_ORDER_DURATION) {
    throw new Error(`Order duration cannot exceed ${MAX_ORDER_DURATION / 86400} days`);
  }

  // Round up to nearest interval
  const intervals = Math.ceil(durationSeconds / ORDER_INTERVAL);
  const totalDuration = intervals * ORDER_INTERVAL;
  const amountPerInterval = totalAmount / BigInt(intervals);
  const now = Math.floor(Date.now() / 1000);
  const expiryTimestamp = now + totalDuration;

  return {
    amountPerInterval,
    intervals,
    totalDuration,
    expiryTimestamp,
  };
}

/**
 * Calculate expected output from TWAMM order
 *
 * @param inputAmount Total input amount
 * @param currentPrice Current spot price
 * @param expectedPriceImpact Expected price impact as decimal (e.g., 0.01 = 1%)
 * @returns Expected output amount
 */
export function calculateExpectedOutput(
  inputAmount: bigint,
  currentPrice: bigint,
  expectedPriceImpact: number = 0.005
): bigint {
  // Output = Input * Price * (1 - slippage)
  const slippageMultiplier = BigInt(Math.floor((1 - expectedPriceImpact) * 10000));
  return (inputAmount * currentPrice * slippageMultiplier) / (BigInt(1e18) * BigInt(10000));
}

/**
 * Calculate price impact reduction from using TWAMM vs instant swap
 *
 * @param orderSize Size of order
 * @param poolLiquidity Pool liquidity
 * @param durationSeconds Order duration
 * @returns Price impact reduction percentage
 */
export function calculatePriceImpactReduction(
  orderSize: bigint,
  poolLiquidity: bigint,
  durationSeconds: number
): number {
  // Instant swap impact: orderSize / poolLiquidity
  const instantImpact = Number((orderSize * BigInt(10000)) / poolLiquidity) / 100;

  // TWAMM impact is reduced by spreading across intervals
  const intervals = Math.ceil(durationSeconds / ORDER_INTERVAL);
  const twammImpact = instantImpact / Math.sqrt(intervals);

  // Reduction percentage
  return ((instantImpact - twammImpact) / instantImpact) * 100;
}

/**
 * Get optimal order duration based on order size and pool liquidity
 *
 * @param orderSize Size of order
 * @param poolLiquidity Pool liquidity
 * @param targetImpact Target price impact percentage (default 0.5%)
 * @returns Recommended duration in seconds
 */
export function getOptimalOrderDuration(
  orderSize: bigint,
  poolLiquidity: bigint,
  targetImpact: number = 0.5
): number {
  // Calculate instant impact
  const instantImpact = Number((orderSize * BigInt(10000)) / poolLiquidity) / 100;

  if (instantImpact <= targetImpact) {
    return MIN_ORDER_DURATION;
  }

  // Calculate intervals needed to achieve target impact
  // twammImpact = instantImpact / sqrt(intervals)
  // intervals = (instantImpact / targetImpact)^2
  const intervalsNeeded = Math.pow(instantImpact / targetImpact, 2);
  const durationNeeded = Math.ceil(intervalsNeeded) * ORDER_INTERVAL;

  return Math.min(Math.max(durationNeeded, MIN_ORDER_DURATION), MAX_ORDER_DURATION);
}

/**
 * Calculate executed and remaining amounts for active TWAMM order
 *
 * @param totalAmount Total order amount
 * @param startTimestamp Order start timestamp
 * @param expiryTimestamp Order expiry timestamp
 * @returns Executed and remaining amounts
 */
export function calculateOrderProgress(
  totalAmount: bigint,
  startTimestamp: number,
  expiryTimestamp: number
): {
  executedAmount: bigint;
  remainingAmount: bigint;
  progressPercent: number;
  intervalsCompleted: number;
  intervalsRemaining: number;
} {
  const now = Math.floor(Date.now() / 1000);
  const totalDuration = expiryTimestamp - startTimestamp;
  const elapsed = Math.max(0, now - startTimestamp);

  if (elapsed >= totalDuration || now >= expiryTimestamp) {
    return {
      executedAmount: totalAmount,
      remainingAmount: BigInt(0),
      progressPercent: 100,
      intervalsCompleted: Math.ceil(totalDuration / ORDER_INTERVAL),
      intervalsRemaining: 0,
    };
  }

  const totalIntervals = Math.ceil(totalDuration / ORDER_INTERVAL);
  const intervalsCompleted = Math.floor(elapsed / ORDER_INTERVAL);
  const intervalsRemaining = totalIntervals - intervalsCompleted;
  const progressPercent = (elapsed / totalDuration) * 100;

  const amountPerInterval = totalAmount / BigInt(totalIntervals);
  const executedAmount = amountPerInterval * BigInt(intervalsCompleted);
  const remainingAmount = totalAmount - executedAmount;

  return {
    executedAmount,
    remainingAmount,
    progressPercent,
    intervalsCompleted,
    intervalsRemaining,
  };
}

/**
 * Check if TWAMM order can be cancelled
 *
 * @param startTimestamp Order start timestamp
 * @param expiryTimestamp Order expiry timestamp
 * @returns Whether order can be cancelled
 */
export function canCancelOrder(
  startTimestamp: number,
  expiryTimestamp: number
): boolean {
  const now = Math.floor(Date.now() / 1000);
  return now < expiryTimestamp && now > startTimestamp;
}

/**
 * Calculate refund amount if order is cancelled
 *
 * @param totalAmount Total order amount
 * @param startTimestamp Order start timestamp
 * @param expiryTimestamp Order expiry timestamp
 * @returns Refund amount (unexecuted portion)
 */
export function calculateCancelRefund(
  totalAmount: bigint,
  startTimestamp: number,
  expiryTimestamp: number
): bigint {
  const progress = calculateOrderProgress(totalAmount, startTimestamp, expiryTimestamp);
  return progress.remainingAmount;
}

/**
 * Format TWAMM order for display
 *
 * @param order Order details
 * @returns Formatted order info
 */
export function formatTwammOrder(order: {
  orderId: string;
  tokenIn: string;
  tokenOut: string;
  amountIn: bigint;
  startTimestamp: number;
  expiryTimestamp: number;
}): {
  orderId: string;
  pair: string;
  totalAmount: string;
  duration: string;
  status: string;
  progress: string;
} {
  const progress = calculateOrderProgress(
    order.amountIn,
    order.startTimestamp,
    order.expiryTimestamp
  );

  const now = Math.floor(Date.now() / 1000);
  let status: string;
  if (now < order.startTimestamp) {
    status = 'Pending';
  } else if (now >= order.expiryTimestamp) {
    status = 'Completed';
  } else {
    status = 'Active';
  }

  const durationHours = (order.expiryTimestamp - order.startTimestamp) / 3600;
  const durationStr =
    durationHours >= 24
      ? `${(durationHours / 24).toFixed(1)} days`
      : `${durationHours.toFixed(1)} hours`;

  return {
    orderId: order.orderId,
    pair: `${order.tokenIn}/${order.tokenOut}`,
    totalAmount: order.amountIn.toString(),
    duration: durationStr,
    status,
    progress: `${progress.progressPercent.toFixed(1)}%`,
  };
}

/**
 * Estimate gas savings from using TWAMM vs multiple swaps
 *
 * @param intervals Number of intervals
 * @param singleSwapGas Gas for single swap
 * @param twammOrderGas Gas for creating TWAMM order
 * @returns Estimated gas savings
 */
export function estimateGasSavings(
  intervals: number,
  singleSwapGas: number = 150000,
  twammOrderGas: number = 200000
): {
  multipleSwapsGas: number;
  twammGas: number;
  savings: number;
  savingsPercent: number;
} {
  const multipleSwapsGas = singleSwapGas * intervals;
  const twammGas = twammOrderGas;

  return {
    multipleSwapsGas,
    twammGas,
    savings: multipleSwapsGas - twammGas,
    savingsPercent: ((multipleSwapsGas - twammGas) / multipleSwapsGas) * 100,
  };
}
