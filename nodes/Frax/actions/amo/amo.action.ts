/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * AMO Action Handler
 */

import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { FraxClient } from '../../transport/fraxClient';
import { getAmos, getAmoByAddress } from '../../constants/amos';

export async function executeAmoAction(
  context: IExecuteFunctions,
  fraxClient: FraxClient,
  network: string,
  operation: string,
  itemIndex: number
): Promise<IDataObject> {
  switch (operation) {
    case 'getAmoList': {
      const amos = getAmos(network);
      return {
        amos: amos.map(a => ({
          name: a.name,
          address: a.address,
          protocol: a.protocol,
          type: a.type,
          isActive: a.isActive,
        })),
        count: amos.length,
        network,
      };
    }

    case 'getAmoInfo': {
      const amoAddress = context.getNodeParameter('amoAddress', itemIndex) as string;
      const amoInfo = getAmoByAddress(network, amoAddress);
      return { ...amoInfo, network };
    }

    case 'getAmoTvl': {
      const amoAddress = context.getNodeParameter('amoAddress', itemIndex) as string;
      const amoInfo = getAmoByAddress(network, amoAddress);
      return {
        name: amoInfo?.name,
        address: amoAddress,
        tvl: 'Query AMO contract for current TVL',
        network,
      };
    }

    case 'getAmoAllocations': {
      const amoAddress = context.getNodeParameter('amoAddress', itemIndex) as string;
      const amoInfo = getAmoByAddress(network, amoAddress);
      return {
        name: amoInfo?.name,
        address: amoAddress,
        strategies: amoInfo?.strategies,
        network,
      };
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}
