/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * FRAX Action Handler
 *
 * Handles all FRAX stablecoin operations.
 */

import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { FraxClient } from '../../transport/fraxClient';
import { getContractAddress } from '../../constants/contracts';

export async function executeFraxAction(
  context: IExecuteFunctions,
  fraxClient: FraxClient,
  network: string,
  operation: string,
  itemIndex: number
): Promise<IDataObject> {
  const fraxAddress = getContractAddress(network, 'frax');
  if (!fraxAddress) {
    throw new Error(`FRAX not available on ${network}`);
  }

  switch (operation) {
    case 'getBalance': {
      const address = context.getNodeParameter('address', itemIndex, '') as string;
      const targetAddress = address || fraxClient.getAddress();
      const balance = await fraxClient.getTokenBalance(fraxAddress, targetAddress);
      return {
        address: targetAddress,
        balance: balance.toString(),
        balanceFormatted: fraxClient.formatUnits(balance, 18),
        token: 'FRAX',
        network,
      };
    }

    case 'transfer': {
      const toAddress = context.getNodeParameter('toAddress', itemIndex) as string;
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);

      const result = await fraxClient.transferToken(fraxAddress, toAddress, amountWei);
      return {
        ...result,
        token: 'FRAX',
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

      const result = await fraxClient.approveToken(fraxAddress, spenderAddress, amountWei);
      return {
        ...result,
        token: 'FRAX',
        spender: spenderAddress,
        amount: amount === 'unlimited' || amount === '-1' ? 'unlimited' : amount,
      };
    }

    case 'getAllowance': {
      const address = context.getNodeParameter('address', itemIndex, '') as string;
      const spenderAddress = context.getNodeParameter('spenderAddress', itemIndex) as string;
      const ownerAddress = address || fraxClient.getAddress();

      const allowance = await fraxClient.getAllowance(fraxAddress, ownerAddress, spenderAddress);
      return {
        owner: ownerAddress,
        spender: spenderAddress,
        allowance: allowance.toString(),
        allowanceFormatted: fraxClient.formatUnits(allowance, 18),
        token: 'FRAX',
      };
    }

    case 'getTotalSupply': {
      const tokenInfo = await fraxClient.getTokenInfo(fraxAddress);
      return {
        totalSupply: tokenInfo.totalSupply.toString(),
        totalSupplyFormatted: fraxClient.formatUnits(tokenInfo.totalSupply, 18),
        name: tokenInfo.name,
        symbol: tokenInfo.symbol,
        decimals: tokenInfo.decimals,
        network,
      };
    }

    case 'getPrice': {
      // For FRAX, price is typically $1 (stablecoin)
      // In production, this would query an oracle
      return {
        token: 'FRAX',
        price: '1.00',
        currency: 'USD',
        note: 'FRAX is a stablecoin pegged to $1 USD',
        network,
      };
    }

    case 'getContractAddress': {
      return {
        token: 'FRAX',
        address: fraxAddress,
        network,
      };
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}
