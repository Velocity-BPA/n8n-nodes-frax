/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * frxETH Action Handler
 */

import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { FraxClient, FRXETH_MINTER_ABI } from '../../transport/fraxClient';
import { getContractAddress } from '../../constants/contracts';

export async function executeFrxEthAction(
  context: IExecuteFunctions,
  fraxClient: FraxClient,
  network: string,
  operation: string,
  itemIndex: number
): Promise<IDataObject> {
  const frxEthAddress = getContractAddress(network, 'frxEth');
  if (!frxEthAddress) {
    throw new Error(`frxETH not available on ${network}`);
  }

  switch (operation) {
    case 'getBalance': {
      const address = context.getNodeParameter('address', itemIndex, '') as string;
      const targetAddress = address || fraxClient.getAddress();
      const balance = await fraxClient.getTokenBalance(frxEthAddress, targetAddress);
      return {
        address: targetAddress,
        balance: balance.toString(),
        balanceFormatted: fraxClient.formatUnits(balance, 18),
        token: 'frxETH',
        network,
      };
    }

    case 'mint': {
      const minterAddress = getContractAddress(network, 'frxEthMinter');
      if (!minterAddress) {
        throw new Error(`frxETH Minter not available on ${network}`);
      }

      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const minter = fraxClient.getContract(minterAddress, FRXETH_MINTER_ABI);

      const tx = await minter.submit({ value: amountWei });
      const receipt = await tx.wait();

      return {
        success: true,
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        ethDeposited: amount,
        frxEthReceived: amount, // 1:1 minting
        token: 'frxETH',
      };
    }

    case 'transfer': {
      const toAddress = context.getNodeParameter('toAddress', itemIndex) as string;
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const result = await fraxClient.transferToken(frxEthAddress, toAddress, amountWei);
      return { ...result, token: 'frxETH', to: toAddress, amount };
    }

    case 'getTotalSupply': {
      const tokenInfo = await fraxClient.getTokenInfo(frxEthAddress);
      return {
        totalSupply: tokenInfo.totalSupply.toString(),
        totalSupplyFormatted: fraxClient.formatUnits(tokenInfo.totalSupply, 18),
        name: tokenInfo.name,
        symbol: tokenInfo.symbol,
        network,
      };
    }

    case 'getRate': {
      return {
        token: 'frxETH',
        rate: '1.0',
        description: 'frxETH is minted 1:1 with ETH deposits',
        network,
      };
    }

    case 'getContractAddress': {
      return { token: 'frxETH', address: frxEthAddress, network };
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}
