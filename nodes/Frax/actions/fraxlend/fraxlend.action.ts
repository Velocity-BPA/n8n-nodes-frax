/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Fraxlend Action Handler
 */

import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { FraxClient } from '../../transport/fraxClient';
import { createFraxlendClient } from '../../transport/fraxlendClient';

export async function executeFraxlendAction(
  context: IExecuteFunctions,
  fraxClient: FraxClient,
  network: string,
  operation: string,
  itemIndex: number
): Promise<IDataObject> {
  const fraxlendClient = createFraxlendClient(fraxClient, network);

  switch (operation) {
    case 'getMarkets': {
      const markets = fraxlendClient.getAvailableMarkets();
      return {
        markets: markets.map(m => ({
          name: m.name,
          address: m.address,
          collateral: m.collateral,
          maxLTV: m.maxLTV / 100 + '%',
        })),
        count: markets.length,
        network,
      };
    }

    case 'getMarketInfo': {
      const marketAddress = context.getNodeParameter('marketAddress', itemIndex) as string;
      const info = await fraxlendClient.getMarketInfo(marketAddress);
      return {
        ...info,
        totalSuppliedFormatted: fraxClient.formatUnits(info.totalSupplied, 18),
        totalBorrowedFormatted: fraxClient.formatUnits(info.totalBorrowed, 18),
        utilizationPercent: (info.utilization / 100).toFixed(2) + '%',
        borrowAprPercent: (info.borrowRate / 100).toFixed(2) + '%',
        supplyAprPercent: (info.supplyRate / 100).toFixed(2) + '%',
        network,
      };
    }

    case 'getUserPosition': {
      const marketAddress = context.getNodeParameter('marketAddress', itemIndex) as string;
      const address = context.getNodeParameter('address', itemIndex, '') as string;
      const position = await fraxlendClient.getUserPosition(marketAddress, address || undefined);
      return {
        ...position,
        collateralFormatted: fraxClient.formatUnits(position.collateralAmount, 18),
        borrowedFormatted: fraxClient.formatUnits(position.borrowAmount, 18),
        healthFactorFormatted: fraxClient.formatUnits(position.healthFactor, 18),
        liquidationPriceFormatted: fraxClient.formatUnits(position.liquidationPrice, 18),
        currentLtvPercent: (position.currentLTV / 100).toFixed(2) + '%',
        network,
      };
    }

    case 'depositCollateral': {
      const marketAddress = context.getNodeParameter('marketAddress', itemIndex) as string;
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const result = await fraxlendClient.depositCollateral(marketAddress, amountWei);
      return { ...result, operation: 'depositCollateral', amount };
    }

    case 'withdrawCollateral': {
      const marketAddress = context.getNodeParameter('marketAddress', itemIndex) as string;
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const result = await fraxlendClient.withdrawCollateral(marketAddress, amountWei);
      return { ...result, operation: 'withdrawCollateral', amount };
    }

    case 'borrow': {
      const marketAddress = context.getNodeParameter('marketAddress', itemIndex) as string;
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const result = await fraxlendClient.borrow(marketAddress, amountWei);
      return { ...result, operation: 'borrow', amount };
    }

    case 'repay': {
      const marketAddress = context.getNodeParameter('marketAddress', itemIndex) as string;
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const result = await fraxlendClient.repay(marketAddress, amountWei);
      return { ...result, operation: 'repay', amount };
    }

    case 'getHealthFactor': {
      const marketAddress = context.getNodeParameter('marketAddress', itemIndex) as string;
      const address = context.getNodeParameter('address', itemIndex, '') as string;
      const position = await fraxlendClient.getUserPosition(marketAddress, address || undefined);
      return {
        healthFactor: fraxClient.formatUnits(position.healthFactor, 18),
        riskLevel: position.riskLevel,
        liquidationPrice: fraxClient.formatUnits(position.liquidationPrice, 18),
        currentLTV: (position.currentLTV / 100).toFixed(2) + '%',
      };
    }

    case 'getInterestRates': {
      const marketAddress = context.getNodeParameter('marketAddress', itemIndex) as string;
      const rates = await fraxlendClient.getInterestRates(marketAddress);
      return {
        borrowApr: rates.borrowApr.toFixed(2) + '%',
        supplyApr: rates.supplyApr.toFixed(2) + '%',
        utilization: rates.utilization.toFixed(2) + '%',
      };
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}
