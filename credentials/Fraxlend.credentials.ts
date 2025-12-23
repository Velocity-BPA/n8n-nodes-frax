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
 * Fraxlend Credentials
 *
 * Provides configuration for Fraxlend lending markets.
 *
 * Fraxlend Features:
 * - Isolated lending pairs (each market is separate)
 * - Variable interest rates based on utilization
 * - Multiple collateral types supported
 * - Liquidation mechanisms
 *
 * This credential extends the base network credential
 * with Fraxlend-specific configuration.
 */
export class Fraxlend implements ICredentialType {
  name = 'fraxlend';
  displayName = 'Fraxlend';
  documentationUrl = 'https://docs.frax.finance/fraxlend/fraxlend-overview';
  properties: INodeProperties[] = [
    {
      displayName: 'Default Market',
      name: 'defaultMarket',
      type: 'options',
      default: 'auto',
      description: 'Default Fraxlend market to interact with',
      options: [
        {
          name: 'Auto-detect',
          value: 'auto',
          description: 'Automatically detect available markets',
        },
        {
          name: 'FRAX/FXS',
          value: 'frax-fxs',
          description: 'FRAX lending with FXS collateral',
        },
        {
          name: 'FRAX/ETH',
          value: 'frax-eth',
          description: 'FRAX lending with ETH collateral',
        },
        {
          name: 'FRAX/CRV',
          value: 'frax-crv',
          description: 'FRAX lending with CRV collateral',
        },
        {
          name: 'FRAX/CVX',
          value: 'frax-cvx',
          description: 'FRAX lending with CVX collateral',
        },
        {
          name: 'FRAX/sfrxETH',
          value: 'frax-sfrxeth',
          description: 'FRAX lending with sfrxETH collateral',
        },
        {
          name: 'Custom',
          value: 'custom',
          description: 'Custom market address',
        },
      ],
    },
    {
      displayName: 'Custom Market Address',
      name: 'customMarketAddress',
      type: 'string',
      default: '',
      placeholder: '0x...',
      description: 'Address of the custom Fraxlend market',
      displayOptions: {
        show: {
          defaultMarket: ['custom'],
        },
      },
    },
    {
      displayName: 'Health Factor Alert Threshold',
      name: 'healthFactorThreshold',
      type: 'number',
      default: 1.5,
      description: 'Alert when health factor drops below this value',
      hint: 'Health factor < 1.0 means the position is at risk of liquidation',
    },
    {
      displayName: 'Max Slippage (%)',
      name: 'maxSlippage',
      type: 'number',
      default: 0.5,
      description: 'Maximum acceptable slippage for transactions',
      hint: 'Transactions will fail if slippage exceeds this value',
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {},
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: 'https://api.frax.finance',
      url: '/v1/fraxlend/markets',
      method: 'GET',
    },
  };
}
