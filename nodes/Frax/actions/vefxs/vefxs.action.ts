/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * veFXS Action Handler
 */

import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { FraxClient, VEFXS_ABI } from '../../transport/fraxClient';
import { getContractAddress } from '../../constants/contracts';
import { calculateVeFxsAmount, MAX_LOCK_DURATION } from '../../utils/veFxsUtils';

const LOCK_DURATIONS: Record<string, number> = {
  '1week': 7 * 24 * 60 * 60,
  '1month': 30 * 24 * 60 * 60,
  '3months': 90 * 24 * 60 * 60,
  '6months': 180 * 24 * 60 * 60,
  '1year': 365 * 24 * 60 * 60,
  '2years': 2 * 365 * 24 * 60 * 60,
  '4years': MAX_LOCK_DURATION,
};

export async function executeVeFxsAction(
  context: IExecuteFunctions,
  fraxClient: FraxClient,
  network: string,
  operation: string,
  itemIndex: number
): Promise<IDataObject> {
  const veFxsAddress = getContractAddress(network, 'veFxs');
  if (!veFxsAddress) {
    throw new Error(`veFXS not available on ${network}`);
  }

  const veFxs = fraxClient.getContract(veFxsAddress, VEFXS_ABI);

  switch (operation) {
    case 'getBalance': {
      const address = context.getNodeParameter('address', itemIndex, '') as string;
      const targetAddress = address || fraxClient.getAddress();
      const balance = await veFxs.balanceOf(targetAddress);
      return {
        address: targetAddress,
        veFxsBalance: balance.toString(),
        veFxsBalanceFormatted: fraxClient.formatUnits(balance, 18),
        token: 'veFXS',
        network,
      };
    }

    case 'lock': {
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const lockDuration = context.getNodeParameter('lockDuration', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const durationSeconds = LOCK_DURATIONS[lockDuration];
      const unlockTime = Math.floor(Date.now() / 1000) + durationSeconds;

      const tx = await veFxs.create_lock(amountWei, unlockTime);
      const receipt = await tx.wait();

      return {
        success: true,
        transactionHash: receipt.hash,
        fxsLocked: amount,
        lockDuration,
        unlockTime,
        estimatedVeFxs: fraxClient.formatUnits(calculateVeFxsAmount(amountWei, durationSeconds), 18),
      };
    }

    case 'increaseLockAmount': {
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const tx = await veFxs.increase_amount(amountWei);
      const receipt = await tx.wait();
      return { success: true, transactionHash: receipt.hash, addedAmount: amount };
    }

    case 'extendLockTime': {
      const lockDuration = context.getNodeParameter('lockDuration', itemIndex) as string;
      const durationSeconds = LOCK_DURATIONS[lockDuration];
      const unlockTime = Math.floor(Date.now() / 1000) + durationSeconds;
      const tx = await veFxs.increase_unlock_time(unlockTime);
      const receipt = await tx.wait();
      return { success: true, transactionHash: receipt.hash, newUnlockTime: unlockTime };
    }

    case 'getLockInfo': {
      const address = context.getNodeParameter('address', itemIndex, '') as string;
      const targetAddress = address || fraxClient.getAddress();
      const locked = await veFxs.locked(targetAddress);
      const balance = await veFxs.balanceOf(targetAddress);
      
      return {
        address: targetAddress,
        lockedAmount: fraxClient.formatUnits(BigInt(locked.amount), 18),
        unlockTime: Number(locked.end),
        unlockDate: new Date(Number(locked.end) * 1000).toISOString(),
        currentVeFxs: fraxClient.formatUnits(balance, 18),
        isExpired: Date.now() / 1000 > Number(locked.end),
      };
    }

    case 'getVotingPower': {
      const address = context.getNodeParameter('address', itemIndex, '') as string;
      const targetAddress = address || fraxClient.getAddress();
      const balance = await veFxs.balanceOf(targetAddress);
      const totalSupply = await veFxs.totalSupply();
      const votingPower = totalSupply > 0 ? Number((balance * BigInt(10000)) / totalSupply) / 100 : 0;
      
      return {
        address: targetAddress,
        veFxsBalance: fraxClient.formatUnits(balance, 18),
        totalSupply: fraxClient.formatUnits(totalSupply, 18),
        votingPowerPercent: votingPower.toFixed(4),
      };
    }

    case 'withdraw': {
      const tx = await veFxs.withdraw();
      const receipt = await tx.wait();
      return { success: true, transactionHash: receipt.hash, operation: 'withdraw' };
    }

    case 'calculateVeFxs': {
      const amount = context.getNodeParameter('amount', itemIndex) as string;
      const lockDuration = context.getNodeParameter('lockDuration', itemIndex) as string;
      const amountWei = fraxClient.parseUnits(amount, 18);
      const durationSeconds = LOCK_DURATIONS[lockDuration];
      const veFxsAmount = calculateVeFxsAmount(amountWei, durationSeconds);
      
      return {
        fxsAmount: amount,
        lockDuration,
        lockDurationSeconds: durationSeconds,
        estimatedVeFxs: fraxClient.formatUnits(veFxsAmount, 18),
        maxMultiplier: (durationSeconds / MAX_LOCK_DURATION).toFixed(4),
      };
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}
