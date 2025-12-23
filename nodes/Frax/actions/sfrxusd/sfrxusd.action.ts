/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * sfrxUSD Action Handler
 */

import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { FraxClient } from '../../transport/fraxClient';
import { getContractAddress } from '../../constants/contracts';

export async function executeSfrxUsdAction(
  context: IExecuteFunctions,
  fraxClient: FraxClient,
  network: string,
  operation: string,
  itemIndex: number
): Promise<IDataObject> {
  const sfrxUsdAddress = getContractAddress(network, 'sfrxUsd');
  if (!sfrxUsdAddress) {
    throw new Error(`sfrxUSD not available on ${network}`);
  }

  const vault = fraxClient.getErc4626Contract(sfrxUsdAddress);

  switch (operation) {
    case 'getBalance': {
      const address = context.getNodeParameter('address', itemIndex, '') as string;
      const targetAddress = address || fraxClient.getAddress();
      const balance = await vault.balanceOf(targetAddress);
      const assets = await vault.convertToAssets(balance);
      return {
        address: targetAddress,
        sfrxUsdBalance: balance.toString(),
        sfrxUsdBalanceFormatted: fraxClient.formatUnits(balance, 18),
        underlyingFrxUsd: assets.toString(),
        underlyingFrxUsdFormatted: fraxClient.formatUnits(assets, 18),
        token: 'sfrxUSD',
        network,
      };
    }

    case 'stake': {
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const result = await fraxClient.depositToVault(sfrxUsdAddress, amountWei);
      return { ...result, operation: 'stake', frxUsdAmount: amount, token: 'sfrxUSD' };
    }

    case 'unstake': {
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const result = await fraxClient.redeemFromVault(sfrxUsdAddress, amountWei);
      return { ...result, operation: 'unstake', sfrxUsdAmount: amount, token: 'sfrxUSD' };
    }

    case 'getExchangeRate': {
      const rate = await fraxClient.getVaultExchangeRate(sfrxUsdAddress);
      return {
        exchangeRate: rate.toString(),
        exchangeRateFormatted: fraxClient.formatUnits(rate, 18),
        description: '1 sfrxUSD equals this many frxUSD',
        token: 'sfrxUSD',
        network,
      };
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}
