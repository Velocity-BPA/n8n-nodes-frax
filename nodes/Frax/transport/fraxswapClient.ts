/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Fraxswap Client
 *
 * Client for interacting with Fraxswap DEX including:
 * - Spot swaps
 * - TWAMM (Time-Weighted Average Market Maker) orders
 * - Liquidity provision
 */

import { Contract, ethers } from 'ethers';
import { FraxClient, TransactionResult } from './fraxClient';
import { getContractAddress } from '../constants/contracts';
import { calculateTwammOrderParams, calculateOrderProgress } from '../utils/twammUtils';

// Fraxswap Router ABI
const FRAXSWAP_ROUTER_ABI = [
  'function factory() view returns (address)',
  'function WETH() view returns (address)',
  'function swapExactTokensForTokens(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline) returns (uint[] memory amounts)',
  'function swapTokensForExactTokens(uint amountOut, uint amountInMax, address[] calldata path, address to, uint deadline) returns (uint[] memory amounts)',
  'function swapExactETHForTokens(uint amountOutMin, address[] calldata path, address to, uint deadline) payable returns (uint[] memory amounts)',
  'function swapTokensForExactETH(uint amountOut, uint amountInMax, address[] calldata path, address to, uint deadline) returns (uint[] memory amounts)',
  'function swapExactTokensForETH(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline) returns (uint[] memory amounts)',
  'function swapETHForExactTokens(uint amountOut, address[] calldata path, address to, uint deadline) payable returns (uint[] memory amounts)',
  'function addLiquidity(address tokenA, address tokenB, uint amountADesired, uint amountBDesired, uint amountAMin, uint amountBMin, address to, uint deadline) returns (uint amountA, uint amountB, uint liquidity)',
  'function addLiquidityETH(address token, uint amountTokenDesired, uint amountTokenMin, uint amountETHMin, address to, uint deadline) payable returns (uint amountToken, uint amountETH, uint liquidity)',
  'function removeLiquidity(address tokenA, address tokenB, uint liquidity, uint amountAMin, uint amountBMin, address to, uint deadline) returns (uint amountA, uint amountB)',
  'function removeLiquidityETH(address token, uint liquidity, uint amountTokenMin, uint amountETHMin, address to, uint deadline) returns (uint amountToken, uint amountETH)',
  'function quote(uint amountA, uint reserveA, uint reserveB) pure returns (uint amountB)',
  'function getAmountOut(uint amountIn, uint reserveIn, uint reserveOut) pure returns (uint amountOut)',
  'function getAmountIn(uint amountOut, uint reserveIn, uint reserveOut) pure returns (uint amountIn)',
  'function getAmountsOut(uint amountIn, address[] calldata path) view returns (uint[] memory amounts)',
  'function getAmountsIn(uint amountOut, address[] calldata path) view returns (uint[] memory amounts)',
];

// Fraxswap Pair ABI (with TWAMM)
const FRAXSWAP_PAIR_ABI = [
  'function token0() view returns (address)',
  'function token1() view returns (address)',
  'function getReserves() view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)',
  'function price0CumulativeLast() view returns (uint)',
  'function price1CumulativeLast() view returns (uint)',
  'function kLast() view returns (uint)',
  'function totalSupply() view returns (uint)',
  'function balanceOf(address owner) view returns (uint)',
  'function getTwammReserves() view returns (uint112 _reserve0, uint112 _reserve1, uint32 _blockTimestampLast, uint112 _twammReserve0, uint112 _twammReserve1, uint256 _fee)',
  'function getTwammState() view returns (uint256 token0Rate, uint256 token1Rate, uint256 lastVirtualOrderTimestamp, uint256 orderTimeInterval, uint256 rewardFactorPool0, uint256 rewardFactorPool1)',
  'function longTermSwapFrom0To1(uint256 amount0In, uint256 numberOfTimeIntervals) returns (uint256 orderId)',
  'function longTermSwapFrom1To0(uint256 amount1In, uint256 numberOfTimeIntervals) returns (uint256 orderId)',
  'function cancelLongTermSwap(uint256 orderId)',
  'function withdrawProceedsFromLongTermSwap(uint256 orderId) returns (bool is_expired, address rewardTkn, uint256 totalReward)',
  'function getOrderIDsForUser(address user) view returns (uint256[] memory)',
  'function getDetailedOrdersForUser(address user, uint256 offset, uint256 limit) view returns (tuple(uint256 id, uint256 creationTimestamp, uint256 expirationTimestamp, uint256 saleRate, address owner, address sellTokenAddr, address buyTokenAddr)[] memory)',
  'event LongTermSwap0To1(address indexed addr, uint256 orderId, uint256 amount0In, uint256 numberOfTimeIntervals)',
  'event LongTermSwap1To0(address indexed addr, uint256 orderId, uint256 amount1In, uint256 numberOfTimeIntervals)',
  'event CancelLongTermOrder(address indexed addr, uint256 orderId, address sellToken, uint256 unsoldAmount, address buyToken, uint256 purchasedAmount)',
  'event WithdrawProceedsFromLongTermOrder(address indexed addr, uint256 orderId, address indexed proceedToken, uint256 proceeds, bool orderExpired)',
];

// Factory ABI
const FRAXSWAP_FACTORY_ABI = [
  'function getPair(address tokenA, address tokenB) view returns (address pair)',
  'function allPairs(uint) view returns (address pair)',
  'function allPairsLength() view returns (uint)',
  'function feeTo() view returns (address)',
  'function feeToSetter() view returns (address)',
];

export interface PoolInfo {
  pairAddress: string;
  token0: string;
  token1: string;
  reserve0: bigint;
  reserve1: bigint;
  twammReserve0: bigint;
  twammReserve1: bigint;
  totalSupply: bigint;
  fee: number;
}

export interface SwapQuote {
  amountIn: bigint;
  amountOut: bigint;
  priceImpact: number;
  path: string[];
  fee: bigint;
}

export interface TwammOrder {
  id: string;
  owner: string;
  sellToken: string;
  buyToken: string;
  saleRate: bigint;
  creationTimestamp: number;
  expirationTimestamp: number;
  executed: bigint;
  remaining: bigint;
  progress: number;
}

export class FraxswapClient {
  private fraxClient: FraxClient;
  private network: string;
  private routerAddress: string;
  private factoryAddress: string;

  constructor(fraxClient: FraxClient, network: string) {
    this.fraxClient = fraxClient;
    this.network = network;

    const router = getContractAddress(network, 'fraxswapRouter');
    const factory = getContractAddress(network, 'fraxswapFactory');

    if (!router || !factory) {
      throw new Error(`Fraxswap not available on ${network}`);
    }

    this.routerAddress = router;
    this.factoryAddress = factory;
  }

  /**
   * Get router contract
   */
  private getRouter(): Contract {
    return this.fraxClient.getContract(this.routerAddress, FRAXSWAP_ROUTER_ABI);
  }

  /**
   * Get factory contract
   */
  private getFactory(): Contract {
    return this.fraxClient.getContract(this.factoryAddress, FRAXSWAP_FACTORY_ABI);
  }

  /**
   * Get pair contract
   */
  private getPair(pairAddress: string): Contract {
    return this.fraxClient.getContract(pairAddress, FRAXSWAP_PAIR_ABI);
  }

  /**
   * Get pair address for two tokens
   */
  async getPairAddress(tokenA: string, tokenB: string): Promise<string | null> {
    const factory = this.getFactory();
    const pair = await factory.getPair(tokenA, tokenB);
    return pair === ethers.ZeroAddress ? null : pair;
  }

  /**
   * Get pool info
   */
  async getPoolInfo(pairAddress: string): Promise<PoolInfo> {
    const pair = this.getPair(pairAddress);

    const [token0, token1, reserves, twammReserves, totalSupply] = await Promise.all([
      pair.token0(),
      pair.token1(),
      pair.getReserves(),
      pair.getTwammReserves(),
      pair.totalSupply(),
    ]);

    return {
      pairAddress,
      token0,
      token1,
      reserve0: reserves.reserve0,
      reserve1: reserves.reserve1,
      twammReserve0: twammReserves._twammReserve0,
      twammReserve1: twammReserves._twammReserve1,
      totalSupply,
      fee: Number(twammReserves._fee) / 10000, // Convert from bps
    };
  }

  /**
   * Get swap quote
   */
  async getSwapQuote(
    tokenIn: string,
    tokenOut: string,
    amountIn: bigint
  ): Promise<SwapQuote> {
    const router = this.getRouter();
    const path = [tokenIn, tokenOut];

    const amounts = await router.getAmountsOut(amountIn, path);
    const amountOut = amounts[amounts.length - 1];

    // Calculate price impact
    const pairAddress = await this.getPairAddress(tokenIn, tokenOut);
    let priceImpact = 0;
    if (pairAddress) {
      const poolInfo = await this.getPoolInfo(pairAddress);
      const isToken0 = tokenIn.toLowerCase() < tokenOut.toLowerCase();
      const reserveIn = isToken0 ? poolInfo.reserve0 : poolInfo.reserve1;
      const reserveOut = isToken0 ? poolInfo.reserve1 : poolInfo.reserve0;

      // Price impact = (amountIn / reserveIn) * 100
      priceImpact = Number((amountIn * BigInt(10000)) / reserveIn) / 100;
    }

    // Fee calculation (0.3% default)
    const fee = (amountIn * BigInt(30)) / BigInt(10000);

    return {
      amountIn,
      amountOut,
      priceImpact,
      path,
      fee,
    };
  }

  /**
   * Execute swap
   */
  async swap(
    tokenIn: string,
    tokenOut: string,
    amountIn: bigint,
    minAmountOut: bigint,
    deadline?: number
  ): Promise<TransactionResult> {
    try {
      const router = this.getRouter();
      const path = [tokenIn, tokenOut];
      const recipient = this.fraxClient.getAddress();
      const txDeadline = deadline || Math.floor(Date.now() / 1000) + 1800; // 30 min default

      const tx = await router.swapExactTokensForTokens(
        amountIn,
        minAmountOut,
        path,
        recipient,
        txDeadline
      );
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
   * Create TWAMM order (long-term swap)
   */
  async createTwammOrder(
    pairAddress: string,
    tokenIn: string,
    amountIn: bigint,
    numberOfIntervals: number
  ): Promise<TransactionResult & { orderId?: string }> {
    try {
      const pair = this.getPair(pairAddress);
      const token0 = await pair.token0();
      const isToken0 = tokenIn.toLowerCase() === token0.toLowerCase();

      let tx;
      if (isToken0) {
        tx = await pair.longTermSwapFrom0To1(amountIn, numberOfIntervals);
      } else {
        tx = await pair.longTermSwapFrom1To0(amountIn, numberOfIntervals);
      }

      const receipt = await tx.wait();

      // Extract order ID from events
      let orderId: string | undefined;
      for (const log of receipt.logs) {
        try {
          const parsed = pair.interface.parseLog(log);
          if (parsed?.name === 'LongTermSwap0To1' || parsed?.name === 'LongTermSwap1To0') {
            orderId = parsed.args.orderId.toString();
            break;
          }
        } catch {
          continue;
        }
      }

      return {
        success: true,
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        orderId,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Cancel TWAMM order
   */
  async cancelTwammOrder(
    pairAddress: string,
    orderId: string
  ): Promise<TransactionResult> {
    try {
      const pair = this.getPair(pairAddress);
      const tx = await pair.cancelLongTermSwap(orderId);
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
   * Withdraw proceeds from TWAMM order
   */
  async withdrawTwammProceeds(
    pairAddress: string,
    orderId: string
  ): Promise<TransactionResult & { proceeds?: string }> {
    try {
      const pair = this.getPair(pairAddress);
      const tx = await pair.withdrawProceedsFromLongTermSwap(orderId);
      const receipt = await tx.wait();

      // Extract proceeds from events
      let proceeds: string | undefined;
      for (const log of receipt.logs) {
        try {
          const parsed = pair.interface.parseLog(log);
          if (parsed?.name === 'WithdrawProceedsFromLongTermOrder') {
            proceeds = parsed.args.proceeds.toString();
            break;
          }
        } catch {
          continue;
        }
      }

      return {
        success: true,
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        proceeds,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get user's TWAMM orders
   */
  async getUserTwammOrders(
    pairAddress: string,
    userAddress?: string
  ): Promise<TwammOrder[]> {
    const pair = this.getPair(pairAddress);
    const address = userAddress || this.fraxClient.getAddress();

    const orders = await pair.getDetailedOrdersForUser(address, 0, 100);

    return orders.map((order: any) => {
      const progress = calculateOrderProgress(
        order.saleRate * BigInt(order.expirationTimestamp - order.creationTimestamp),
        order.creationTimestamp,
        order.expirationTimestamp
      );

      return {
        id: order.id.toString(),
        owner: order.owner,
        sellToken: order.sellTokenAddr,
        buyToken: order.buyTokenAddr,
        saleRate: order.saleRate,
        creationTimestamp: Number(order.creationTimestamp),
        expirationTimestamp: Number(order.expirationTimestamp),
        executed: progress.executedAmount,
        remaining: progress.remainingAmount,
        progress: progress.progressPercent,
      };
    });
  }

  /**
   * Add liquidity to pool
   */
  async addLiquidity(
    tokenA: string,
    tokenB: string,
    amountADesired: bigint,
    amountBDesired: bigint,
    amountAMin: bigint,
    amountBMin: bigint,
    deadline?: number
  ): Promise<TransactionResult> {
    try {
      const router = this.getRouter();
      const recipient = this.fraxClient.getAddress();
      const txDeadline = deadline || Math.floor(Date.now() / 1000) + 1800;

      const tx = await router.addLiquidity(
        tokenA,
        tokenB,
        amountADesired,
        amountBDesired,
        amountAMin,
        amountBMin,
        recipient,
        txDeadline
      );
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
   * Remove liquidity from pool
   */
  async removeLiquidity(
    tokenA: string,
    tokenB: string,
    liquidity: bigint,
    amountAMin: bigint,
    amountBMin: bigint,
    deadline?: number
  ): Promise<TransactionResult> {
    try {
      const router = this.getRouter();
      const recipient = this.fraxClient.getAddress();
      const txDeadline = deadline || Math.floor(Date.now() / 1000) + 1800;

      const tx = await router.removeLiquidity(
        tokenA,
        tokenB,
        liquidity,
        amountAMin,
        amountBMin,
        recipient,
        txDeadline
      );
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
   * Get LP token balance
   */
  async getLpBalance(pairAddress: string, userAddress?: string): Promise<bigint> {
    const pair = this.getPair(pairAddress);
    const address = userAddress || this.fraxClient.getAddress();
    return pair.balanceOf(address);
  }
}

/**
 * Create Fraxswap client
 */
export function createFraxswapClient(fraxClient: FraxClient, network: string): FraxswapClient {
  return new FraxswapClient(fraxClient, network);
}
