/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

import type {
  ITriggerFunctions,
  INodeType,
  INodeTypeDescription,
  ITriggerResponse,
} from 'n8n-workflow';
import { NodeConnectionType } from 'n8n-workflow';
import { ethers, JsonRpcProvider, Contract } from 'ethers';
import { getRpcUrl, getNetworkConfig } from './constants/networks';
import { getContractAddress } from './constants/contracts';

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

const ERC20_EVENTS_ABI = [
  'event Transfer(address indexed from, address indexed to, uint256 value)',
  'event Approval(address indexed owner, address indexed spender, uint256 value)',
];

const VEFXS_EVENTS_ABI = [
  'event Deposit(address indexed provider, uint256 value, uint256 indexed locktime, int128 type, uint256 ts)',
  'event Withdraw(address indexed provider, uint256 value, uint256 ts)',
];

const ERC4626_EVENTS_ABI = [
  'event Deposit(address indexed sender, address indexed owner, uint256 assets, uint256 shares)',
  'event Withdraw(address indexed sender, address indexed receiver, address indexed owner, uint256 assets, uint256 shares)',
];

export class FraxTrigger implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Frax Trigger',
    name: 'fraxTrigger',
    icon: 'file:frax.svg',
    group: ['trigger'],
    version: 1,
    subtitle: '={{$parameter["event"]}}',
    description: 'Trigger on Frax Finance events',
    defaults: {
      name: 'Frax Trigger',
    },
    inputs: [],
    outputs: [NodeConnectionType.Main],
    credentials: [
      {
        name: 'fraxNetwork',
        required: true,
      },
    ],
    properties: [
      {
        displayName: 'Event',
        name: 'event',
        type: 'options',
        noDataExpression: true,
        options: [
          { name: 'FRAX Transfer', value: 'fraxTransfer', description: 'Trigger on FRAX transfers' },
          { name: 'FXS Transfer', value: 'fxsTransfer', description: 'Trigger on FXS transfers' },
          { name: 'frxETH Transfer', value: 'frxEthTransfer', description: 'Trigger on frxETH transfers' },
          { name: 'sFRAX Deposit', value: 'sfraxDeposit', description: 'Trigger on sFRAX deposits' },
          { name: 'sFRAX Withdraw', value: 'sfraxWithdraw', description: 'Trigger on sFRAX withdrawals' },
          { name: 'sfrxETH Deposit', value: 'sfrxEthDeposit', description: 'Trigger on sfrxETH deposits' },
          { name: 'sfrxETH Withdraw', value: 'sfrxEthWithdraw', description: 'Trigger on sfrxETH withdrawals' },
          { name: 'veFXS Lock', value: 'vefxsLock', description: 'Trigger on veFXS locks' },
          { name: 'veFXS Withdraw', value: 'vefxsWithdraw', description: 'Trigger on veFXS withdrawals' },
        ],
        default: 'fraxTransfer',
      },
      {
        displayName: 'Filter Address',
        name: 'filterAddress',
        type: 'string',
        default: '',
        placeholder: '0x...',
        description: 'Only trigger for events involving this address (leave empty for all)',
      },
      {
        displayName: 'Minimum Amount',
        name: 'minAmount',
        type: 'string',
        default: '',
        placeholder: '1000',
        description: 'Minimum amount to trigger (in token units, leave empty for all)',
      },
    ],
  };

  async trigger(this: ITriggerFunctions): Promise<ITriggerResponse> {
    // Show licensing notice once per node load
    showLicensingNotice();

    const credentials = await this.getCredentials('fraxNetwork');
    const network = credentials.network as string;
    const rpcUrl = getRpcUrl(network, credentials.rpcUrl as string);
    const event = this.getNodeParameter('event') as string;
    const filterAddress = this.getNodeParameter('filterAddress') as string;
    const minAmount = this.getNodeParameter('minAmount') as string;

    const networkConfig = getNetworkConfig(network);
    const provider = new JsonRpcProvider(rpcUrl, {
      chainId: networkConfig.chainId,
      name: networkConfig.name,
    });

    // Determine contract and event based on selection
    let contractAddress: string | undefined;
    let abi: string[];
    let eventName: string;

    switch (event) {
      case 'fraxTransfer':
        contractAddress = getContractAddress(network, 'frax');
        abi = ERC20_EVENTS_ABI;
        eventName = 'Transfer';
        break;
      case 'fxsTransfer':
        contractAddress = getContractAddress(network, 'fxs');
        abi = ERC20_EVENTS_ABI;
        eventName = 'Transfer';
        break;
      case 'frxEthTransfer':
        contractAddress = getContractAddress(network, 'frxEth');
        abi = ERC20_EVENTS_ABI;
        eventName = 'Transfer';
        break;
      case 'sfraxDeposit':
        contractAddress = getContractAddress(network, 'sFrax');
        abi = ERC4626_EVENTS_ABI;
        eventName = 'Deposit';
        break;
      case 'sfraxWithdraw':
        contractAddress = getContractAddress(network, 'sFrax');
        abi = ERC4626_EVENTS_ABI;
        eventName = 'Withdraw';
        break;
      case 'sfrxEthDeposit':
        contractAddress = getContractAddress(network, 'sfrxEth');
        abi = ERC4626_EVENTS_ABI;
        eventName = 'Deposit';
        break;
      case 'sfrxEthWithdraw':
        contractAddress = getContractAddress(network, 'sfrxEth');
        abi = ERC4626_EVENTS_ABI;
        eventName = 'Withdraw';
        break;
      case 'vefxsLock':
        contractAddress = getContractAddress(network, 'veFxs');
        abi = VEFXS_EVENTS_ABI;
        eventName = 'Deposit';
        break;
      case 'vefxsWithdraw':
        contractAddress = getContractAddress(network, 'veFxs');
        abi = VEFXS_EVENTS_ABI;
        eventName = 'Withdraw';
        break;
      default:
        throw new Error(`Unknown event: ${event}`);
    }

    if (!contractAddress) {
      throw new Error(`Contract not available on ${network} for event ${event}`);
    }

    const contract = new Contract(contractAddress, abi, provider);

    // Create event filter
    const filter = contract.filters[eventName]();

    // Event handler
    const eventHandler = async (...args: any[]) => {
      const eventData = args[args.length - 1]; // Last arg is the event object
      const eventArgs = args.slice(0, -1);

      // Apply address filter if set
      if (filterAddress) {
        const addresses = eventArgs.filter((arg: any) => typeof arg === 'string' && arg.startsWith('0x'));
        const matchesFilter = addresses.some(
          (addr: string) => addr.toLowerCase() === filterAddress.toLowerCase()
        );
        if (!matchesFilter) return;
      }

      // Apply minimum amount filter
      if (minAmount) {
        const amounts = eventArgs.filter((arg: any) => typeof arg === 'bigint');
        if (amounts.length > 0) {
          const minAmountWei = ethers.parseUnits(minAmount, 18);
          const maxAmount = amounts.reduce((a: bigint, b: bigint) => (a > b ? a : b), BigInt(0));
          if (maxAmount < minAmountWei) return;
        }
      }

      // Format event data
      const output: Record<string, any> = {
        event: eventName,
        contractAddress,
        network,
        blockNumber: eventData.blockNumber,
        transactionHash: eventData.transactionHash,
        timestamp: new Date().toISOString(),
      };

      // Add event-specific data
      switch (event) {
        case 'fraxTransfer':
        case 'fxsTransfer':
        case 'frxEthTransfer':
          output.from = eventArgs[0];
          output.to = eventArgs[1];
          output.value = eventArgs[2].toString();
          output.valueFormatted = ethers.formatUnits(eventArgs[2], 18);
          break;
        case 'sfraxDeposit':
        case 'sfrxEthDeposit':
          output.sender = eventArgs[0];
          output.owner = eventArgs[1];
          output.assets = eventArgs[2].toString();
          output.shares = eventArgs[3].toString();
          output.assetsFormatted = ethers.formatUnits(eventArgs[2], 18);
          output.sharesFormatted = ethers.formatUnits(eventArgs[3], 18);
          break;
        case 'sfraxWithdraw':
        case 'sfrxEthWithdraw':
          output.sender = eventArgs[0];
          output.receiver = eventArgs[1];
          output.owner = eventArgs[2];
          output.assets = eventArgs[3].toString();
          output.shares = eventArgs[4].toString();
          output.assetsFormatted = ethers.formatUnits(eventArgs[3], 18);
          output.sharesFormatted = ethers.formatUnits(eventArgs[4], 18);
          break;
        case 'vefxsLock':
          output.provider = eventArgs[0];
          output.value = eventArgs[1].toString();
          output.locktime = eventArgs[2].toString();
          output.valueFormatted = ethers.formatUnits(eventArgs[1], 18);
          break;
        case 'vefxsWithdraw':
          output.provider = eventArgs[0];
          output.value = eventArgs[1].toString();
          output.valueFormatted = ethers.formatUnits(eventArgs[1], 18);
          break;
      }

      this.emit([this.helpers.returnJsonArray([output])]);
    };

    // Start listening
    contract.on(filter, eventHandler);

    // Cleanup function
    const closeFunction = async () => {
      contract.off(filter, eventHandler);
      await provider.destroy();
    };

    return {
      closeFunction,
    };
  }
}
