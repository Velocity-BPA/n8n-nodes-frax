/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Gauge Action Handler
 */

import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { FraxClient } from '../../transport/fraxClient';
import { getGauges, getGaugeByAddress } from '../../constants/gauges';

const GAUGE_ABI = [
  'function balanceOf(address) view returns (uint256)',
  'function totalSupply() view returns (uint256)',
  'function earned(address) view returns (uint256)',
  'function rewardRate() view returns (uint256)',
  'function deposit(uint256)',
  'function withdraw(uint256)',
  'function getReward()',
];

export async function executeGaugeAction(
  context: IExecuteFunctions,
  fraxClient: FraxClient,
  network: string,
  operation: string,
  itemIndex: number
): Promise<IDataObject> {
  switch (operation) {
    case 'getGauges': {
      const gauges = getGauges(network);
      return {
        gauges: gauges.map(g => ({
          name: g.name,
          address: g.address,
          protocol: g.protocol,
          type: g.type,
          isActive: g.isActive,
        })),
        count: gauges.length,
        network,
      };
    }

    case 'getGaugeInfo': {
      const gaugeAddress = context.getNodeParameter('gaugeAddress', itemIndex) as string;
      const gaugeInfo = getGaugeByAddress(network, gaugeAddress);
      const gauge = fraxClient.getContract(gaugeAddress, GAUGE_ABI);
      const [totalSupply, rewardRate] = await Promise.all([
        gauge.totalSupply(),
        gauge.rewardRate(),
      ]);
      return {
        ...gaugeInfo,
        totalStaked: fraxClient.formatUnits(totalSupply, 18),
        rewardRate: fraxClient.formatUnits(rewardRate, 18),
        network,
      };
    }

    case 'getGaugeApy': {
      const gaugeAddress = context.getNodeParameter('gaugeAddress', itemIndex) as string;
      const gauge = fraxClient.getContract(gaugeAddress, GAUGE_ABI);
      const [totalSupply, rewardRate] = await Promise.all([
        gauge.totalSupply(),
        gauge.rewardRate(),
      ]);
      // Simplified APY calculation
      const annualRewards = rewardRate * BigInt(31536000);
      const apy = totalSupply > 0 ? Number((annualRewards * BigInt(10000)) / totalSupply) / 100 : 0;
      return { gaugeAddress, apy: apy.toFixed(2) + '%', network };
    }

    case 'deposit': {
      const gaugeAddress = context.getNodeParameter('gaugeAddress', itemIndex) as string;
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const gauge = fraxClient.getContract(gaugeAddress, GAUGE_ABI);
      const tx = await gauge.deposit(amountWei);
      const receipt = await tx.wait();
      return { success: true, transactionHash: receipt.hash, amount, operation: 'deposit' };
    }

    case 'withdraw': {
      const gaugeAddress = context.getNodeParameter('gaugeAddress', itemIndex) as string;
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const gauge = fraxClient.getContract(gaugeAddress, GAUGE_ABI);
      const tx = await gauge.withdraw(amountWei);
      const receipt = await tx.wait();
      return { success: true, transactionHash: receipt.hash, amount, operation: 'withdraw' };
    }

    case 'claimRewards': {
      const gaugeAddress = context.getNodeParameter('gaugeAddress', itemIndex) as string;
      const gauge = fraxClient.getContract(gaugeAddress, GAUGE_ABI);
      const tx = await gauge.getReward();
      const receipt = await tx.wait();
      return { success: true, transactionHash: receipt.hash, operation: 'claimRewards' };
    }

    case 'getUserBalance': {
      const gaugeAddress = context.getNodeParameter('gaugeAddress', itemIndex) as string;
      const address = context.getNodeParameter('address', itemIndex, '') as string;
      const targetAddress = address || fraxClient.getAddress();
      const gauge = fraxClient.getContract(gaugeAddress, GAUGE_ABI);
      const [balance, earned] = await Promise.all([
        gauge.balanceOf(targetAddress),
        gauge.earned(targetAddress),
      ]);
      return {
        address: targetAddress,
        stakedBalance: fraxClient.formatUnits(balance, 18),
        pendingRewards: fraxClient.formatUnits(earned, 18),
        gaugeAddress,
      };
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}
