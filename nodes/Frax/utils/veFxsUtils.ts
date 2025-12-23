/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * veFXS (Vote-Escrowed FXS) Utility Functions
 *
 * veFXS is a time-locked voting token that provides:
 * - Governance voting power
 * - Protocol revenue share
 * - Boosted gauge rewards
 * - AMO profit distribution
 *
 * Lock mechanics:
 * - Minimum lock: 1 week
 * - Maximum lock: 4 years
 * - veFXS amount decreases linearly over time
 */

// Maximum lock duration in seconds (4 years)
export const MAX_LOCK_DURATION = 4 * 365 * 24 * 60 * 60;

// Minimum lock duration in seconds (1 week)
export const MIN_LOCK_DURATION = 7 * 24 * 60 * 60;

// Seconds per year (used for calculations)
export const SECONDS_PER_YEAR = 365 * 24 * 60 * 60;

/**
 * Calculate veFXS amount based on FXS locked and lock duration
 *
 * Formula: veFXS = FXS * (lockDuration / maxLockDuration)
 *
 * @param fxsAmount Amount of FXS to lock (in wei)
 * @param lockDurationSeconds Lock duration in seconds
 * @returns veFXS amount (in wei)
 */
export function calculateVeFxsAmount(
  fxsAmount: bigint,
  lockDurationSeconds: number
): bigint {
  if (lockDurationSeconds < MIN_LOCK_DURATION) {
    throw new Error(`Lock duration must be at least ${MIN_LOCK_DURATION / 86400} days`);
  }
  if (lockDurationSeconds > MAX_LOCK_DURATION) {
    throw new Error(`Lock duration cannot exceed ${MAX_LOCK_DURATION / SECONDS_PER_YEAR} years`);
  }

  // veFXS = FXS * (lockDuration / maxLockDuration)
  return (fxsAmount * BigInt(lockDurationSeconds)) / BigInt(MAX_LOCK_DURATION);
}

/**
 * Calculate remaining veFXS amount based on time until expiry
 *
 * @param originalVeFxs Original veFXS amount when locked
 * @param timeUntilExpiry Time until lock expires in seconds
 * @param originalLockDuration Original lock duration in seconds
 * @returns Current veFXS amount (in wei)
 */
export function calculateCurrentVeFxs(
  originalVeFxs: bigint,
  timeUntilExpiry: number,
  originalLockDuration: number
): bigint {
  if (timeUntilExpiry <= 0) {
    return BigInt(0);
  }
  return (originalVeFxs * BigInt(timeUntilExpiry)) / BigInt(originalLockDuration);
}

/**
 * Calculate FXS needed for a specific veFXS target
 *
 * @param targetVeFxs Desired veFXS amount (in wei)
 * @param lockDurationSeconds Lock duration in seconds
 * @returns FXS amount needed (in wei)
 */
export function calculateFxsNeeded(
  targetVeFxs: bigint,
  lockDurationSeconds: number
): bigint {
  if (lockDurationSeconds < MIN_LOCK_DURATION) {
    throw new Error(`Lock duration must be at least ${MIN_LOCK_DURATION / 86400} days`);
  }
  if (lockDurationSeconds > MAX_LOCK_DURATION) {
    lockDurationSeconds = MAX_LOCK_DURATION;
  }

  // FXS = veFXS * (maxLockDuration / lockDuration)
  return (targetVeFxs * BigInt(MAX_LOCK_DURATION)) / BigInt(lockDurationSeconds);
}

/**
 * Calculate lock expiry timestamp
 *
 * @param lockDurationSeconds Lock duration in seconds
 * @returns Lock expiry timestamp
 */
export function calculateLockExpiry(lockDurationSeconds: number): number {
  const now = Math.floor(Date.now() / 1000);
  return now + lockDurationSeconds;
}

/**
 * Calculate time until lock expires
 *
 * @param expiryTimestamp Lock expiry timestamp
 * @returns Time until expiry in seconds (0 if expired)
 */
export function getTimeUntilExpiry(expiryTimestamp: number): number {
  const now = Math.floor(Date.now() / 1000);
  const remaining = expiryTimestamp - now;
  return remaining > 0 ? remaining : 0;
}

/**
 * Check if lock has expired
 *
 * @param expiryTimestamp Lock expiry timestamp
 * @returns True if expired
 */
export function isLockExpired(expiryTimestamp: number): boolean {
  return getTimeUntilExpiry(expiryTimestamp) === 0;
}

/**
 * Calculate gauge boost multiplier based on veFXS balance
 *
 * Boost formula: 1 + (veFXS / totalVeFXS) * 1.5
 * Maximum boost: 2.5x
 *
 * @param userVeFxs User's veFXS balance
 * @param totalVeFxs Total veFXS supply
 * @param userLpBalance User's LP balance in gauge
 * @param totalLpSupply Total LP in gauge
 * @returns Boost multiplier (10000 = 1x, 25000 = 2.5x)
 */
export function calculateGaugeBoost(
  userVeFxs: bigint,
  totalVeFxs: bigint,
  userLpBalance: bigint,
  totalLpSupply: bigint
): number {
  if (totalVeFxs === BigInt(0) || totalLpSupply === BigInt(0)) {
    return 10000; // 1x base boost
  }

  // Calculate working balance
  const veFxsRatio = (userVeFxs * BigInt(10000)) / totalVeFxs;
  const lpRatio = (userLpBalance * BigInt(10000)) / totalLpSupply;

  // Boost = min(userLp, 0.4 * userLp + 0.6 * totalLp * (userVeFxs / totalVeFxs))
  const baseBalance = (userLpBalance * BigInt(4000)) / BigInt(10000);
  const boostedBalance = (totalLpSupply * BigInt(6000) * userVeFxs) / (BigInt(10000) * totalVeFxs);
  const workingBalance = baseBalance + boostedBalance;

  // Calculate boost multiplier
  if (workingBalance > userLpBalance) {
    return 25000; // Max 2.5x
  }

  const boost = (workingBalance * BigInt(10000)) / userLpBalance;
  return Math.min(Number(boost), 25000);
}

/**
 * Calculate voting power for governance
 *
 * @param veFxsBalance User's veFXS balance
 * @param totalVeFxs Total veFXS supply
 * @returns Voting power as percentage (10000 = 100%)
 */
export function calculateVotingPower(
  veFxsBalance: bigint,
  totalVeFxs: bigint
): number {
  if (totalVeFxs === BigInt(0)) {
    return 0;
  }
  return Number((veFxsBalance * BigInt(10000)) / totalVeFxs);
}

/**
 * Format veFXS decay schedule
 *
 * @param fxsAmount FXS amount locked
 * @param lockDurationSeconds Lock duration
 * @returns Array of { timestamp, veFxsAmount } for each month
 */
export function getDecaySchedule(
  fxsAmount: bigint,
  lockDurationSeconds: number
): Array<{ timestamp: number; veFxsAmount: string }> {
  const schedule: Array<{ timestamp: number; veFxsAmount: string }> = [];
  const initialVeFxs = calculateVeFxsAmount(fxsAmount, lockDurationSeconds);
  const now = Math.floor(Date.now() / 1000);
  const expiryTimestamp = now + lockDurationSeconds;
  const monthSeconds = 30 * 24 * 60 * 60;

  for (let t = now; t <= expiryTimestamp; t += monthSeconds) {
    const timeRemaining = expiryTimestamp - t;
    const currentVeFxs = (initialVeFxs * BigInt(timeRemaining)) / BigInt(lockDurationSeconds);
    schedule.push({
      timestamp: t,
      veFxsAmount: currentVeFxs.toString(),
    });
  }

  // Add final expiry point
  schedule.push({
    timestamp: expiryTimestamp,
    veFxsAmount: '0',
  });

  return schedule;
}

/**
 * Calculate optimal lock duration for target boost
 *
 * @param targetBoost Target boost multiplier (10000-25000)
 * @returns Recommended lock duration in seconds
 */
export function getOptimalLockDuration(targetBoost: number): number {
  if (targetBoost <= 10000) {
    return MIN_LOCK_DURATION;
  }
  if (targetBoost >= 25000) {
    return MAX_LOCK_DURATION;
  }

  // Linear interpolation between min and max
  const boostRange = 25000 - 10000;
  const durationRange = MAX_LOCK_DURATION - MIN_LOCK_DURATION;
  const boostProgress = (targetBoost - 10000) / boostRange;

  return Math.floor(MIN_LOCK_DURATION + durationRange * boostProgress);
}
