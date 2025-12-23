/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Oracle Action Handler
 */

import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { FraxClient } from '../../transport/fraxClient';
import { getContractAddress } from '../../constants/contracts';

const CHAINLINK_ABI = [
  'function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)',
  'function decimals() view returns (uint8)',
];

export async function executeOracleAction(
  context: IExecuteFunctions,
  fraxClient: FraxClient,
  network: string,
  operation: string,
  _itemIndex: number
): Promise<IDataObject> {
  switch (operation) {
    case 'getFraxPrice': {
      // FRAX is a stablecoin pegged to $1
      return {
        token: 'FRAX',
        price: '1.00',
        currency: 'USD',
        source: 'Stablecoin peg',
        network,
      };
    }

    case 'getFxsPrice': {
      const oracleAddress = getContractAddress(network, 'fxsOracle');
      if (oracleAddress) {
        try {
          const oracle = fraxClient.getContract(oracleAddress, CHAINLINK_ABI);
          const [, answer, , updatedAt] = await oracle.latestRoundData();
          const decimals = await oracle.decimals();
          const price = Number(answer) / Math.pow(10, Number(decimals));
          return {
            token: 'FXS',
            price: price.toFixed(4),
            currency: 'USD',
            updatedAt: new Date(Number(updatedAt) * 1000).toISOString(),
            oracleAddress,
            network,
          };
        } catch {
          return { token: 'FXS', message: 'Oracle query failed', network };
        }
      }
      return { token: 'FXS', message: 'Oracle not available on this network', network };
    }

    case 'getFrxEthPrice': {
      // frxETH is pegged to ETH
      return {
        token: 'frxETH',
        price: 'Pegged to ETH',
        note: 'Query ETH/USD oracle for USD price',
        network,
      };
    }

    case 'getCollateralPrices': {
      return {
        message: 'Query individual collateral oracles',
        supportedCollaterals: ['ETH', 'FXS', 'CRV', 'CVX', 'sfrxETH'],
        network,
      };
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}
