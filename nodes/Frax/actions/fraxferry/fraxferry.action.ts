/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * FraxFerry Action Handler
 */

import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { FraxClient } from '../../transport/fraxClient';
import { createFerryClient } from '../../transport/ferryClient';

export async function executeFerryAction(
  context: IExecuteFunctions,
  fraxClient: FraxClient,
  network: string,
  operation: string,
  itemIndex: number
): Promise<IDataObject> {
  const ferryClient = createFerryClient(fraxClient, network);

  switch (operation) {
    case 'getRoutes': {
      const routes = ferryClient.getSupportedRoutes();
      return { routes, count: routes.length, network };
    }

    case 'getFerryStatus': {
      const status = await ferryClient.getFerryStatus();
      return { ...status, feeFormatted: fraxClient.formatUnits(status.fee, 18) };
    }

    case 'getBridgeFee': {
      const fee = await ferryClient.getBridgeFee();
      return { fee: fee.toString(), feeFormatted: fraxClient.formatUnits(fee, 18), network };
    }

    case 'embark': {
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const recipient = context.getNodeParameter('recipientAddress', itemIndex, '') as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const result = await ferryClient.embark(amountWei, recipient || undefined);
      return { ...result, amount, recipient: recipient || 'self' };
    }

    case 'getBridgeStatus': {
      const batchNo = context.getNodeParameter('batchNo', itemIndex) as number;
      const batchInfo = await ferryClient.getBatchInfo(batchNo);
      return { ...batchInfo };
    }

    case 'estimateBridgeTime': {
      const estimate = await ferryClient.estimateBridgeTime();
      return { ...estimate, network };
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}
