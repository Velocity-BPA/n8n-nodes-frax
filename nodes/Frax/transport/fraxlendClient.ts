/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Fraxlend Client
 *
 * Client for interacting with Fraxlend lending markets.
 * Handles borrowing, lending, and position management.
 */

import { Contract, ethers } from 'ethers';
import { FraxClient, TransactionResult } from './fraxClient';
import { getFraxlendMarkets, FraxlendMarket } from '../constants/markets';
import {
  calculateHealthFactor,
  calculateLiquidationPrice,
  calculateMaxBorrow,
  calculateCurrentLTV,
  getPositionRiskLevel,
} from '../utils/lendingUtils';

// Fraxlend Pair ABI
const FRAXLEND_PAIR_ABI = [
  // View functions
  'function asset() view returns (address)',
  'function collateralContract() view returns (address)',
  'function currentRateInfo() view returns (uint32 lastBlock, uint32 feeToProtocolRate, uint64 lastTimestamp, uint64 ratePerSec, uint64 fullUtilizationRate)',
  'function exchangeRateInfo() view returns (uint32 lastTimestamp, uint224 exchangeRate)',
  'function maxLTV() view returns (uint256)',
  'function cleanLiquidationFee() view returns (uint256)',
  'function dirtyLiquidationFee() view returns (uint256)',
  'function totalAsset() view returns (uint128 amount, uint128 shares)',
  'function totalBorrow() view returns (uint128 amount, uint128 shares)',
  'function totalCollateral() view returns (uint256)',
  'function userBorrowShares(address) view returns (uint256)',
  'function userCollateralBalance(address) view returns (uint256)',
  'function toBorrowAmount(uint256 _shares, bool _roundUp) view returns (uint256)',
  'function toBorrowShares(uint256 _amount, bool _roundUp) view returns (uint256)',
  'function toAssetAmount(uint256 _shares, bool _roundUp) view returns (uint256)',
  'function toAssetShares(uint256 _amount, bool _roundUp) view returns (uint256)',

  // State-changing functions
  'function addCollateral(uint256 _collateralAmount, address _borrower)',
  'function removeCollateral(uint256 _collateralAmount, address _receiver)',
  'function borrowAsset(uint256 _borrowAmount, uint256 _collateralAmount, address _receiver) returns (uint256 _shares)',
  'function repayAsset(uint256 _shares, address _borrower) returns (uint256 _amountToRepay)',
  'function deposit(uint256 _amount, address _receiver) returns (uint256 _sharesReceived)',
  'function redeem(uint256 _shares, address _receiver, address _owner) returns (uint256 _amountToReturn)',
  'function liquidate(uint256 _sharesToLiquidate, uint256 _deadline, address _borrower) returns (uint256 _collateralForLiquidator)',

  // Events
  'event AddCollateral(address indexed sender, address indexed borrower, uint256 collateralAmount)',
  'event RemoveCollateral(address indexed sender, uint256 collateralAmount, address indexed receiver, address indexed borrower)',
  'event BorrowAsset(address indexed _borrower, address indexed _receiver, uint256 _borrowAmount, uint256 _sharesAdded)',
  'event RepayAsset(address indexed payer, address indexed borrower, uint256 amountToRepay, uint256 shares)',
  'event Liquidate(address indexed _borrower, uint256 _collateralForLiquidator, uint256 _sharesToLiquidate, uint256 _amountLiquidatorToRepay, uint256 _sharesToAdjust, uint256 _amountToAdjust)',
];

// Oracle ABI for price feeds
const ORACLE_ABI = [
  'function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)',
  'function decimals() view returns (uint8)',
];

export interface MarketInfo {
  address: string;
  name: string;
  collateralToken: string;
  borrowToken: string;
  totalSupplied: bigint;
  totalBorrowed: bigint;
  utilization: number;
  borrowRate: number;
  supplyRate: number;
  maxLTV: number;
  liquidationFee: number;
}

export interface UserPosition {
  market: string;
  collateralAmount: bigint;
  collateralValue: bigint;
  borrowShares: bigint;
  borrowAmount: bigint;
  borrowValue: bigint;
  healthFactor: bigint;
  liquidationPrice: bigint;
  currentLTV: number;
  maxBorrowable: bigint;
  riskLevel: 'safe' | 'warning' | 'danger' | 'liquidatable';
}

export class FraxlendClient {
  private fraxClient: FraxClient;
  private network: string;

  constructor(fraxClient: FraxClient, network: string) {
    this.fraxClient = fraxClient;
    this.network = network;
  }

  /**
   * Get Fraxlend pair contract
   */
  private getPairContract(pairAddress: string): Contract {
    return this.fraxClient.getContract(pairAddress, FRAXLEND_PAIR_ABI);
  }

  /**
   * Get oracle contract
   */
  private getOracleContract(oracleAddress: string): Contract {
    return this.fraxClient.getContract(oracleAddress, ORACLE_ABI);
  }

  /**
   * Get all available markets
   */
  getAvailableMarkets(): FraxlendMarket[] {
    return getFraxlendMarkets(this.network);
  }

  /**
   * Get market info
   */
  async getMarketInfo(pairAddress: string): Promise<MarketInfo> {
    const pair = this.getPairContract(pairAddress);
    const marketConfig = getFraxlendMarkets(this.network).find(
      (m) => m.address.toLowerCase() === pairAddress.toLowerCase()
    );

    const [
      asset,
      collateralContract,
      rateInfo,
      totalAsset,
      totalBorrow,
      maxLTV,
      liquidationFee,
    ] = await Promise.all([
      pair.asset(),
      pair.collateralContract(),
      pair.currentRateInfo(),
      pair.totalAsset(),
      pair.totalBorrow(),
      pair.maxLTV(),
      pair.cleanLiquidationFee(),
    ]);

    const totalSupplied = totalAsset.amount;
    const totalBorrowed = totalBorrow.amount;
    const utilization =
      totalSupplied > 0
        ? Number((totalBorrowed * BigInt(10000)) / totalSupplied)
        : 0;

    // Calculate APR from rate per second
    const ratePerSec = rateInfo.ratePerSec;
    const borrowRate = Number((ratePerSec * BigInt(31536000) * BigInt(10000)) / BigInt(1e18));

    // Supply rate = borrow rate * utilization * (1 - protocol fee)
    const protocolFee = rateInfo.feeToProtocolRate;
    const supplyRate = Math.floor(
      (borrowRate * utilization * (10000 - Number(protocolFee))) / (10000 * 10000)
    );

    return {
      address: pairAddress,
      name: marketConfig?.name || 'Unknown Market',
      collateralToken: collateralContract,
      borrowToken: asset,
      totalSupplied,
      totalBorrowed,
      utilization,
      borrowRate,
      supplyRate,
      maxLTV: Number(maxLTV),
      liquidationFee: Number(liquidationFee),
    };
  }

  /**
   * Get user position in a market
   */
  async getUserPosition(pairAddress: string, userAddress?: string): Promise<UserPosition> {
    const address = userAddress || this.fraxClient.getAddress();
    const pair = this.getPairContract(pairAddress);
    const marketConfig = getFraxlendMarkets(this.network).find(
      (m) => m.address.toLowerCase() === pairAddress.toLowerCase()
    );

    const [collateralBalance, borrowShares, maxLTV, exchangeRateInfo] = await Promise.all([
      pair.userCollateralBalance(address),
      pair.userBorrowShares(address),
      pair.maxLTV(),
      pair.exchangeRateInfo(),
    ]);

    // Convert borrow shares to amount
    const borrowAmount = borrowShares > 0 ? await pair.toBorrowAmount(borrowShares, true) : BigInt(0);

    // Get collateral price from oracle
    let collateralPrice = BigInt(1e18); // Default 1:1 if oracle unavailable
    if (marketConfig?.oracleAddress) {
      try {
        const oracle = this.getOracleContract(marketConfig.oracleAddress);
        const [, answer] = await oracle.latestRoundData();
        const decimals = await oracle.decimals();
        collateralPrice = (BigInt(answer) * BigInt(1e18)) / BigInt(10 ** Number(decimals));
      } catch {
        // Use default price if oracle fails
      }
    }

    // Calculate values
    const collateralValue = (collateralBalance * collateralPrice) / BigInt(1e18);
    const borrowValue = borrowAmount; // FRAX is 1:1 with USD

    // Calculate health factor
    const healthFactor = calculateHealthFactor(collateralValue, borrowValue, Number(maxLTV));

    // Calculate liquidation price
    const liquidationPrice = calculateLiquidationPrice(
      collateralBalance,
      borrowAmount,
      Number(maxLTV)
    );

    // Calculate current LTV
    const currentLTV = calculateCurrentLTV(collateralValue, borrowValue);

    // Calculate max borrowable
    const maxBorrowable = calculateMaxBorrow(collateralValue, borrowAmount, Number(maxLTV));

    // Get risk level
    const riskLevel = getPositionRiskLevel(healthFactor);

    return {
      market: pairAddress,
      collateralAmount: collateralBalance,
      collateralValue,
      borrowShares,
      borrowAmount,
      borrowValue,
      healthFactor,
      liquidationPrice,
      currentLTV,
      maxBorrowable,
      riskLevel,
    };
  }

  /**
   * Deposit collateral
   */
  async depositCollateral(
    pairAddress: string,
    amount: bigint,
    borrower?: string
  ): Promise<TransactionResult> {
    try {
      const pair = this.getPairContract(pairAddress);
      const borrowerAddress = borrower || this.fraxClient.getAddress();
      const tx = await pair.addCollateral(amount, borrowerAddress);
      const receipt = await tx.wait();

      return {
        success: true,
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Withdraw collateral
   */
  async withdrawCollateral(
    pairAddress: string,
    amount: bigint,
    receiver?: string
  ): Promise<TransactionResult> {
    try {
      const pair = this.getPairContract(pairAddress);
      const receiverAddress = receiver || this.fraxClient.getAddress();
      const tx = await pair.removeCollateral(amount, receiverAddress);
      const receipt = await tx.wait();

      return {
        success: true,
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Borrow FRAX
   */
  async borrow(
    pairAddress: string,
    borrowAmount: bigint,
    collateralAmount: bigint = BigInt(0),
    receiver?: string
  ): Promise<TransactionResult> {
    try {
      const pair = this.getPairContract(pairAddress);
      const receiverAddress = receiver || this.fraxClient.getAddress();
      const tx = await pair.borrowAsset(borrowAmount, collateralAmount, receiverAddress);
      const receipt = await tx.wait();

      return {
        success: true,
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Repay borrowed FRAX
   */
  async repay(
    pairAddress: string,
    shares: bigint,
    borrower?: string
  ): Promise<TransactionResult> {
    try {
      const pair = this.getPairContract(pairAddress);
      const borrowerAddress = borrower || this.fraxClient.getAddress();
      const tx = await pair.repayAsset(shares, borrowerAddress);
      const receipt = await tx.wait();

      return {
        success: true,
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Lend FRAX to market
   */
  async lend(
    pairAddress: string,
    amount: bigint,
    receiver?: string
  ): Promise<TransactionResult> {
    try {
      const pair = this.getPairContract(pairAddress);
      const receiverAddress = receiver || this.fraxClient.getAddress();
      const tx = await pair.deposit(amount, receiverAddress);
      const receipt = await tx.wait();

      return {
        success: true,
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Redeem lent FRAX
   */
  async redeemLent(
    pairAddress: string,
    shares: bigint,
    receiver?: string,
    owner?: string
  ): Promise<TransactionResult> {
    try {
      const pair = this.getPairContract(pairAddress);
      const receiverAddress = receiver || this.fraxClient.getAddress();
      const ownerAddress = owner || this.fraxClient.getAddress();
      const tx = await pair.redeem(shares, receiverAddress, ownerAddress);
      const receipt = await tx.wait();

      return {
        success: true,
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get current interest rates
   */
  async getInterestRates(pairAddress: string): Promise<{
    borrowApr: number;
    supplyApr: number;
    utilization: number;
  }> {
    const marketInfo = await this.getMarketInfo(pairAddress);
    return {
      borrowApr: marketInfo.borrowRate / 100, // Convert from bps to %
      supplyApr: marketInfo.supplyRate / 100,
      utilization: marketInfo.utilization / 100,
    };
  }
}

/**
 * Create Fraxlend client
 */
export function createFraxlendClient(fraxClient: FraxClient, network: string): FraxlendClient {
  return new FraxlendClient(fraxClient, network);
}
