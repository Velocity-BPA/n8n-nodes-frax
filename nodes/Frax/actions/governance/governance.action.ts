/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Governance Action Handler
 */

import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { FraxClient } from '../../transport/fraxClient';
import { getContractAddress } from '../../constants/contracts';

export async function executeGovernanceAction(
  context: IExecuteFunctions,
  fraxClient: FraxClient,
  network: string,
  operation: string,
  itemIndex: number
): Promise<IDataObject> {
  const governorAddress = getContractAddress(network, 'governor');
  const timelockAddress = getContractAddress(network, 'timelock');

  switch (operation) {
    case 'getProposals': {
      return {
        message: 'Query subgraph for governance proposals',
        governorAddress,
        timelockAddress,
        network,
      };
    }

    case 'getProposalInfo': {
      const proposalId = context.getNodeParameter('proposalId', itemIndex) as string;
      return {
        proposalId,
        message: 'Query governor contract for proposal details',
        governorAddress,
        network,
      };
    }

    case 'getVotingPower': {
      const address = context.getNodeParameter('address', itemIndex, '') as string;
      const targetAddress = address || fraxClient.getAddress();
      const veFxsAddress = getContractAddress(network, 'veFxs');
      if (veFxsAddress) {
        const veFxs = fraxClient.getContract(veFxsAddress, [
          'function balanceOf(address) view returns (uint256)',
          'function totalSupply() view returns (uint256)',
        ]);
        const [balance, totalSupply] = await Promise.all([
          veFxs.balanceOf(targetAddress),
          veFxs.totalSupply(),
        ]);
        const votingPower = totalSupply > 0 ? Number((balance * BigInt(10000)) / totalSupply) / 100 : 0;
        return {
          address: targetAddress,
          veFxsBalance: fraxClient.formatUnits(balance, 18),
          totalVeFxsSupply: fraxClient.formatUnits(totalSupply, 18),
          votingPowerPercent: votingPower.toFixed(4) + '%',
        };
      }
      return { address: targetAddress, message: 'veFXS not available on this network' };
    }

    case 'vote': {
      const proposalId = context.getNodeParameter('proposalId', itemIndex) as string;
      const voteChoice = context.getNodeParameter('voteChoice', itemIndex) as string;
      return {
        message: 'Vote on proposal',
        proposalId,
        voteChoice,
        governorAddress,
        network,
      };
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}
