/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * FraxFerry Client
 *
 * Client for interacting with FraxFerry, Frax's native bridge.
 * FraxFerry uses a "captain" model where batches of transfers
 * are executed by trusted operators.
 */

import { Contract } from 'ethers';
import { FraxClient, TransactionResult } from './fraxClient';
import { getContractAddress } from '../constants/contracts';

// FraxFerry ABI
const FRAXFERRY_ABI = [
  'function FRAX() view returns (address)',
  'function chainid() view returns (uint256)',
  'function targetChainid() view returns (uint256)',
  'function captain() view returns (address)',
  'function firstOfficer() view returns (address)',
  'function fee() view returns (uint256)',
  'function MIN_WAIT_PERIOD_ADD() view returns (uint256)',
  'function MIN_WAIT_PERIOD_EXECUTE() view returns (uint256)',
  'function batches(uint256) view returns (uint64 start, uint64 end, uint64 departureTime, uint64 status, bytes32 hash)',
  'function batchNo() view returns (uint256)',
  'function transactions(uint256) view returns (address user, uint64 timestamp, uint224 amount)',
  'function embark(uint256 amount)',
  'function embarkWithRecipient(uint256 amount, address recipient)',
  'event Embark(address indexed sender, uint256 index, uint256 amount, address indexed recipient)',
];

export interface FerryRoute {
  sourceChain: string;
  sourceChainId: number;
  targetChain: string;
  targetChainId: number;
  ferryAddress: string;
  token: string;
  fee: bigint;
}

export interface FerryBatch {
  batchNo: number;
  start: number;
  end: number;
  departureTime: number;
  status: 'pending' | 'departed' | 'executed' | 'refunded';
  hash: string;
}

export interface FerryStatus {
  ferryAddress: string;
  sourceChain: number;
  targetChain: number;
  captain: string;
  fee: bigint;
  currentBatchNo: number;
}

export class FerryClient {
  private fraxClient: FraxClient;
  private network: string;

  constructor(fraxClient: FraxClient, network: string) {
    this.fraxClient = fraxClient;
    this.network = network;
  }

  private getFerry(ferryAddress: string): Contract {
    return this.fraxClient.getContract(ferryAddress, FRAXFERRY_ABI);
  }

  getDefaultFerryAddress(): string | undefined {
    return getContractAddress(this.network, 'fraxFerry');
  }

  private getChainId(): number {
    const chainIds: Record<string, number> = {
      ethereum: 1, fraxtal: 252, arbitrum: 42161, optimism: 10,
      polygon: 137, base: 8453, bnb: 56, avalanche: 43114,
    };
    return chainIds[this.network] || 1;
  }

  getSupportedRoutes(): FerryRoute[] {
    const routes: FerryRoute[] = [];
    const ferryAddress = this.getDefaultFerryAddress();
    if (!ferryAddress) return routes;

    const knownRoutes: Record<string, { targetChain: string; targetChainId: number }[]> = {
      ethereum: [
        { targetChain: 'fraxtal', targetChainId: 252 },
        { targetChain: 'arbitrum', targetChainId: 42161 },
        { targetChain: 'optimism', targetChainId: 10 },
      ],
      fraxtal: [{ targetChain: 'ethereum', targetChainId: 1 }],
      arbitrum: [{ targetChain: 'ethereum', targetChainId: 1 }],
      optimism: [{ targetChain: 'ethereum', targetChainId: 1 }],
    };

    const networkRoutes = knownRoutes[this.network] || [];
    const fraxAddress = getContractAddress(this.network, 'frax');

    for (const route of networkRoutes) {
      routes.push({
        sourceChain: this.network,
        sourceChainId: this.getChainId(),
        targetChain: route.targetChain,
        targetChainId: route.targetChainId,
        ferryAddress,
        token: fraxAddress || '',
        fee: BigInt(0),
      });
    }
    return routes;
  }

  async getFerryStatus(ferryAddress?: string): Promise<FerryStatus> {
    const address = ferryAddress || this.getDefaultFerryAddress();
    if (!address) throw new Error(`No ferry address available for ${this.network}`);

    const ferry = this.getFerry(address);
    const [sourceChain, targetChain, captain, fee, batchNo] = await Promise.all([
      ferry.chainid(), ferry.targetChainid(), ferry.captain(), ferry.fee(), ferry.batchNo(),
    ]);

    return {
      ferryAddress: address,
      sourceChain: Number(sourceChain),
      targetChain: Number(targetChain),
      captain,
      fee,
      currentBatchNo: Number(batchNo),
    };
  }

  async getBatchInfo(batchNo: number, ferryAddress?: string): Promise<FerryBatch> {
    const address = ferryAddress || this.getDefaultFerryAddress();
    if (!address) throw new Error(`No ferry address available for ${this.network}`);

    const ferry = this.getFerry(address);
    const batch = await ferry.batches(batchNo);

    const statusMap: Record<number, FerryBatch['status']> = {
      0: 'pending', 1: 'departed', 2: 'executed', 3: 'refunded',
    };

    return {
      batchNo,
      start: Number(batch.start),
      end: Number(batch.end),
      departureTime: Number(batch.departureTime),
      status: statusMap[Number(batch.status)] || 'pending',
      hash: batch.hash,
    };
  }

  async getBridgeFee(ferryAddress?: string): Promise<bigint> {
    const address = ferryAddress || this.getDefaultFerryAddress();
    if (!address) throw new Error(`No ferry address available for ${this.network}`);
    return this.getFerry(address).fee();
  }

  async embark(
    amount: bigint,
    recipient?: string,
    ferryAddress?: string
  ): Promise<TransactionResult & { transactionIndex?: number }> {
    try {
      const address = ferryAddress || this.getDefaultFerryAddress();
      if (!address) throw new Error(`No ferry address available for ${this.network}`);

      const ferry = this.getFerry(address);
      const tx = recipient && recipient !== this.fraxClient.getAddress()
        ? await ferry.embarkWithRecipient(amount, recipient)
        : await ferry.embark(amount);

      const receipt = await tx.wait();
      let transactionIndex: number | undefined;

      for (const log of receipt.logs) {
        try {
          const parsed = ferry.interface.parseLog(log);
          if (parsed?.name === 'Embark') {
            transactionIndex = Number(parsed.args.index);
            break;
          }
        } catch { continue; }
      }

      return {
        success: true,
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        transactionIndex,
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async estimateBridgeTime(): Promise<{ minMinutes: number; estimatedMinutes: number; maxMinutes: number }> {
    return { minMinutes: 30, estimatedMinutes: 120, maxMinutes: 480 };
  }

  async getCaptainInfo(ferryAddress?: string): Promise<{ captain: string; firstOfficer: string }> {
    const address = ferryAddress || this.getDefaultFerryAddress();
    if (!address) throw new Error(`No ferry address available for ${this.network}`);

    const ferry = this.getFerry(address);
    const [captain, firstOfficer] = await Promise.all([ferry.captain(), ferry.firstOfficer()]);
    return { captain, firstOfficer };
  }
}

export function createFerryClient(fraxClient: FraxClient, network: string): FerryClient {
  return new FerryClient(fraxClient, network);
}
