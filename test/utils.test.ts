/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Tests for Frax utility functions
 */

import {
  calculateVeFxsAmount,
  calculateCurrentVeFxs,
  calculateFxsNeeded,
  calculateGaugeBoost,
  MAX_LOCK_DURATION,
  MIN_LOCK_DURATION,
} from '../nodes/Frax/utils/veFxsUtils';

import {
  calculateHealthFactor,
  calculateLiquidationPrice,
  calculateMaxBorrow,
  calculateCurrentLTV,
  getPositionRiskLevel,
} from '../nodes/Frax/utils/lendingUtils';

import {
  calculateTwammOrderParams,
  calculateOrderProgress,
  getOptimalOrderDuration,
  MIN_ORDER_DURATION,
  MAX_ORDER_DURATION,
} from '../nodes/Frax/utils/twammUtils';

import {
  aprToApy,
  apyToApr,
  calculateVaultApy,
  formatApy,
} from '../nodes/Frax/utils/yieldUtils';

describe('veFXS Utils', () => {
  describe('calculateVeFxsAmount', () => {
    it('should calculate veFXS for max lock duration', () => {
      const fxsAmount = BigInt('1000000000000000000'); // 1 FXS
      const veFxs = calculateVeFxsAmount(fxsAmount, MAX_LOCK_DURATION);
      expect(veFxs).toBe(fxsAmount);
    });

    it('should calculate veFXS for half lock duration', () => {
      const fxsAmount = BigInt('1000000000000000000'); // 1 FXS
      const halfDuration = MAX_LOCK_DURATION / 2;
      const veFxs = calculateVeFxsAmount(fxsAmount, halfDuration);
      expect(veFxs).toBe(fxsAmount / BigInt(2));
    });

    it('should throw for duration below minimum', () => {
      const fxsAmount = BigInt('1000000000000000000');
      expect(() => calculateVeFxsAmount(fxsAmount, MIN_LOCK_DURATION - 1)).toThrow();
    });
  });

  describe('calculateCurrentVeFxs', () => {
    it('should return 0 when expired', () => {
      const originalVeFxs = BigInt('1000000000000000000');
      const result = calculateCurrentVeFxs(originalVeFxs, 0, MAX_LOCK_DURATION);
      expect(result).toBe(BigInt(0));
    });

    it('should return full amount at start', () => {
      const originalVeFxs = BigInt('1000000000000000000');
      const result = calculateCurrentVeFxs(originalVeFxs, MAX_LOCK_DURATION, MAX_LOCK_DURATION);
      expect(result).toBe(originalVeFxs);
    });
  });

  describe('calculateGaugeBoost', () => {
    it('should return base boost with no veFXS', () => {
      const boost = calculateGaugeBoost(
        BigInt(0),
        BigInt('1000000000000000000000'),
        BigInt('100000000000000000000'),
        BigInt('1000000000000000000000')
      );
      expect(boost).toBe(10000);
    });
  });
});

describe('Lending Utils', () => {
  describe('calculateHealthFactor', () => {
    it('should return max uint256 for zero debt', () => {
      const hf = calculateHealthFactor(BigInt('1000000000000000000'), BigInt(0), 7500);
      expect(hf > BigInt('1000000000000000000000')).toBe(true);
    });

    it('should calculate correct health factor', () => {
      const collateralValue = BigInt('1000000000000000000'); // 1 USD
      const debtValue = BigInt('500000000000000000'); // 0.5 USD
      const maxLTV = 7500; // 75%
      const hf = calculateHealthFactor(collateralValue, debtValue, maxLTV);
      // HF = (1 * 0.75) / 0.5 = 1.5
      expect(Number(hf) / 1e18).toBeCloseTo(1.5, 1);
    });
  });

  describe('calculateCurrentLTV', () => {
    it('should return 0 for zero collateral', () => {
      const ltv = calculateCurrentLTV(BigInt(0), BigInt('1000000000000000000'));
      expect(ltv).toBe(0);
    });

    it('should calculate correct LTV', () => {
      const collateralValue = BigInt('1000000000000000000'); // 1 USD
      const debtValue = BigInt('500000000000000000'); // 0.5 USD
      const ltv = calculateCurrentLTV(collateralValue, debtValue);
      expect(ltv).toBe(5000); // 50%
    });
  });

  describe('getPositionRiskLevel', () => {
    it('should return liquidatable for HF < 1', () => {
      const risk = getPositionRiskLevel(BigInt('900000000000000000'));
      expect(risk).toBe('liquidatable');
    });

    it('should return safe for HF > 1.5', () => {
      const risk = getPositionRiskLevel(BigInt('2000000000000000000'));
      expect(risk).toBe('safe');
    });
  });
});

describe('TWAMM Utils', () => {
  describe('calculateTwammOrderParams', () => {
    it('should calculate correct intervals', () => {
      const totalAmount = BigInt('1000000000000000000000'); // 1000 tokens
      const duration = 24 * 60 * 60; // 24 hours
      const params = calculateTwammOrderParams(totalAmount, duration);
      expect(params.intervals).toBe(24);
    });

    it('should throw for duration below minimum', () => {
      expect(() => calculateTwammOrderParams(BigInt('1000'), 100)).toThrow();
    });
  });

  describe('calculateOrderProgress', () => {
    it('should return 100% for completed orders', () => {
      const now = Math.floor(Date.now() / 1000);
      const progress = calculateOrderProgress(
        BigInt('1000000000000000000'),
        now - 100000,
        now - 1000
      );
      expect(progress.progressPercent).toBe(100);
      expect(progress.remainingAmount).toBe(BigInt(0));
    });
  });

  describe('getOptimalOrderDuration', () => {
    it('should return min duration for small orders', () => {
      const orderSize = BigInt('1000000000000000000'); // 1 token
      const poolLiquidity = BigInt('1000000000000000000000000'); // 1M tokens
      const duration = getOptimalOrderDuration(orderSize, poolLiquidity);
      expect(duration).toBe(MIN_ORDER_DURATION);
    });
  });
});

describe('Yield Utils', () => {
  describe('aprToApy', () => {
    it('should convert 5% APR to approximately 5.13% APY (daily compounding)', () => {
      const apy = aprToApy(0.05, 365);
      expect(apy).toBeCloseTo(0.0513, 3);
    });

    it('should return same value for single compounding period', () => {
      const apy = aprToApy(0.05, 1);
      expect(apy).toBeCloseTo(0.05, 4);
    });
  });

  describe('apyToApr', () => {
    it('should be inverse of aprToApy', () => {
      const originalApr = 0.05;
      const apy = aprToApy(originalApr, 365);
      const convertedApr = apyToApr(apy, 365);
      expect(convertedApr).toBeCloseTo(originalApr, 4);
    });
  });

  describe('formatApy', () => {
    it('should format APY as percentage', () => {
      expect(formatApy(0.0513)).toBe('5.13%');
    });

    it('should respect decimal places', () => {
      expect(formatApy(0.0513, 1)).toBe('5.1%');
    });
  });

  describe('calculateVaultApy', () => {
    it('should return 0 for zero previous rate', () => {
      const apy = calculateVaultApy(BigInt('1000000000000000000'), BigInt(0), 86400);
      expect(apy).toBe(0);
    });

    it('should calculate positive APY for rate increase', () => {
      const currentRate = BigInt('1010000000000000000'); // 1.01
      const previousRate = BigInt('1000000000000000000'); // 1.0
      const timeDelta = 365 * 24 * 60 * 60; // 1 year
      const apy = calculateVaultApy(currentRate, previousRate, timeDelta);
      expect(apy).toBeGreaterThan(0);
    });
  });
});
