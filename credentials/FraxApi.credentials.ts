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
 * Frax API Credentials
 *
 * Provides authentication for Frax Finance APIs and subgraphs.
 *
 * Features:
 * - Frax API endpoint configuration
 * - Subgraph URL for indexed data queries
 * - Optional API key for rate-limited endpoints
 *
 * Subgraphs provide efficient access to:
 * - Historical transaction data
 * - Protocol statistics
 * - TVL and volume metrics
 * - User positions and balances
 */
export class FraxApi implements ICredentialType {
  name = 'fraxApi';
  displayName = 'Frax API';
  documentationUrl = 'https://docs.frax.finance/';
  properties: INodeProperties[] = [
    {
      displayName: 'API Endpoint',
      name: 'apiEndpoint',
      type: 'string',
      default: 'https://api.frax.finance',
      description: 'Frax Finance API endpoint URL',
    },
    {
      displayName: 'API Key',
      name: 'apiKey',
      type: 'string',
      typeOptions: {
        password: true,
      },
      default: '',
      description: 'API key for authenticated endpoints (if required)',
      hint: 'Some endpoints may work without an API key',
    },
    {
      displayName: 'Subgraph URL',
      name: 'subgraphUrl',
      type: 'options',
      default: 'ethereum',
      description: 'Select the subgraph to query',
      options: [
        {
          name: 'Ethereum Mainnet',
          value: 'ethereum',
          description: 'Frax subgraph on Ethereum',
        },
        {
          name: 'Fraxtal',
          value: 'fraxtal',
          description: 'Frax subgraph on Fraxtal L2',
        },
        {
          name: 'Arbitrum',
          value: 'arbitrum',
          description: 'Frax subgraph on Arbitrum',
        },
        {
          name: 'Custom',
          value: 'custom',
          description: 'Custom subgraph URL',
        },
      ],
    },
    {
      displayName: 'Custom Subgraph URL',
      name: 'customSubgraphUrl',
      type: 'string',
      default: '',
      placeholder: 'https://api.thegraph.com/subgraphs/name/...',
      description: 'Custom subgraph URL for querying indexed data',
      displayOptions: {
        show: {
          subgraphUrl: ['custom'],
        },
      },
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {
      headers: {
        Authorization: '=Bearer {{$credentials.apiKey}}',
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: '={{$credentials.apiEndpoint}}',
      url: '/v1/status',
      method: 'GET',
    },
  };
}
