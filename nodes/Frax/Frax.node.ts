/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

import type {
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
  IDataObject,
} from 'n8n-workflow';
import { NodeConnectionType } from 'n8n-workflow';

import { createFraxClient, FraxClient } from './transport/fraxClient';
import { createFraxlendClient } from './transport/fraxlendClient';
import { createFraxswapClient } from './transport/fraxswapClient';
import { createFerryClient } from './transport/ferryClient';
import { getContractAddress } from './constants/contracts';
import { getNetworkConfig } from './constants/networks';

// Import action handlers
import { executeFraxAction } from './actions/frax/frax.action';
import { executeFrxUsdAction } from './actions/frxusd/frxusd.action';
import { executeSfraxAction } from './actions/sfrax/sfrax.action';
import { executeFxsAction } from './actions/fxs/fxs.action';
import { executeVeFxsAction } from './actions/vefxs/vefxs.action';
import { executeFrxEthAction } from './actions/frxeth/frxeth.action';
import { executeSfrxEthAction } from './actions/sfrxeth/sfrxeth.action';
import { executeFraxlendAction } from './actions/fraxlend/fraxlend.action';
import { executeFraxswapAction } from './actions/fraxswap/fraxswap.action';
import { executeFerryAction } from './actions/fraxferry/fraxferry.action';
import { executeGaugeAction } from './actions/gauge/gauge.action';
import { executeAmoAction } from './actions/amo/amo.action';
import { executeGovernanceAction } from './actions/governance/governance.action';
import { executeOracleAction } from './actions/oracle/oracle.action';
import { executeAnalyticsAction } from './actions/analytics/analytics.action';
import { executeUtilityAction } from './actions/utility/utility.action';

// Licensing notice - logged once per node load
let licensingNoticeShown = false;
function showLicensingNotice(): void {
  if (!licensingNoticeShown) {
    console.warn(`[Velocity BPA Licensing Notice]

This n8n node is licensed under the Business Source License 1.1 (BSL 1.1).

Use of this node by for-profit organizations in production environments requires a commercial license from Velocity BPA.

For licensing information, visit https://velobpa.com/licensing or contact licensing@velobpa.com.
`);
    licensingNoticeShown = true;
  }
}

export class Frax implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Frax',
    name: 'frax',
    icon: 'file:frax.svg',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
    description: 'Interact with Frax Finance ecosystem - stablecoins, staking, lending, DEX, and more',
    defaults: {
      name: 'Frax',
    },
    inputs: [NodeConnectionType.Main],
    outputs: [NodeConnectionType.Main],
    credentials: [
      {
        name: 'fraxNetwork',
        required: true,
      },
      {
        name: 'fraxApi',
        required: false,
      },
      {
        name: 'fraxlend',
        required: false,
      },
    ],
    properties: [
      // Resource Selection
      {
        displayName: 'Resource',
        name: 'resource',
        type: 'options',
        noDataExpression: true,
        options: [
          { name: 'FRAX', value: 'frax', description: 'FRAX stablecoin operations' },
          { name: 'frxUSD', value: 'frxusd', description: 'frxUSD (Frax v3) operations' },
          { name: 'sFRAX', value: 'sfrax', description: 'Staked FRAX operations' },
          { name: 'FXS', value: 'fxs', description: 'Frax Share token operations' },
          { name: 'veFXS', value: 'vefxs', description: 'Vote-escrowed FXS operations' },
          { name: 'frxETH', value: 'frxeth', description: 'Frax Ether operations' },
          { name: 'sfrxETH', value: 'sfrxeth', description: 'Staked frxETH operations' },
          { name: 'Fraxlend', value: 'fraxlend', description: 'Lending market operations' },
          { name: 'Fraxswap', value: 'fraxswap', description: 'DEX and TWAMM operations' },
          { name: 'FraxFerry', value: 'fraxferry', description: 'Cross-chain bridge operations' },
          { name: 'Gauge', value: 'gauge', description: 'Liquidity mining operations' },
          { name: 'AMO', value: 'amo', description: 'Algorithmic Market Operations' },
          { name: 'Governance', value: 'governance', description: 'Protocol governance' },
          { name: 'Oracle', value: 'oracle', description: 'Price feed operations' },
          { name: 'Analytics', value: 'analytics', description: 'Protocol analytics' },
          { name: 'Utility', value: 'utility', description: 'Helper utilities' },
        ],
        default: 'frax',
      },

      // FRAX Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['frax'] } },
        options: [
          { name: 'Get Balance', value: 'getBalance', description: 'Get FRAX balance', action: 'Get FRAX balance' },
          { name: 'Transfer', value: 'transfer', description: 'Transfer FRAX', action: 'Transfer FRAX' },
          { name: 'Approve', value: 'approve', description: 'Approve FRAX spending', action: 'Approve FRAX spending' },
          { name: 'Get Allowance', value: 'getAllowance', description: 'Get FRAX allowance', action: 'Get FRAX allowance' },
          { name: 'Get Total Supply', value: 'getTotalSupply', description: 'Get FRAX total supply', action: 'Get FRAX total supply' },
          { name: 'Get Price', value: 'getPrice', description: 'Get FRAX price', action: 'Get FRAX price' },
          { name: 'Get Contract Address', value: 'getContractAddress', description: 'Get FRAX contract address', action: 'Get FRAX contract address' },
        ],
        default: 'getBalance',
      },

      // frxUSD Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['frxusd'] } },
        options: [
          { name: 'Get Balance', value: 'getBalance', description: 'Get frxUSD balance', action: 'Get frxUSD balance' },
          { name: 'Transfer', value: 'transfer', description: 'Transfer frxUSD', action: 'Transfer frxUSD' },
          { name: 'Approve', value: 'approve', description: 'Approve frxUSD spending', action: 'Approve frxUSD spending' },
          { name: 'Get Total Supply', value: 'getTotalSupply', description: 'Get frxUSD total supply', action: 'Get frxUSD total supply' },
          { name: 'Get Contract Address', value: 'getContractAddress', description: 'Get frxUSD contract address', action: 'Get frxUSD contract address' },
        ],
        default: 'getBalance',
      },

      // sFRAX Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['sfrax'] } },
        options: [
          { name: 'Get Balance', value: 'getBalance', description: 'Get sFRAX balance', action: 'Get sFRAX balance' },
          { name: 'Stake FRAX', value: 'stake', description: 'Stake FRAX to mint sFRAX', action: 'Stake FRAX' },
          { name: 'Unstake', value: 'unstake', description: 'Unstake sFRAX to redeem FRAX', action: 'Unstake sFRAX' },
          { name: 'Get Exchange Rate', value: 'getExchangeRate', description: 'Get sFRAX/FRAX exchange rate', action: 'Get exchange rate' },
          { name: 'Get APY', value: 'getApy', description: 'Get sFRAX APY', action: 'Get sFRAX APY' },
          { name: 'Get Total Assets', value: 'getTotalAssets', description: 'Get total FRAX in vault', action: 'Get total assets' },
          { name: 'Preview Deposit', value: 'previewDeposit', description: 'Preview deposit result', action: 'Preview deposit' },
          { name: 'Preview Withdraw', value: 'previewWithdraw', description: 'Preview withdrawal result', action: 'Preview withdraw' },
        ],
        default: 'getBalance',
      },

      // FXS Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['fxs'] } },
        options: [
          { name: 'Get Balance', value: 'getBalance', description: 'Get FXS balance', action: 'Get FXS balance' },
          { name: 'Transfer', value: 'transfer', description: 'Transfer FXS', action: 'Transfer FXS' },
          { name: 'Approve', value: 'approve', description: 'Approve FXS spending', action: 'Approve FXS spending' },
          { name: 'Get Total Supply', value: 'getTotalSupply', description: 'Get FXS total supply', action: 'Get FXS total supply' },
          { name: 'Get Price', value: 'getPrice', description: 'Get FXS price', action: 'Get FXS price' },
          { name: 'Get Contract Address', value: 'getContractAddress', description: 'Get FXS contract address', action: 'Get FXS contract address' },
        ],
        default: 'getBalance',
      },

      // veFXS Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['vefxs'] } },
        options: [
          { name: 'Get Balance', value: 'getBalance', description: 'Get veFXS balance', action: 'Get veFXS balance' },
          { name: 'Lock FXS', value: 'lock', description: 'Lock FXS to create veFXS', action: 'Lock FXS' },
          { name: 'Increase Lock Amount', value: 'increaseLockAmount', description: 'Add more FXS to lock', action: 'Increase lock amount' },
          { name: 'Extend Lock Time', value: 'extendLockTime', description: 'Extend lock duration', action: 'Extend lock time' },
          { name: 'Get Lock Info', value: 'getLockInfo', description: 'Get lock details', action: 'Get lock info' },
          { name: 'Get Voting Power', value: 'getVotingPower', description: 'Get voting power', action: 'Get voting power' },
          { name: 'Withdraw', value: 'withdraw', description: 'Withdraw expired lock', action: 'Withdraw veFXS' },
          { name: 'Calculate veFXS', value: 'calculateVeFxs', description: 'Calculate veFXS for lock', action: 'Calculate veFXS' },
        ],
        default: 'getBalance',
      },

      // frxETH Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['frxeth'] } },
        options: [
          { name: 'Get Balance', value: 'getBalance', description: 'Get frxETH balance', action: 'Get frxETH balance' },
          { name: 'Mint frxETH', value: 'mint', description: 'Mint frxETH with ETH', action: 'Mint frxETH' },
          { name: 'Transfer', value: 'transfer', description: 'Transfer frxETH', action: 'Transfer frxETH' },
          { name: 'Get Total Supply', value: 'getTotalSupply', description: 'Get frxETH total supply', action: 'Get frxETH total supply' },
          { name: 'Get frxETH/ETH Rate', value: 'getRate', description: 'Get frxETH/ETH rate', action: 'Get frxETH rate' },
          { name: 'Get Contract Address', value: 'getContractAddress', description: 'Get frxETH contract address', action: 'Get frxETH contract address' },
        ],
        default: 'getBalance',
      },

      // sfrxETH Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['sfrxeth'] } },
        options: [
          { name: 'Get Balance', value: 'getBalance', description: 'Get sfrxETH balance', action: 'Get sfrxETH balance' },
          { name: 'Stake frxETH', value: 'stake', description: 'Stake frxETH to mint sfrxETH', action: 'Stake frxETH' },
          { name: 'Unstake', value: 'unstake', description: 'Unstake sfrxETH to redeem frxETH', action: 'Unstake sfrxETH' },
          { name: 'Get Exchange Rate', value: 'getExchangeRate', description: 'Get sfrxETH/frxETH rate', action: 'Get exchange rate' },
          { name: 'Get APY', value: 'getApy', description: 'Get sfrxETH APY', action: 'Get sfrxETH APY' },
          { name: 'Get Total Assets', value: 'getTotalAssets', description: 'Get total frxETH in vault', action: 'Get total assets' },
          { name: 'Preview Deposit', value: 'previewDeposit', description: 'Preview deposit result', action: 'Preview deposit' },
          { name: 'Preview Withdraw', value: 'previewWithdraw', description: 'Preview withdrawal result', action: 'Preview withdraw' },
        ],
        default: 'getBalance',
      },

      // Fraxlend Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['fraxlend'] } },
        options: [
          { name: 'Get Markets', value: 'getMarkets', description: 'Get available markets', action: 'Get Fraxlend markets' },
          { name: 'Get Market Info', value: 'getMarketInfo', description: 'Get market details', action: 'Get market info' },
          { name: 'Get User Position', value: 'getUserPosition', description: 'Get user position', action: 'Get user position' },
          { name: 'Deposit Collateral', value: 'depositCollateral', description: 'Deposit collateral', action: 'Deposit collateral' },
          { name: 'Withdraw Collateral', value: 'withdrawCollateral', description: 'Withdraw collateral', action: 'Withdraw collateral' },
          { name: 'Borrow', value: 'borrow', description: 'Borrow FRAX', action: 'Borrow FRAX' },
          { name: 'Repay', value: 'repay', description: 'Repay borrowed FRAX', action: 'Repay FRAX' },
          { name: 'Get Health Factor', value: 'getHealthFactor', description: 'Get position health', action: 'Get health factor' },
          { name: 'Get Interest Rates', value: 'getInterestRates', description: 'Get market rates', action: 'Get interest rates' },
        ],
        default: 'getMarkets',
      },

      // Fraxswap Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['fraxswap'] } },
        options: [
          { name: 'Get Pools', value: 'getPools', description: 'Get available pools', action: 'Get Fraxswap pools' },
          { name: 'Get Pool Info', value: 'getPoolInfo', description: 'Get pool details', action: 'Get pool info' },
          { name: 'Get Swap Quote', value: 'getSwapQuote', description: 'Get swap quote', action: 'Get swap quote' },
          { name: 'Execute Swap', value: 'swap', description: 'Execute token swap', action: 'Execute swap' },
          { name: 'Add Liquidity', value: 'addLiquidity', description: 'Add liquidity to pool', action: 'Add liquidity' },
          { name: 'Remove Liquidity', value: 'removeLiquidity', description: 'Remove liquidity', action: 'Remove liquidity' },
          { name: 'Create TWAMM Order', value: 'createTwammOrder', description: 'Create long-term order', action: 'Create TWAMM order' },
          { name: 'Cancel TWAMM Order', value: 'cancelTwammOrder', description: 'Cancel TWAMM order', action: 'Cancel TWAMM order' },
          { name: 'Get TWAMM Orders', value: 'getTwammOrders', description: 'Get user TWAMM orders', action: 'Get TWAMM orders' },
        ],
        default: 'getSwapQuote',
      },

      // FraxFerry Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['fraxferry'] } },
        options: [
          { name: 'Get Routes', value: 'getRoutes', description: 'Get supported bridge routes', action: 'Get ferry routes' },
          { name: 'Get Ferry Status', value: 'getFerryStatus', description: 'Get ferry status', action: 'Get ferry status' },
          { name: 'Get Bridge Fee', value: 'getBridgeFee', description: 'Get bridge fee', action: 'Get bridge fee' },
          { name: 'Initiate Bridge', value: 'embark', description: 'Start bridge transfer', action: 'Initiate bridge' },
          { name: 'Get Bridge Status', value: 'getBridgeStatus', description: 'Check bridge status', action: 'Get bridge status' },
          { name: 'Estimate Bridge Time', value: 'estimateBridgeTime', description: 'Estimate transfer time', action: 'Estimate bridge time' },
        ],
        default: 'getRoutes',
      },

      // Gauge Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['gauge'] } },
        options: [
          { name: 'Get Gauges', value: 'getGauges', description: 'Get available gauges', action: 'Get gauges' },
          { name: 'Get Gauge Info', value: 'getGaugeInfo', description: 'Get gauge details', action: 'Get gauge info' },
          { name: 'Get Gauge APY', value: 'getGaugeApy', description: 'Get gauge APY', action: 'Get gauge APY' },
          { name: 'Deposit to Gauge', value: 'deposit', description: 'Deposit LP tokens', action: 'Deposit to gauge' },
          { name: 'Withdraw from Gauge', value: 'withdraw', description: 'Withdraw LP tokens', action: 'Withdraw from gauge' },
          { name: 'Claim Rewards', value: 'claimRewards', description: 'Claim gauge rewards', action: 'Claim rewards' },
          { name: 'Get User Balance', value: 'getUserBalance', description: 'Get staked balance', action: 'Get user balance' },
        ],
        default: 'getGauges',
      },

      // AMO Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['amo'] } },
        options: [
          { name: 'Get AMO List', value: 'getAmoList', description: 'Get all AMOs', action: 'Get AMO list' },
          { name: 'Get AMO Info', value: 'getAmoInfo', description: 'Get AMO details', action: 'Get AMO info' },
          { name: 'Get AMO TVL', value: 'getAmoTvl', description: 'Get AMO TVL', action: 'Get AMO TVL' },
          { name: 'Get AMO Allocations', value: 'getAmoAllocations', description: 'Get allocations', action: 'Get AMO allocations' },
        ],
        default: 'getAmoList',
      },

      // Governance Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['governance'] } },
        options: [
          { name: 'Get Proposals', value: 'getProposals', description: 'Get governance proposals', action: 'Get proposals' },
          { name: 'Get Proposal Info', value: 'getProposalInfo', description: 'Get proposal details', action: 'Get proposal info' },
          { name: 'Get Voting Power', value: 'getVotingPower', description: 'Get voting power', action: 'Get voting power' },
          { name: 'Vote', value: 'vote', description: 'Vote on proposal', action: 'Vote on proposal' },
        ],
        default: 'getProposals',
      },

      // Oracle Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['oracle'] } },
        options: [
          { name: 'Get FRAX Price', value: 'getFraxPrice', description: 'Get FRAX price', action: 'Get FRAX price' },
          { name: 'Get FXS Price', value: 'getFxsPrice', description: 'Get FXS price', action: 'Get FXS price' },
          { name: 'Get frxETH Price', value: 'getFrxEthPrice', description: 'Get frxETH price', action: 'Get frxETH price' },
          { name: 'Get Collateral Prices', value: 'getCollateralPrices', description: 'Get collateral prices', action: 'Get collateral prices' },
        ],
        default: 'getFraxPrice',
      },

      // Analytics Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['analytics'] } },
        options: [
          { name: 'Get Protocol Stats', value: 'getProtocolStats', description: 'Get protocol statistics', action: 'Get protocol stats' },
          { name: 'Get TVL', value: 'getTvl', description: 'Get total value locked', action: 'Get TVL' },
          { name: 'Get Volume', value: 'getVolume', description: 'Get trading volume', action: 'Get volume' },
          { name: 'Get User Stats', value: 'getUserStats', description: 'Get user statistics', action: 'Get user stats' },
        ],
        default: 'getProtocolStats',
      },

      // Utility Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['utility'] } },
        options: [
          { name: 'Convert Units', value: 'convertUnits', description: 'Convert between units', action: 'Convert units' },
          { name: 'Format Amount', value: 'formatAmount', description: 'Format token amount', action: 'Format amount' },
          { name: 'Parse Amount', value: 'parseAmount', description: 'Parse token amount', action: 'Parse amount' },
          { name: 'Validate Address', value: 'validateAddress', description: 'Validate Ethereum address', action: 'Validate address' },
          { name: 'Get Network Status', value: 'getNetworkStatus', description: 'Get network status', action: 'Get network status' },
          { name: 'Get Contract Addresses', value: 'getContractAddresses', description: 'Get all contract addresses', action: 'Get contract addresses' },
          { name: 'Calculate APY', value: 'calculateApy', description: 'Calculate APY from APR', action: 'Calculate APY' },
          { name: 'Get Gas Estimate', value: 'getGasEstimate', description: 'Estimate gas cost', action: 'Get gas estimate' },
        ],
        default: 'convertUnits',
      },

      // Common Parameters
      {
        displayName: 'Address',
        name: 'address',
        type: 'string',
        default: '',
        placeholder: '0x...',
        description: 'Wallet address (leave empty to use connected wallet)',
        displayOptions: {
          show: {
            operation: ['getBalance', 'getAllowance', 'getUserPosition', 'getLockInfo', 'getVotingPower', 'getUserBalance', 'getUserStats'],
          },
        },
      },
      {
        displayName: 'To Address',
        name: 'toAddress',
        type: 'string',
        default: '',
        required: true,
        placeholder: '0x...',
        description: 'Recipient address',
        displayOptions: {
          show: {
            operation: ['transfer'],
          },
        },
      },
      {
        displayName: 'Amount',
        name: 'amount',
        type: 'string',
        default: '',
        required: true,
        placeholder: '100.0',
        description: 'Amount in token units (e.g., 100.0 for 100 tokens)',
        displayOptions: {
          show: {
            operation: ['transfer', 'approve', 'stake', 'unstake', 'lock', 'increaseLockAmount', 'mint', 'depositCollateral', 'withdrawCollateral', 'borrow', 'repay', 'deposit', 'withdraw', 'embark', 'addLiquidity', 'removeLiquidity', 'swap', 'createTwammOrder', 'previewDeposit', 'previewWithdraw', 'parseAmount', 'formatAmount'],
          },
        },
      },
      {
        displayName: 'Spender Address',
        name: 'spenderAddress',
        type: 'string',
        default: '',
        required: true,
        placeholder: '0x...',
        description: 'Address to approve for spending',
        displayOptions: {
          show: {
            operation: ['approve', 'getAllowance'],
          },
        },
      },
      {
        displayName: 'Lock Duration',
        name: 'lockDuration',
        type: 'options',
        default: '1year',
        options: [
          { name: '1 Week', value: '1week' },
          { name: '1 Month', value: '1month' },
          { name: '3 Months', value: '3months' },
          { name: '6 Months', value: '6months' },
          { name: '1 Year', value: '1year' },
          { name: '2 Years', value: '2years' },
          { name: '4 Years (Max)', value: '4years' },
        ],
        description: 'Duration to lock FXS',
        displayOptions: {
          show: {
            operation: ['lock', 'extendLockTime', 'calculateVeFxs'],
          },
        },
      },
      {
        displayName: 'Market Address',
        name: 'marketAddress',
        type: 'string',
        default: '',
        placeholder: '0x...',
        description: 'Fraxlend market address',
        displayOptions: {
          show: {
            resource: ['fraxlend'],
            operation: ['getMarketInfo', 'getUserPosition', 'depositCollateral', 'withdrawCollateral', 'borrow', 'repay', 'getHealthFactor', 'getInterestRates'],
          },
        },
      },
      {
        displayName: 'Pool Address',
        name: 'poolAddress',
        type: 'string',
        default: '',
        placeholder: '0x...',
        description: 'Fraxswap pool address',
        displayOptions: {
          show: {
            resource: ['fraxswap'],
            operation: ['getPoolInfo', 'addLiquidity', 'removeLiquidity', 'createTwammOrder', 'cancelTwammOrder', 'getTwammOrders'],
          },
        },
      },
      {
        displayName: 'Token In',
        name: 'tokenIn',
        type: 'string',
        default: '',
        placeholder: '0x...',
        description: 'Token address to swap from',
        displayOptions: {
          show: {
            operation: ['getSwapQuote', 'swap', 'createTwammOrder'],
          },
        },
      },
      {
        displayName: 'Token Out',
        name: 'tokenOut',
        type: 'string',
        default: '',
        placeholder: '0x...',
        description: 'Token address to swap to',
        displayOptions: {
          show: {
            operation: ['getSwapQuote', 'swap'],
          },
        },
      },
      {
        displayName: 'Slippage (%)',
        name: 'slippage',
        type: 'number',
        default: 0.5,
        description: 'Maximum acceptable slippage percentage',
        displayOptions: {
          show: {
            operation: ['swap', 'addLiquidity', 'removeLiquidity'],
          },
        },
      },
      {
        displayName: 'TWAMM Duration',
        name: 'twammDuration',
        type: 'options',
        default: '24hours',
        options: [
          { name: '1 Hour', value: '1hour' },
          { name: '4 Hours', value: '4hours' },
          { name: '12 Hours', value: '12hours' },
          { name: '24 Hours', value: '24hours' },
          { name: '2 Days', value: '2days' },
          { name: '7 Days', value: '7days' },
        ],
        description: 'Duration for TWAMM order execution',
        displayOptions: {
          show: {
            operation: ['createTwammOrder'],
          },
        },
      },
      {
        displayName: 'Order ID',
        name: 'orderId',
        type: 'string',
        default: '',
        required: true,
        description: 'TWAMM order ID',
        displayOptions: {
          show: {
            operation: ['cancelTwammOrder'],
          },
        },
      },
      {
        displayName: 'Gauge Address',
        name: 'gaugeAddress',
        type: 'string',
        default: '',
        placeholder: '0x...',
        description: 'Gauge contract address',
        displayOptions: {
          show: {
            resource: ['gauge'],
            operation: ['getGaugeInfo', 'getGaugeApy', 'deposit', 'withdraw', 'claimRewards', 'getUserBalance'],
          },
        },
      },
      {
        displayName: 'AMO Address',
        name: 'amoAddress',
        type: 'string',
        default: '',
        placeholder: '0x...',
        description: 'AMO contract address',
        displayOptions: {
          show: {
            resource: ['amo'],
            operation: ['getAmoInfo', 'getAmoTvl', 'getAmoAllocations'],
          },
        },
      },
      {
        displayName: 'Proposal ID',
        name: 'proposalId',
        type: 'string',
        default: '',
        description: 'Governance proposal ID',
        displayOptions: {
          show: {
            operation: ['getProposalInfo', 'vote'],
          },
        },
      },
      {
        displayName: 'Vote',
        name: 'voteChoice',
        type: 'options',
        default: 'for',
        options: [
          { name: 'For', value: 'for' },
          { name: 'Against', value: 'against' },
          { name: 'Abstain', value: 'abstain' },
        ],
        description: 'Vote choice',
        displayOptions: {
          show: {
            operation: ['vote'],
          },
        },
      },
      {
        displayName: 'Recipient Address',
        name: 'recipientAddress',
        type: 'string',
        default: '',
        placeholder: '0x...',
        description: 'Recipient address on destination chain',
        displayOptions: {
          show: {
            operation: ['embark'],
          },
        },
      },
      {
        displayName: 'Batch Number',
        name: 'batchNo',
        type: 'number',
        default: 0,
        description: 'Ferry batch number to check',
        displayOptions: {
          show: {
            operation: ['getBridgeStatus'],
          },
        },
      },
      {
        displayName: 'Decimals',
        name: 'decimals',
        type: 'number',
        default: 18,
        description: 'Token decimals',
        displayOptions: {
          show: {
            operation: ['convertUnits', 'parseAmount', 'formatAmount'],
          },
        },
      },
      {
        displayName: 'Value',
        name: 'value',
        type: 'string',
        default: '',
        description: 'Value to convert or validate',
        displayOptions: {
          show: {
            operation: ['convertUnits', 'validateAddress'],
          },
        },
      },
      {
        displayName: 'APR (%)',
        name: 'apr',
        type: 'number',
        default: 5,
        description: 'Annual Percentage Rate',
        displayOptions: {
          show: {
            operation: ['calculateApy'],
          },
        },
      },
      {
        displayName: 'Compounding Periods',
        name: 'compoundingPeriods',
        type: 'number',
        default: 365,
        description: 'Number of compounding periods per year',
        displayOptions: {
          show: {
            operation: ['calculateApy'],
          },
        },
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const returnData: INodeExecutionData[] = [];

    // Show licensing notice once per node load
    showLicensingNotice();

    // Get credentials
    const credentials = await this.getCredentials('fraxNetwork');
    const network = credentials.network as string;
    const rpcUrl = credentials.rpcUrl as string;
    const privateKey = credentials.privateKey as string;
    const chainId = credentials.chainId as number;

    // Create Frax client
    const fraxClient = createFraxClient({
      network,
      rpcUrl: rpcUrl || undefined,
      privateKey: privateKey || undefined,
      chainId: chainId || undefined,
    });

    for (let i = 0; i < items.length; i++) {
      try {
        const resource = this.getNodeParameter('resource', i) as string;
        const operation = this.getNodeParameter('operation', i) as string;

        let result: IDataObject = {};

        switch (resource) {
          case 'frax':
            result = await executeFraxAction(this, fraxClient, network, operation, i);
            break;
          case 'frxusd':
            result = await executeFrxUsdAction(this, fraxClient, network, operation, i);
            break;
          case 'sfrax':
            result = await executeSfraxAction(this, fraxClient, network, operation, i);
            break;
          case 'fxs':
            result = await executeFxsAction(this, fraxClient, network, operation, i);
            break;
          case 'vefxs':
            result = await executeVeFxsAction(this, fraxClient, network, operation, i);
            break;
          case 'frxeth':
            result = await executeFrxEthAction(this, fraxClient, network, operation, i);
            break;
          case 'sfrxeth':
            result = await executeSfrxEthAction(this, fraxClient, network, operation, i);
            break;
          case 'fraxlend':
            result = await executeFraxlendAction(this, fraxClient, network, operation, i);
            break;
          case 'fraxswap':
            result = await executeFraxswapAction(this, fraxClient, network, operation, i);
            break;
          case 'fraxferry':
            result = await executeFerryAction(this, fraxClient, network, operation, i);
            break;
          case 'gauge':
            result = await executeGaugeAction(this, fraxClient, network, operation, i);
            break;
          case 'amo':
            result = await executeAmoAction(this, fraxClient, network, operation, i);
            break;
          case 'governance':
            result = await executeGovernanceAction(this, fraxClient, network, operation, i);
            break;
          case 'oracle':
            result = await executeOracleAction(this, fraxClient, network, operation, i);
            break;
          case 'analytics':
            result = await executeAnalyticsAction(this, fraxClient, network, operation, i);
            break;
          case 'utility':
            result = await executeUtilityAction(this, fraxClient, network, operation, i);
            break;
          default:
            throw new Error(`Unknown resource: ${resource}`);
        }

        returnData.push({ json: result });
      } catch (error) {
        if (this.continueOnFail()) {
          returnData.push({
            json: {
              error: error instanceof Error ? error.message : 'Unknown error',
            },
          });
          continue;
        }
        throw error;
      }
    }

    return [returnData];
  }
}
