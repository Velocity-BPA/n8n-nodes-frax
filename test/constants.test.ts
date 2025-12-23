/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Tests for Frax constants
 */

import {
  NETWORKS,
  getNetworkConfig,
  getChainId,
  getRpcUrl,
  isNetworkSupported,
  getSupportedNetworks,
} from '../nodes/Frax/constants/networks';

import {
  CONTRACTS,
  getContractAddress,
  getAvailableContracts,
  isContractAvailable,
  ZERO_ADDRESS,
} from '../nodes/Frax/constants/contracts';

import {
  getFraxlendMarkets,
  getFraxlendMarketByAddress,
  calculateInterestRate,
} from '../nodes/Frax/constants/markets';

import {
  getGauges,
  getGaugeByAddress,
  GAUGE_CONTROLLER,
} from '../nodes/Frax/constants/gauges';

import {
  getAmos,
  getAmoByAddress,
  AMO_MINTER,
} from '../nodes/Frax/constants/amos';

describe('Network Constants', () => {
  describe('NETWORKS', () => {
    it('should have Ethereum mainnet configured', () => {
      expect(NETWORKS.ethereum).toBeDefined();
      expect(NETWORKS.ethereum.chainId).toBe(1);
    });

    it('should have Fraxtal configured', () => {
      expect(NETWORKS.fraxtal).toBeDefined();
      expect(NETWORKS.fraxtal.chainId).toBe(252);
      expect(NETWORKS.fraxtal.isL2).toBe(true);
    });
  });

  describe('getNetworkConfig', () => {
    it('should return config for valid network', () => {
      const config = getNetworkConfig('ethereum');
      expect(config.chainId).toBe(1);
      expect(config.name).toBe('Ethereum Mainnet');
    });

    it('should throw for invalid network', () => {
      expect(() => getNetworkConfig('invalid')).toThrow();
    });
  });

  describe('getChainId', () => {
    it('should return correct chain IDs', () => {
      expect(getChainId('ethereum')).toBe(1);
      expect(getChainId('arbitrum')).toBe(42161);
      expect(getChainId('optimism')).toBe(10);
    });
  });

  describe('getRpcUrl', () => {
    it('should return default RPC URL', () => {
      const url = getRpcUrl('ethereum');
      expect(url).toBe('https://eth.llamarpc.com');
    });

    it('should return custom RPC URL when provided', () => {
      const customUrl = 'https://custom.rpc.com';
      const url = getRpcUrl('ethereum', customUrl);
      expect(url).toBe(customUrl);
    });
  });

  describe('isNetworkSupported', () => {
    it('should return true for supported networks', () => {
      expect(isNetworkSupported('ethereum')).toBe(true);
      expect(isNetworkSupported('fraxtal')).toBe(true);
    });

    it('should return false for unsupported networks', () => {
      expect(isNetworkSupported('invalid')).toBe(false);
    });
  });

  describe('getSupportedNetworks', () => {
    it('should return all supported networks', () => {
      const networks = getSupportedNetworks();
      expect(networks).toContain('ethereum');
      expect(networks).toContain('fraxtal');
      expect(networks).toContain('arbitrum');
    });
  });
});

describe('Contract Constants', () => {
  describe('CONTRACTS', () => {
    it('should have Ethereum contracts', () => {
      expect(CONTRACTS.ethereum).toBeDefined();
      expect(CONTRACTS.ethereum.frax).toBeDefined();
      expect(CONTRACTS.ethereum.fxs).toBeDefined();
    });
  });

  describe('getContractAddress', () => {
    it('should return FRAX address on Ethereum', () => {
      const address = getContractAddress('ethereum', 'frax');
      expect(address).toBe('0x853d955aCEf822Db058eb8505911ED77F175b99e');
    });

    it('should return undefined for unavailable contract', () => {
      const address = getContractAddress('bnb', 'veFxs');
      expect(address).toBeUndefined();
    });
  });

  describe('getAvailableContracts', () => {
    it('should return list of available contracts', () => {
      const contracts = getAvailableContracts('ethereum');
      expect(contracts).toContain('frax');
      expect(contracts).toContain('fxs');
      expect(contracts).toContain('veFxs');
    });
  });

  describe('isContractAvailable', () => {
    it('should return true for available contract', () => {
      expect(isContractAvailable('ethereum', 'frax')).toBe(true);
    });

    it('should return false for unavailable contract', () => {
      expect(isContractAvailable('bnb', 'veFxs')).toBe(false);
    });
  });

  describe('ZERO_ADDRESS', () => {
    it('should be valid zero address', () => {
      expect(ZERO_ADDRESS).toBe('0x0000000000000000000000000000000000000000');
    });
  });
});

describe('Market Constants', () => {
  describe('getFraxlendMarkets', () => {
    it('should return markets for Ethereum', () => {
      const markets = getFraxlendMarkets('ethereum');
      expect(markets.length).toBeGreaterThan(0);
    });

    it('should return empty array for unsupported network', () => {
      const markets = getFraxlendMarkets('unknown');
      expect(markets).toEqual([]);
    });
  });

  describe('getFraxlendMarketByAddress', () => {
    it('should find market by address', () => {
      const markets = getFraxlendMarkets('ethereum');
      if (markets.length > 0) {
        const market = getFraxlendMarketByAddress('ethereum', markets[0].address);
        expect(market).toBeDefined();
        expect(market?.address.toLowerCase()).toBe(markets[0].address.toLowerCase());
      }
    });
  });

  describe('calculateInterestRate', () => {
    it('should calculate rate below kink', () => {
      const utilization = BigInt('500000000000000000'); // 50%
      const rate = calculateInterestRate(utilization);
      expect(rate).toBeGreaterThan(0);
    });

    it('should calculate higher rate above kink', () => {
      const belowKink = BigInt('500000000000000000'); // 50%
      const aboveKink = BigInt('900000000000000000'); // 90%
      const rateBelowKink = calculateInterestRate(belowKink);
      const rateAboveKink = calculateInterestRate(aboveKink);
      expect(rateAboveKink).toBeGreaterThan(rateBelowKink);
    });
  });
});

describe('Gauge Constants', () => {
  describe('getGauges', () => {
    it('should return gauges for Ethereum', () => {
      const gauges = getGauges('ethereum');
      expect(gauges.length).toBeGreaterThan(0);
    });

    it('should filter by active status', () => {
      const allGauges = getGauges('ethereum', false);
      const activeGauges = getGauges('ethereum', true);
      expect(activeGauges.length).toBeLessThanOrEqual(allGauges.length);
    });
  });

  describe('GAUGE_CONTROLLER', () => {
    it('should be a valid address', () => {
      expect(GAUGE_CONTROLLER).toMatch(/^0x[a-fA-F0-9]{40}$/);
    });
  });
});

describe('AMO Constants', () => {
  describe('getAmos', () => {
    it('should return AMOs for Ethereum', () => {
      const amos = getAmos('ethereum');
      expect(amos.length).toBeGreaterThan(0);
    });
  });

  describe('AMO_MINTER', () => {
    it('should be a valid address', () => {
      expect(AMO_MINTER).toMatch(/^0x[a-fA-F0-9]{40}$/);
    });
  });
});
