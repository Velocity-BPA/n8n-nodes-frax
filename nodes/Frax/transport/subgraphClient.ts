/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Subgraph Client
 *
 * Client for querying Frax subgraphs using GraphQL.
 * Provides efficient access to indexed blockchain data.
 */

import { GraphQLClient, gql } from 'graphql-request';

// Subgraph endpoints
const SUBGRAPH_ENDPOINTS: Record<string, string> = {
  ethereum: 'https://api.thegraph.com/subgraphs/name/frax-finance/frax',
  fraxtal: 'https://api.frax.com/subgraphs/name/frax-finance/fraxtal',
  arbitrum: 'https://api.thegraph.com/subgraphs/name/frax-finance/frax-arbitrum',
};

export interface SubgraphConfig {
  network: string;
  customEndpoint?: string;
}

export interface TokenTransfer {
  id: string;
  from: string;
  to: string;
  value: string;
  timestamp: number;
  transactionHash: string;
  blockNumber: number;
}

export interface ProtocolStats {
  totalSupply: string;
  totalValueLocked: string;
  holderCount: number;
  transactionCount: number;
}

export interface UserStats {
  address: string;
  fraxBalance: string;
  fxsBalance: string;
  veFxsBalance: string;
  stakedFrax: string;
  transactionCount: number;
}

export class SubgraphClient {
  private client: GraphQLClient;
  private network: string;

  constructor(config: SubgraphConfig) {
    this.network = config.network;
    const endpoint = config.customEndpoint || SUBGRAPH_ENDPOINTS[config.network];

    if (!endpoint) {
      throw new Error(`No subgraph endpoint available for ${config.network}`);
    }

    this.client = new GraphQLClient(endpoint, {
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Query FRAX transfers
   */
  async getFraxTransfers(
    address?: string,
    first: number = 100,
    skip: number = 0
  ): Promise<TokenTransfer[]> {
    const query = gql`
      query GetTransfers($first: Int!, $skip: Int!, $where: Transfer_filter) {
        transfers(
          first: $first
          skip: $skip
          orderBy: timestamp
          orderDirection: desc
          where: $where
        ) {
          id
          from
          to
          value
          timestamp
          transactionHash
          blockNumber
        }
      }
    `;

    const where = address
      ? { or: [{ from: address.toLowerCase() }, { to: address.toLowerCase() }] }
      : {};

    try {
      const data = await this.client.request<{ transfers: TokenTransfer[] }>(query, {
        first,
        skip,
        where,
      });
      return data.transfers;
    } catch (error) {
      console.error('Subgraph query error:', error);
      return [];
    }
  }

  /**
   * Get protocol statistics
   */
  async getProtocolStats(): Promise<ProtocolStats | null> {
    const query = gql`
      query GetProtocolStats {
        protocol(id: "frax") {
          totalSupply
          totalValueLocked
          holderCount
          transactionCount
        }
      }
    `;

    try {
      const data = await this.client.request<{ protocol: ProtocolStats }>(query);
      return data.protocol;
    } catch (error) {
      console.error('Subgraph query error:', error);
      return null;
    }
  }

  /**
   * Get user statistics
   */
  async getUserStats(address: string): Promise<UserStats | null> {
    const query = gql`
      query GetUserStats($address: String!) {
        user(id: $address) {
          address
          fraxBalance
          fxsBalance
          veFxsBalance
          stakedFrax
          transactionCount
        }
      }
    `;

    try {
      const data = await this.client.request<{ user: UserStats }>(query, {
        address: address.toLowerCase(),
      });
      return data.user;
    } catch (error) {
      console.error('Subgraph query error:', error);
      return null;
    }
  }

  /**
   * Get FXS lock history
   */
  async getVeFxsLocks(
    address?: string,
    first: number = 100
  ): Promise<Array<{
    id: string;
    user: string;
    amount: string;
    lockTime: number;
    unlockTime: number;
    transactionHash: string;
  }>> {
    const query = gql`
      query GetVeFxsLocks($first: Int!, $where: VeFxsLock_filter) {
        veFxsLocks(
          first: $first
          orderBy: lockTime
          orderDirection: desc
          where: $where
        ) {
          id
          user
          amount
          lockTime
          unlockTime
          transactionHash
        }
      }
    `;

    const where = address ? { user: address.toLowerCase() } : {};

    try {
      const data = await this.client.request<{ veFxsLocks: any[] }>(query, { first, where });
      return data.veFxsLocks;
    } catch (error) {
      console.error('Subgraph query error:', error);
      return [];
    }
  }

  /**
   * Get Fraxlend market data
   */
  async getFraxlendMarkets(): Promise<Array<{
    id: string;
    name: string;
    totalSupply: string;
    totalBorrow: string;
    utilization: string;
    borrowRate: string;
    supplyRate: string;
  }>> {
    const query = gql`
      query GetFraxlendMarkets {
        fraxlendMarkets(first: 100, orderBy: totalSupply, orderDirection: desc) {
          id
          name
          totalSupply
          totalBorrow
          utilization
          borrowRate
          supplyRate
        }
      }
    `;

    try {
      const data = await this.client.request<{ fraxlendMarkets: any[] }>(query);
      return data.fraxlendMarkets;
    } catch (error) {
      console.error('Subgraph query error:', error);
      return [];
    }
  }

  /**
   * Get gauge data
   */
  async getGauges(): Promise<Array<{
    id: string;
    name: string;
    totalStaked: string;
    rewardRate: string;
    apy: string;
  }>> {
    const query = gql`
      query GetGauges {
        gauges(first: 100, orderBy: totalStaked, orderDirection: desc) {
          id
          name
          totalStaked
          rewardRate
          apy
        }
      }
    `;

    try {
      const data = await this.client.request<{ gauges: any[] }>(query);
      return data.gauges;
    } catch (error) {
      console.error('Subgraph query error:', error);
      return [];
    }
  }

  /**
   * Get historical TVL data
   */
  async getHistoricalTvl(
    days: number = 30
  ): Promise<Array<{ timestamp: number; tvl: string }>> {
    const query = gql`
      query GetHistoricalTvl($first: Int!) {
        tvlSnapshots(first: $first, orderBy: timestamp, orderDirection: desc) {
          timestamp
          tvl
        }
      }
    `;

    try {
      const data = await this.client.request<{ tvlSnapshots: any[] }>(query, { first: days });
      return data.tvlSnapshots;
    } catch (error) {
      console.error('Subgraph query error:', error);
      return [];
    }
  }

  /**
   * Execute custom GraphQL query
   */
  async executeQuery<T>(query: string, variables?: Record<string, any>): Promise<T | null> {
    try {
      return await this.client.request<T>(query, variables);
    } catch (error) {
      console.error('Subgraph query error:', error);
      return null;
    }
  }
}

/**
 * Create subgraph client
 */
export function createSubgraphClient(config: SubgraphConfig): SubgraphClient {
  return new SubgraphClient(config);
}
