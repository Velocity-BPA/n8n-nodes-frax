/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Analytics Action Handler
 */

import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { FraxClient } from '../../transport/fraxClient';
import { createSubgraphClient } from '../../transport/subgraphClient';
import { getContractAddress } from '../../constants/contracts';

export async function executeAnalyticsAction(
  context: IExecuteFunctions,
  fraxClient: FraxClient,
  network: string,
  operation: string,
  itemIndex: number
): Promise<IDataObject> {
  switch (operation) {
    case 'getProtocolStats': {
      const fraxAddress = getContractAddress(network, 'frax');
      const fxsAddress = getContractAddress(network, 'fxs');
      const sFraxAddress = getContractAddress(network, 'sFrax');

      const stats: IDataObject = { network };

      if (fraxAddress) {
        const fraxInfo = await fraxClient.getTokenInfo(fraxAddress);
        stats.fraxTotalSupply = fraxClient.formatUnits(fraxInfo.totalSupply, 18);
      }

      if (fxsAddress) {
        const fxsInfo = await fraxClient.getTokenInfo(fxsAddress);
        stats.fxsTotalSupply = fraxClient.formatUnits(fxsInfo.totalSupply, 18);
      }

      if (sFraxAddress) {
        const vault = fraxClient.getErc4626Contract(sFraxAddress);
        const totalAssets = await vault.totalAssets();
        stats.sFraxTvl = fraxClient.formatUnits(totalAssets, 18);
      }

      return stats;
    }

    case 'getTvl': {
      const sFraxAddress = getContractAddress(network, 'sFrax');
      const sfrxEthAddress = getContractAddress(network, 'sfrxEth');

      const tvl: IDataObject = { network };

      if (sFraxAddress) {
        const sFrax = fraxClient.getErc4626Contract(sFraxAddress);
        const sFraxAssets = await sFrax.totalAssets();
        tvl.sFraxTvl = fraxClient.formatUnits(sFraxAssets, 18);
      }

      if (sfrxEthAddress) {
        const sfrxEth = fraxClient.getErc4626Contract(sfrxEthAddress);
        const sfrxEthAssets = await sfrxEth.totalAssets();
        tvl.sfrxEthTvl = fraxClient.formatUnits(sfrxEthAssets, 18);
      }

      return tvl;
    }

    case 'getVolume': {
      return {
        message: 'Query subgraph for trading volume',
        network,
      };
    }

    case 'getUserStats': {
      const address = context.getNodeParameter('address', itemIndex, '') as string;
      const targetAddress = address || fraxClient.getAddress();

      const stats: IDataObject = { address: targetAddress, network };

      const fraxAddress = getContractAddress(network, 'frax');
      const fxsAddress = getContractAddress(network, 'fxs');
      const sFraxAddress = getContractAddress(network, 'sFrax');
      const veFxsAddress = getContractAddress(network, 'veFxs');

      if (fraxAddress) {
        const balance = await fraxClient.getTokenBalance(fraxAddress, targetAddress);
        stats.fraxBalance = fraxClient.formatUnits(balance, 18);
      }

      if (fxsAddress) {
        const balance = await fraxClient.getTokenBalance(fxsAddress, targetAddress);
        stats.fxsBalance = fraxClient.formatUnits(balance, 18);
      }

      if (sFraxAddress) {
        const balance = await fraxClient.getTokenBalance(sFraxAddress, targetAddress);
        stats.sFraxBalance = fraxClient.formatUnits(balance, 18);
      }

      if (veFxsAddress) {
        const veFxs = fraxClient.getContract(veFxsAddress, ['function balanceOf(address) view returns (uint256)']);
        const balance = await veFxs.balanceOf(targetAddress);
        stats.veFxsBalance = fraxClient.formatUnits(balance, 18);
      }

      return stats;
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}
