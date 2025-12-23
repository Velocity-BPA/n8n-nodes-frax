/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

/**
 * Frax Client
 *
 * Core client for interacting with Frax Finance smart contracts.
 * Handles connections, transactions, and common operations.
 */

import { ethers, Contract, Wallet, Provider, JsonRpcProvider } from 'ethers';
import { getNetworkConfig, getRpcUrl } from '../constants/networks';
import { getContractAddress, ZERO_ADDRESS, MAX_UINT256 } from '../constants/contracts';

// Common ABIs for Frax contracts
export const ERC20_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function totalSupply() view returns (uint256)',
  'function balanceOf(address account) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function transferFrom(address from, address to, uint256 amount) returns (bool)',
  'event Transfer(address indexed from, address indexed to, uint256 value)',
  'event Approval(address indexed owner, address indexed spender, uint256 value)',
];

export const ERC4626_ABI = [
  ...ERC20_ABI,
  'function asset() view returns (address)',
  'function totalAssets() view returns (uint256)',
  'function convertToShares(uint256 assets) view returns (uint256)',
  'function convertToAssets(uint256 shares) view returns (uint256)',
  'function maxDeposit(address receiver) view returns (uint256)',
  'function previewDeposit(uint256 assets) view returns (uint256)',
  'function deposit(uint256 assets, address receiver) returns (uint256)',
  'function maxMint(address receiver) view returns (uint256)',
  'function previewMint(uint256 shares) view returns (uint256)',
  'function mint(uint256 shares, address receiver) returns (uint256)',
  'function maxWithdraw(address owner) view returns (uint256)',
  'function previewWithdraw(uint256 assets) view returns (uint256)',
  'function withdraw(uint256 assets, address receiver, address owner) returns (uint256)',
  'function maxRedeem(address owner) view returns (uint256)',
  'function previewRedeem(uint256 shares) view returns (uint256)',
  'function redeem(uint256 shares, address receiver, address owner) returns (uint256)',
  'event Deposit(address indexed sender, address indexed owner, uint256 assets, uint256 shares)',
  'event Withdraw(address indexed sender, address indexed receiver, address indexed owner, uint256 assets, uint256 shares)',
];

export const VEFXS_ABI = [
  'function locked(address addr) view returns (int128 amount, uint256 end)',
  'function balanceOf(address addr) view returns (uint256)',
  'function balanceOfAt(address addr, uint256 _block) view returns (uint256)',
  'function totalSupply() view returns (uint256)',
  'function totalSupplyAt(uint256 _block) view returns (uint256)',
  'function create_lock(uint256 _value, uint256 _unlock_time)',
  'function increase_amount(uint256 _value)',
  'function increase_unlock_time(uint256 _unlock_time)',
  'function withdraw()',
  'event Deposit(address indexed provider, uint256 value, uint256 indexed locktime, int128 type, uint256 ts)',
  'event Withdraw(address indexed provider, uint256 value, uint256 ts)',
];

export const FRXETH_MINTER_ABI = [
  'function submit() payable',
  'function submitAndDeposit(address recipient) payable returns (uint256)',
  'function depositEther() payable',
  'function frxETHToken() view returns (address)',
  'function sfrxETHToken() view returns (address)',
  'event ETHSubmitted(address indexed sender, address indexed recipient, uint256 amount)',
];

export interface FraxClientConfig {
  network: string;
  rpcUrl?: string;
  privateKey?: string;
  chainId?: number;
}

export interface TransactionResult {
  success: boolean;
  transactionHash?: string;
  blockNumber?: number;
  gasUsed?: string;
  error?: string;
}

export class FraxClient {
  private provider: Provider;
  private wallet: Wallet | null = null;
  private network: string;
  private chainId: number;

  constructor(config: FraxClientConfig) {
    this.network = config.network;
    const networkConfig = getNetworkConfig(config.network);
    this.chainId = config.chainId || networkConfig.chainId;

    const rpcUrl = getRpcUrl(config.network, config.rpcUrl);
    this.provider = new JsonRpcProvider(rpcUrl, {
      chainId: this.chainId,
      name: networkConfig.name,
    });

    if (config.privateKey) {
      this.wallet = new Wallet(config.privateKey, this.provider);
    }
  }

  /**
   * Get provider instance
   */
  getProvider(): Provider {
    return this.provider;
  }

  /**
   * Get wallet instance (if configured)
   */
  getWallet(): Wallet | null {
    return this.wallet;
  }

  /**
   * Get signer (wallet or throws if not configured)
   */
  getSigner(): Wallet {
    if (!this.wallet) {
      throw new Error('Private key not configured. Cannot sign transactions.');
    }
    return this.wallet;
  }

  /**
   * Get current wallet address
   */
  getAddress(): string {
    if (!this.wallet) {
      throw new Error('Private key not configured.');
    }
    return this.wallet.address;
  }

  /**
   * Check if wallet is configured for signing
   */
  canSign(): boolean {
    return this.wallet !== null;
  }

  /**
   * Get contract instance
   */
  getContract(address: string, abi: string[]): Contract {
    const signer = this.wallet || this.provider;
    return new Contract(address, abi, signer);
  }

  /**
   * Get ERC20 contract
   */
  getErc20Contract(address: string): Contract {
    return this.getContract(address, ERC20_ABI);
  }

  /**
   * Get ERC4626 vault contract
   */
  getErc4626Contract(address: string): Contract {
    return this.getContract(address, ERC4626_ABI);
  }

  /**
   * Get Frax contract by name
   */
  getFraxContract(contractName: keyof typeof import('../constants/contracts').CONTRACTS['ethereum']): Contract {
    const address = getContractAddress(this.network, contractName as any);
    if (!address) {
      throw new Error(`Contract ${contractName} not available on ${this.network}`);
    }

    // Select appropriate ABI based on contract type
    let abi: string[];
    if (['sFrax', 'sfrxUsd', 'sfrxEth'].includes(contractName)) {
      abi = ERC4626_ABI;
    } else if (contractName === 'veFxs') {
      abi = VEFXS_ABI;
    } else if (contractName === 'frxEthMinter') {
      abi = FRXETH_MINTER_ABI;
    } else {
      abi = ERC20_ABI;
    }

    return this.getContract(address, abi);
  }

  /**
   * Get native token balance (ETH)
   */
  async getNativeBalance(address?: string): Promise<bigint> {
    const targetAddress = address || this.getAddress();
    return this.provider.getBalance(targetAddress);
  }

  /**
   * Get ERC20 token balance
   */
  async getTokenBalance(tokenAddress: string, walletAddress?: string): Promise<bigint> {
    const address = walletAddress || this.getAddress();
    const contract = this.getErc20Contract(tokenAddress);
    return contract.balanceOf(address);
  }

  /**
   * Get token info
   */
  async getTokenInfo(tokenAddress: string): Promise<{
    name: string;
    symbol: string;
    decimals: number;
    totalSupply: bigint;
  }> {
    const contract = this.getErc20Contract(tokenAddress);
    const [name, symbol, decimals, totalSupply] = await Promise.all([
      contract.name(),
      contract.symbol(),
      contract.decimals(),
      contract.totalSupply(),
    ]);
    return { name, symbol, decimals: Number(decimals), totalSupply };
  }

  /**
   * Transfer ERC20 tokens
   */
  async transferToken(
    tokenAddress: string,
    to: string,
    amount: bigint
  ): Promise<TransactionResult> {
    try {
      const contract = this.getErc20Contract(tokenAddress);
      const tx = await contract.transfer(to, amount);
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
   * Approve ERC20 spending
   */
  async approveToken(
    tokenAddress: string,
    spender: string,
    amount: bigint | 'unlimited'
  ): Promise<TransactionResult> {
    try {
      const contract = this.getErc20Contract(tokenAddress);
      const approvalAmount = amount === 'unlimited' ? BigInt(MAX_UINT256) : amount;
      const tx = await contract.approve(spender, approvalAmount);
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
   * Get ERC20 allowance
   */
  async getAllowance(
    tokenAddress: string,
    owner: string,
    spender: string
  ): Promise<bigint> {
    const contract = this.getErc20Contract(tokenAddress);
    return contract.allowance(owner, spender);
  }

  /**
   * Deposit into ERC4626 vault
   */
  async depositToVault(
    vaultAddress: string,
    assets: bigint,
    receiver?: string
  ): Promise<TransactionResult> {
    try {
      const contract = this.getErc4626Contract(vaultAddress);
      const receiverAddress = receiver || this.getAddress();
      const tx = await contract.deposit(assets, receiverAddress);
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
   * Withdraw from ERC4626 vault
   */
  async withdrawFromVault(
    vaultAddress: string,
    assets: bigint,
    receiver?: string,
    owner?: string
  ): Promise<TransactionResult> {
    try {
      const contract = this.getErc4626Contract(vaultAddress);
      const receiverAddress = receiver || this.getAddress();
      const ownerAddress = owner || this.getAddress();
      const tx = await contract.withdraw(assets, receiverAddress, ownerAddress);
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
   * Redeem shares from ERC4626 vault
   */
  async redeemFromVault(
    vaultAddress: string,
    shares: bigint,
    receiver?: string,
    owner?: string
  ): Promise<TransactionResult> {
    try {
      const contract = this.getErc4626Contract(vaultAddress);
      const receiverAddress = receiver || this.getAddress();
      const ownerAddress = owner || this.getAddress();
      const tx = await contract.redeem(shares, receiverAddress, ownerAddress);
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
   * Get vault exchange rate
   */
  async getVaultExchangeRate(vaultAddress: string): Promise<bigint> {
    const contract = this.getErc4626Contract(vaultAddress);
    // Convert 1 share to assets
    return contract.convertToAssets(ethers.parseEther('1'));
  }

  /**
   * Get current block number
   */
  async getBlockNumber(): Promise<number> {
    return this.provider.getBlockNumber();
  }

  /**
   * Get current gas price
   */
  async getGasPrice(): Promise<bigint> {
    const feeData = await this.provider.getFeeData();
    return feeData.gasPrice || BigInt(0);
  }

  /**
   * Estimate gas for transaction
   */
  async estimateGas(to: string, data: string, value?: bigint): Promise<bigint> {
    return this.provider.estimateGas({
      to,
      data,
      value: value || BigInt(0),
      from: this.wallet?.address,
    });
  }

  /**
   * Get transaction receipt
   */
  async getTransactionReceipt(txHash: string): Promise<ethers.TransactionReceipt | null> {
    return this.provider.getTransactionReceipt(txHash);
  }

  /**
   * Wait for transaction confirmation
   */
  async waitForTransaction(
    txHash: string,
    confirmations: number = 1
  ): Promise<ethers.TransactionReceipt | null> {
    return this.provider.waitForTransaction(txHash, confirmations);
  }

  /**
   * Validate Ethereum address
   */
  isValidAddress(address: string): boolean {
    return ethers.isAddress(address);
  }

  /**
   * Format units (wei to ether, etc.)
   */
  formatUnits(value: bigint, decimals: number = 18): string {
    return ethers.formatUnits(value, decimals);
  }

  /**
   * Parse units (ether to wei, etc.)
   */
  parseUnits(value: string, decimals: number = 18): bigint {
    return ethers.parseUnits(value, decimals);
  }
}

/**
 * Create Frax client from credentials
 */
export function createFraxClient(credentials: {
  network: string;
  rpcUrl?: string;
  privateKey?: string;
  chainId?: number;
}): FraxClient {
  return new FraxClient({
    network: credentials.network,
    rpcUrl: credentials.rpcUrl,
    privateKey: credentials.privateKey,
    chainId: credentials.chainId,
  });
}
