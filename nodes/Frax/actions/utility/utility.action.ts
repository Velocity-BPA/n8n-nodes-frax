/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Utility Action Handler
 */

import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { ethers } from 'ethers';
import { FraxClient } from '../../transport/fraxClient';
import { getNetworkConfig, getSupportedNetworks } from '../../constants/networks';
import { CONTRACTS } from '../../constants/contracts';
import { aprToApy } from '../../utils/yieldUtils';

export async function executeUtilityAction(
  context: IExecuteFunctions,
  fraxClient: FraxClient,
  network: string,
  operation: string,
  itemIndex: number
): Promise<IDataObject> {
  switch (operation) {
    case 'convertUnits': {
      const value = context.getNodeParameter('value', itemIndex) as string;
      const decimals = context.getNodeParameter('decimals', itemIndex) as number;
      
      // Try to detect if value is in wei or human-readable
      const isWei = value.length > 20 || !value.includes('.');
      
      if (isWei) {
        const formatted = ethers.formatUnits(value, decimals);
        return { input: value, output: formatted, direction: 'wei to units', decimals };
      } else {
        const parsed = ethers.parseUnits(value, decimals);
        return { input: value, output: parsed.toString(), direction: 'units to wei', decimals };
      }
    }

    case 'formatAmount': {
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const decimals = context.getNodeParameter('decimals', itemIndex) as number;
      const formatted = ethers.formatUnits(amount, decimals);
      return { input: amount, formatted, decimals };
    }

    case 'parseAmount': {
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const decimals = context.getNodeParameter('decimals', itemIndex) as number;
      const parsed = ethers.parseUnits(amount, decimals);
      return { input: amount, parsed: parsed.toString(), decimals };
    }

    case 'validateAddress': {
      const value = context.getNodeParameter('value', itemIndex) as string;
      const isValid = ethers.isAddress(value);
      let checksumAddress = '';
      if (isValid) {
        checksumAddress = ethers.getAddress(value);
      }
      return { input: value, isValid, checksumAddress };
    }

    case 'getNetworkStatus': {
      const networkConfig = getNetworkConfig(network);
      const blockNumber = await fraxClient.getBlockNumber();
      const gasPrice = await fraxClient.getGasPrice();
      
      return {
        network: networkConfig.name,
        chainId: networkConfig.chainId,
        blockNumber,
        gasPrice: ethers.formatUnits(gasPrice, 'gwei') + ' gwei',
        rpcUrl: networkConfig.rpcUrl,
        blockExplorer: networkConfig.blockExplorer,
        isL2: networkConfig.isL2,
      };
    }

    case 'getContractAddresses': {
      const networkContracts = CONTRACTS[network];
      if (!networkContracts) {
        return { error: `No contracts available for ${network}`, supportedNetworks: getSupportedNetworks() };
      }
      return { network, contracts: networkContracts };
    }

    case 'calculateApy': {
      const apr = context.getNodeParameter('apr', itemIndex) as number;
      const compoundingPeriods = context.getNodeParameter('compoundingPeriods', itemIndex) as number;
      const apy = aprToApy(apr / 100, compoundingPeriods);
      return {
        apr: apr + '%',
        compoundingPeriods,
        apy: (apy * 100).toFixed(4) + '%',
      };
    }

    case 'getGasEstimate': {
      const gasPrice = await fraxClient.getGasPrice();
      const estimatedGas = BigInt(150000); // Typical ERC20 transfer
      const estimatedCost = gasPrice * estimatedGas;
      
      return {
        gasPrice: ethers.formatUnits(gasPrice, 'gwei') + ' gwei',
        estimatedGasUnits: estimatedGas.toString(),
        estimatedCostWei: estimatedCost.toString(),
        estimatedCostEth: ethers.formatEther(estimatedCost),
        note: 'Estimate based on typical ERC20 transfer (150k gas)',
      };
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}
