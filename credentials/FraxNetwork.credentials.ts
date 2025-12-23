/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from 'n8n-workflow';

/**
 * Frax Network Credentials
 *
 * Provides authentication and network configuration for connecting
 * to various EVM networks where Frax Finance is deployed.
 *
 * Supported Networks:
 * - Ethereum Mainnet: Primary network for Frax
 * - Fraxtal: Frax's native L2 chain
 * - Arbitrum: Popular L2 with Frax deployment
 * - Optimism: OP Stack L2 with Frax
 * - Polygon: Polygon PoS with Frax
 * - Base: Coinbase L2 with Frax
 * - BNB Chain: BSC with Frax
 * - Avalanche: Avalanche C-Chain with Frax
 */
export class FraxNetwork implements ICredentialType {
  name = 'fraxNetwork';
  displayName = 'Frax Network';
  documentationUrl = 'https://docs.frax.finance/';
  properties: INodeProperties[] = [
    {
      displayName: 'Network',
      name: 'network',
      type: 'options',
      default: 'ethereum',
      description: 'Select the blockchain network to connect to',
      options: [
        {
          name: 'Ethereum Mainnet',
          value: 'ethereum',
          description: 'Ethereum Mainnet (Chain ID: 1)',
        },
        {
          name: 'Fraxtal',
          value: 'fraxtal',
          description: 'Frax L2 Chain (Chain ID: 252)',
        },
        {
          name: 'Arbitrum One',
          value: 'arbitrum',
          description: 'Arbitrum One L2 (Chain ID: 42161)',
        },
        {
          name: 'Optimism',
          value: 'optimism',
          description: 'Optimism L2 (Chain ID: 10)',
        },
        {
          name: 'Polygon',
          value: 'polygon',
          description: 'Polygon PoS (Chain ID: 137)',
        },
        {
          name: 'Base',
          value: 'base',
          description: 'Base L2 (Chain ID: 8453)',
        },
        {
          name: 'BNB Chain',
          value: 'bnb',
          description: 'BNB Smart Chain (Chain ID: 56)',
        },
        {
          name: 'Avalanche',
          value: 'avalanche',
          description: 'Avalanche C-Chain (Chain ID: 43114)',
        },
        {
          name: 'Custom',
          value: 'custom',
          description: 'Custom RPC endpoint',
        },
      ],
    },
    {
      displayName: 'RPC URL',
      name: 'rpcUrl',
      type: 'string',
      default: '',
      placeholder: 'https://eth.llamarpc.com',
      description: 'RPC endpoint URL. Leave empty for default public endpoints.',
      hint: 'For production use, consider using a dedicated RPC provider like Alchemy, Infura, or QuickNode',
    },
    {
      displayName: 'Private Key',
      name: 'privateKey',
      type: 'string',
      typeOptions: {
        password: true,
      },
      default: '',
      description: 'Private key for signing transactions. Required for write operations.',
      hint: 'Never share your private key. For read-only operations, you can leave this empty.',
    },
    {
      displayName: 'Chain ID',
      name: 'chainId',
      type: 'number',
      default: 1,
      description: 'Chain ID of the network. Auto-populated for known networks.',
      displayOptions: {
        show: {
          network: ['custom'],
        },
      },
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {},
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: '={{$credentials.rpcUrl || "https://eth.llamarpc.com"}}',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_chainId',
        params: [],
        id: 1,
      }),
    },
  };
}
