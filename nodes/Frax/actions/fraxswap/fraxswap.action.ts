/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Fraxswap Action Handler
 */

import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { FraxClient } from '../../transport/fraxClient';
import { createFraxswapClient } from '../../transport/fraxswapClient';

const TWAMM_DURATIONS: Record<string, number> = {
  '1hour': 1,
  '4hours': 4,
  '12hours': 12,
  '24hours': 24,
  '2days': 48,
  '7days': 168,
};

export async function executeFraxswapAction(
  context: IExecuteFunctions,
  fraxClient: FraxClient,
  network: string,
  operation: string,
  itemIndex: number
): Promise<IDataObject> {
  const fraxswapClient = createFraxswapClient(fraxClient, network);

  switch (operation) {
    case 'getPools': {
      return {
        message: 'Use getPoolInfo with specific pool address',
        network,
      };
    }

    case 'getPoolInfo': {
      const poolAddress = context.getNodeParameter('poolAddress', itemIndex) as string;
      const info = await fraxswapClient.getPoolInfo(poolAddress);
      return {
        ...info,
        reserve0Formatted: fraxClient.formatUnits(info.reserve0, 18),
        reserve1Formatted: fraxClient.formatUnits(info.reserve1, 18),
        totalSupplyFormatted: fraxClient.formatUnits(info.totalSupply, 18),
        network,
      };
    }

    case 'getSwapQuote': {
      const tokenIn = context.getNodeParameter('tokenIn', itemIndex) as string;
      const tokenOut = context.getNodeParameter('tokenOut', itemIndex) as string;
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const quote = await fraxswapClient.getSwapQuote(tokenIn, tokenOut, amountWei);
      return {
        amountIn: amount,
        amountOut: fraxClient.formatUnits(quote.amountOut, 18),
        priceImpact: quote.priceImpact.toFixed(4) + '%',
        fee: fraxClient.formatUnits(quote.fee, 18),
        path: quote.path,
      };
    }

    case 'swap': {
      const tokenIn = context.getNodeParameter('tokenIn', itemIndex) as string;
      const tokenOut = context.getNodeParameter('tokenOut', itemIndex) as string;
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const slippage = context.getNodeParameter('slippage', itemIndex) as number;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const quote = await fraxswapClient.getSwapQuote(tokenIn, tokenOut, amountWei);
      const minOut = (quote.amountOut * BigInt(10000 - slippage * 100)) / BigInt(10000);
      const result = await fraxswapClient.swap(tokenIn, tokenOut, amountWei, minOut);
      return { ...result, amountIn: amount, minAmountOut: fraxClient.formatUnits(minOut, 18) };
    }

    case 'addLiquidity': {
      const poolAddress = context.getNodeParameter('poolAddress', itemIndex) as string;
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      // Simplified - in production would need both token amounts
      return { message: 'Add liquidity requires both token amounts', poolAddress, amount };
    }

    case 'removeLiquidity': {
      const poolAddress = context.getNodeParameter('poolAddress', itemIndex) as string;
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      return { message: 'Remove liquidity', poolAddress, amount };
    }

    case 'createTwammOrder': {
      const poolAddress = context.getNodeParameter('poolAddress', itemIndex) as string;
      const tokenIn = context.getNodeParameter('tokenIn', itemIndex) as string;
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const duration = context.getNodeParameter('twammDuration', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const intervals = TWAMM_DURATIONS[duration];
      const result = await fraxswapClient.createTwammOrder(poolAddress, tokenIn, amountWei, intervals);
      return { ...result, amount, duration, intervals };
    }

    case 'cancelTwammOrder': {
      const poolAddress = context.getNodeParameter('poolAddress', itemIndex) as string;
      const orderId = context.getNodeParameter('orderId', itemIndex) as string;
      const result = await fraxswapClient.cancelTwammOrder(poolAddress, orderId);
      return { ...result, orderId };
    }

    case 'getTwammOrders': {
      const poolAddress = context.getNodeParameter('poolAddress', itemIndex) as string;
      const address = context.getNodeParameter('address', itemIndex, '') as string;
      const orders = await fraxswapClient.getUserTwammOrders(poolAddress, address || undefined);
      return { orders, count: orders.length };
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}
