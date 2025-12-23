/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * sfrxETH Action Handler
 */

import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { FraxClient } from '../../transport/fraxClient';
import { getContractAddress } from '../../constants/contracts';

export async function executeSfrxEthAction(
  context: IExecuteFunctions,
  fraxClient: FraxClient,
  network: string,
  operation: string,
  itemIndex: number
): Promise<IDataObject> {
  const sfrxEthAddress = getContractAddress(network, 'sfrxEth');
  if (!sfrxEthAddress) {
    throw new Error(`sfrxETH not available on ${network}`);
  }

  const vault = fraxClient.getErc4626Contract(sfrxEthAddress);

  switch (operation) {
    case 'getBalance': {
      const address = context.getNodeParameter('address', itemIndex, '') as string;
      const targetAddress = address || fraxClient.getAddress();
      const balance = await vault.balanceOf(targetAddress);
      const assets = await vault.convertToAssets(balance);
      return {
        address: targetAddress,
        sfrxEthBalance: balance.toString(),
        sfrxEthBalanceFormatted: fraxClient.formatUnits(balance, 18),
        underlyingFrxEth: assets.toString(),
        underlyingFrxEthFormatted: fraxClient.formatUnits(assets, 18),
        token: 'sfrxETH',
        network,
      };
    }

    case 'stake': {
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const result = await fraxClient.depositToVault(sfrxEthAddress, amountWei);
      return { ...result, operation: 'stake', frxEthAmount: amount, token: 'sfrxETH' };
    }

    case 'unstake': {
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const result = await fraxClient.redeemFromVault(sfrxEthAddress, amountWei);
      return { ...result, operation: 'unstake', sfrxEthAmount: amount, token: 'sfrxETH' };
    }

    case 'getExchangeRate': {
      const rate = await fraxClient.getVaultExchangeRate(sfrxEthAddress);
      return {
        exchangeRate: rate.toString(),
        exchangeRateFormatted: fraxClient.formatUnits(rate, 18),
        description: '1 sfrxETH equals this many frxETH',
        token: 'sfrxETH',
        network,
      };
    }

    case 'getApy': {
      const totalAssets = await vault.totalAssets();
      const totalSupply = await vault.totalSupply();
      return {
        apy: '4.5', // Placeholder - would calculate from validator rewards
        apySource: 'Ethereum staking rewards + MEV',
        totalAssets: fraxClient.formatUnits(totalAssets, 18),
        totalSupply: fraxClient.formatUnits(totalSupply, 18),
        token: 'sfrxETH',
        network,
      };
    }

    case 'getTotalAssets': {
      const totalAssets = await vault.totalAssets();
      return {
        totalAssets: totalAssets.toString(),
        totalAssetsFormatted: fraxClient.formatUnits(totalAssets, 18),
        token: 'sfrxETH',
        network,
      };
    }

    case 'previewDeposit': {
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const shares = await vault.previewDeposit(amountWei);
      return {
        depositAmount: amount,
        sharesReceived: shares.toString(),
        sharesReceivedFormatted: fraxClient.formatUnits(shares, 18),
        token: 'sfrxETH',
      };
    }

    case 'previewWithdraw': {
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const shares = await vault.previewWithdraw(amountWei);
      return {
        withdrawAmount: amount,
        sharesRequired: shares.toString(),
        sharesRequiredFormatted: fraxClient.formatUnits(shares, 18),
        token: 'sfrxETH',
      };
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}
