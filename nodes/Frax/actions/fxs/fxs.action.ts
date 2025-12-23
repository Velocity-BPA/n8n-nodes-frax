/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * FXS Action Handler
 */

import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { FraxClient } from '../../transport/fraxClient';
import { getContractAddress } from '../../constants/contracts';

export async function executeFxsAction(
  context: IExecuteFunctions,
  fraxClient: FraxClient,
  network: string,
  operation: string,
  itemIndex: number
): Promise<IDataObject> {
  const fxsAddress = getContractAddress(network, 'fxs');
  if (!fxsAddress) {
    throw new Error(`FXS not available on ${network}`);
  }

  switch (operation) {
    case 'getBalance': {
      const address = context.getNodeParameter('address', itemIndex, '') as string;
      const targetAddress = address || fraxClient.getAddress();
      const balance = await fraxClient.getTokenBalance(fxsAddress, targetAddress);
      return {
        address: targetAddress,
        balance: balance.toString(),
        balanceFormatted: fraxClient.formatUnits(balance, 18),
        token: 'FXS',
        network,
      };
    }

    case 'transfer': {
      const toAddress = context.getNodeParameter('toAddress', itemIndex) as string;
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const result = await fraxClient.transferToken(fxsAddress, toAddress, amountWei);
      return { ...result, token: 'FXS', to: toAddress, amount };
    }

    case 'approve': {
      const spenderAddress = context.getNodeParameter('spenderAddress', itemIndex) as string;
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = amount === 'unlimited' || amount === '-1' ? 'unlimited' : fraxClient.parseUnits(amount, 18);
      const result = await fraxClient.approveToken(fxsAddress, spenderAddress, amountWei as bigint | 'unlimited');
      return { ...result, token: 'FXS', spender: spenderAddress };
    }

    case 'getTotalSupply': {
      const tokenInfo = await fraxClient.getTokenInfo(fxsAddress);
      return {
        totalSupply: tokenInfo.totalSupply.toString(),
        totalSupplyFormatted: fraxClient.formatUnits(tokenInfo.totalSupply, 18),
        name: tokenInfo.name,
        symbol: tokenInfo.symbol,
        network,
      };
    }

    case 'getPrice': {
      return { token: 'FXS', price: 'Query oracle for current price', network };
    }

    case 'getContractAddress': {
      return { token: 'FXS', address: fxsAddress, network };
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}
