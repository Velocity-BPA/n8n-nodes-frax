/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * frxUSD Action Handler
 *
 * Handles frxUSD (Frax v3) operations.
 */

import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { FraxClient } from '../../transport/fraxClient';
import { getContractAddress } from '../../constants/contracts';

export async function executeFrxUsdAction(
  context: IExecuteFunctions,
  fraxClient: FraxClient,
  network: string,
  operation: string,
  itemIndex: number
): Promise<IDataObject> {
  const frxUsdAddress = getContractAddress(network, 'frxUsd');
  if (!frxUsdAddress) {
    throw new Error(`frxUSD not available on ${network}`);
  }

  switch (operation) {
    case 'getBalance': {
      const address = context.getNodeParameter('address', itemIndex, '') as string;
      const targetAddress = address || fraxClient.getAddress();
      const balance = await fraxClient.getTokenBalance(frxUsdAddress, targetAddress);
      return {
        address: targetAddress,
        balance: balance.toString(),
        balanceFormatted: fraxClient.formatUnits(balance, 18),
        token: 'frxUSD',
        network,
      };
    }

    case 'transfer': {
      const toAddress = context.getNodeParameter('toAddress', itemIndex) as string;
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);

      const result = await fraxClient.transferToken(frxUsdAddress, toAddress, amountWei);
      return {
        ...result,
        token: 'frxUSD',
        to: toAddress,
        amount,
        amountWei: amountWei.toString(),
      };
    }

    case 'approve': {
      const spenderAddress = context.getNodeParameter('spenderAddress', itemIndex) as string;
      const amount = context.getNodeParameter('amount', itemIndex) as string;

      let amountWei: bigint | 'unlimited';
      if (amount.toLowerCase() === 'unlimited' || amount === '-1') {
        amountWei = 'unlimited';
      } else {
        amountWei = fraxClient.parseUnits(amount, 18);
      }

      const result = await fraxClient.approveToken(frxUsdAddress, spenderAddress, amountWei);
      return {
        ...result,
        token: 'frxUSD',
        spender: spenderAddress,
        amount: amount === 'unlimited' || amount === '-1' ? 'unlimited' : amount,
      };
    }

    case 'getTotalSupply': {
      const tokenInfo = await fraxClient.getTokenInfo(frxUsdAddress);
      return {
        totalSupply: tokenInfo.totalSupply.toString(),
        totalSupplyFormatted: fraxClient.formatUnits(tokenInfo.totalSupply, 18),
        name: tokenInfo.name,
        symbol: tokenInfo.symbol,
        decimals: tokenInfo.decimals,
        network,
      };
    }

    case 'getContractAddress': {
      return {
        token: 'frxUSD',
        address: frxUsdAddress,
        network,
      };
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}
