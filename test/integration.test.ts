/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Integration tests for Frax clients
 * These tests require network access and may be skipped in CI
 */

import { createFraxClient } from '../nodes/Frax/transport/fraxClient';

// Skip these tests by default - run with RUN_INTEGRATION=true
const runIntegration = process.env.RUN_INTEGRATION === 'true';

describe('FraxClient Integration', () => {
  const client = createFraxClient({
    network: 'ethereum',
  });

  describe('read-only operations', () => {
    (runIntegration ? it : it.skip)('should get block number', async () => {
      const blockNumber = await client.getBlockNumber();
      expect(blockNumber).toBeGreaterThan(0);
    });

    (runIntegration ? it : it.skip)('should get gas price', async () => {
      const gasPrice = await client.getGasPrice();
      expect(gasPrice).toBeGreaterThan(BigInt(0));
    });

    (runIntegration ? it : it.skip)('should validate addresses', () => {
      expect(client.isValidAddress('0x853d955aCEf822Db058eb8505911ED77F175b99e')).toBe(true);
      expect(client.isValidAddress('invalid')).toBe(false);
    });

    (runIntegration ? it : it.skip)('should format units', () => {
      const formatted = client.formatUnits(BigInt('1000000000000000000'), 18);
      expect(formatted).toBe('1.0');
    });

    (runIntegration ? it : it.skip)('should parse units', () => {
      const parsed = client.parseUnits('1.0', 18);
      expect(parsed).toBe(BigInt('1000000000000000000'));
    });
  });

  describe('token operations (read-only)', () => {
    const FRAX_ADDRESS = '0x853d955aCEf822Db058eb8505911ED77F175b99e';
    const SAMPLE_ADDRESS = '0x0000000000000000000000000000000000000001';

    (runIntegration ? it : it.skip)('should get token info', async () => {
      const info = await client.getTokenInfo(FRAX_ADDRESS);
      expect(info.symbol).toBe('FRAX');
      expect(info.decimals).toBe(18);
      expect(info.totalSupply).toBeGreaterThan(BigInt(0));
    }, 30000);

    (runIntegration ? it : it.skip)('should get token balance', async () => {
      const balance = await client.getTokenBalance(FRAX_ADDRESS, SAMPLE_ADDRESS);
      expect(typeof balance).toBe('bigint');
    }, 30000);
  });
});

describe('Unit formatting', () => {
  const client = createFraxClient({ network: 'ethereum' });

  it('should correctly format wei to ether', () => {
    const wei = BigInt('1234567890123456789');
    const formatted = client.formatUnits(wei, 18);
    expect(formatted).toBe('1.234567890123456789');
  });

  it('should correctly parse ether to wei', () => {
    const ether = '1.5';
    const wei = client.parseUnits(ether, 18);
    expect(wei).toBe(BigInt('1500000000000000000'));
  });

  it('should handle different decimals', () => {
    // USDC has 6 decimals
    const amount = BigInt('1000000');
    const formatted = client.formatUnits(amount, 6);
    expect(formatted).toBe('1.0');

    const parsed = client.parseUnits('1.0', 6);
    expect(parsed).toBe(BigInt('1000000'));
  });
});
