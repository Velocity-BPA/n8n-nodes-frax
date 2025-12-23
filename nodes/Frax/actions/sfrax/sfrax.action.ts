/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * sFRAX Action Handler
 *
 * Handles sFRAX (Staked FRAX) operations.
 * sFRAX is an ERC-4626 vault that earns yield from real-world assets.
 */

import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { FraxClient } from '../../transport/fraxClient';
import { getContractAddress } from '../../constants/contracts';

export async function executeSfraxAction(
  context: IExecuteFunctions,
  fraxClient: FraxClient,
  network: string,
  operation: string,
  itemIndex: number
): Promise<IDataObject> {
  const sFraxAddress = getContractAddress(network, 'sFrax');
  const fraxAddress = getContractAddress(network, 'frax');

  if (!sFraxAddress) {
    throw new Error(`sFRAX not available on ${network}`);
  }

  const vault = fraxClient.getErc4626Contract(sFraxAddress);

  switch (operation) {
    case 'getBalance': {
      const address = context.getNodeParameter('address', itemIndex, '') as string;
      const targetAddress = address || fraxClient.getAddress();
      const balance = await vault.balanceOf(targetAddress);
      const assets = await vault.convertToAssets(balance);
      return {
        address: targetAddress,
        sFraxBalance: balance.toString(),
        sFraxBalanceFormatted: fraxClient.formatUnits(balance, 18),
        underlyingFrax: assets.toString(),
        underlyingFraxFormatted: fraxClient.formatUnits(assets, 18),
        token: 'sFRAX',
        network,
      };
    }

    case 'stake': {
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);

      const result = await fraxClient.depositToVault(sFraxAddress, amountWei);
      return {
        ...result,
        operation: 'stake',
        fraxAmount: amount,
        token: 'sFRAX',
      };
    }

    case 'unstake': {
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);

      const result = await fraxClient.redeemFromVault(sFraxAddress, amountWei);
      return {
        ...result,
        operation: 'unstake',
        sFraxAmount: amount,
        token: 'sFRAX',
      };
    }

    case 'getExchangeRate': {
      const rate = await fraxClient.getVaultExchangeRate(sFraxAddress);
      return {
        exchangeRate: rate.toString(),
        exchangeRateFormatted: fraxClient.formatUnits(rate, 18),
        description: '1 sFRAX equals this many FRAX',
        token: 'sFRAX',
        network,
      };
    }

    case 'getApy': {
      // In production, this would calculate APY from historical rates
      // For now, return placeholder
      const totalAssets = await vault.totalAssets();
      const totalSupply = await vault.totalSupply();
      const rate = totalSupply > 0 ? (totalAssets * BigInt(1e18)) / totalSupply : BigInt(1e18);

      return {
        apy: '5.00', // Placeholder - would calculate from rate changes
        apySource: 'Real-world assets yield',
        totalAssets: fraxClient.formatUnits(totalAssets, 18),
        totalSupply: fraxClient.formatUnits(totalSupply, 18),
        exchangeRate: fraxClient.formatUnits(rate, 18),
        token: 'sFRAX',
        network,
      };
    }

    case 'getTotalAssets': {
      const totalAssets = await vault.totalAssets();
      return {
        totalAssets: totalAssets.toString(),
        totalAssetsFormatted: fraxClient.formatUnits(totalAssets, 18),
        token: 'sFRAX',
        network,
      };
    }

    case 'previewDeposit': {
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const shares = await vault.previewDeposit(amountWei);
      return {
        depositAmount: amount,
        depositAmountWei: amountWei.toString(),
        sharesReceived: shares.toString(),
        sharesReceivedFormatted: fraxClient.formatUnits(shares, 18),
        token: 'sFRAX',
      };
    }

    case 'previewWithdraw': {
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const shares = await vault.previewWithdraw(amountWei);
      return {
        withdrawAmount: amount,
        withdrawAmountWei: amountWei.toString(),
        sharesRequired: shares.toString(),
        sharesRequiredFormatted: fraxClient.formatUnits(shares, 18),
        token: 'sFRAX',
      };
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}
