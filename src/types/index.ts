/**
 * Tipos compartidos en toda la aplicación
 */

import type { NetworkInfo } from '../utils/networks';

// ==================== WALLET TYPES ====================
export interface WalletData {
  address: string;
  mnemonic: string;
  privateKey?: string;
  publicKey?: string;
}

// ==================== CHROME MESSAGING TYPES ====================
export interface ChromeMessageRequest {
  type?: string;
  method?: string;
  params?: any[];
  data?: any;
  injectRequestId?: string;
}

export interface ChromeMessageResponse<T = any> {
  success: boolean;
  result?: T;
  error?: string | { code: number; message: string };
  wallets?: WalletData[];
  selectedWallet?: WalletData | null;
}

// ==================== PENDING REQUEST TYPES ====================
export interface PendingRequest {
  type: 'connect' | 'transaction' | 'sign';
  id: string;
  origin: string;
  timestamp: number;
  data?: any;
  tabId?: number;
  injectRequestId?: string;
}

// ==================== TRANSACTION TYPES ====================
export interface TransactionData {
  from?: string;
  to: string;
  value: string;
  gas?: string;
  gasPrice?: string;
  maxFeePerGas?: string;
  maxPriorityFeePerGas?: string;
  type?: string | number;
  [key: string]: any;
}

// ==================== ALERT MODAL TYPES ====================
export interface AlertModal {
  show: boolean;
  title: string;
  message: string;
  type: 'info' | 'success' | 'error';
}

// ==================== NETWORK TYPES ====================
export type { NetworkInfo };

// ==================== BALANCE TYPES ====================
export type Balances = Record<string, string>;

// ==================== INJECT PROVIDER TYPES ====================
export interface CodecryptoProvider {
  isCodecrypto: boolean;
  isConnected(): boolean;
  request(args: { method: string; params?: any[] }): Promise<any>;
  on(event: string, handler: (...args: any[]) => void): void;
  removeListener(event: string, handler: (...args: any[]) => void): void;
  handleMessage(event: MessageEvent): void;
  startConnectionCheck(): void;
}

export interface ProviderInfo {
  uuid: string;
  name: string;
  icon: string;
  rdns: string;
}

// ==================== REQUEST HANDLER TYPES ====================
export interface RequestHandler {
  responseCallback: (response: any) => void;
  tabId?: number;
  injectRequestId?: string;
}

// ==================== STORAGE CHANGE TYPES ====================
export interface StorageChange {
  oldValue?: any;
  newValue?: any;
}

