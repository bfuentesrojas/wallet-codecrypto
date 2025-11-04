/**
 * Utilidades de validación de wallets
 * Centraliza toda la lógica de validación para evitar duplicación
 */

import type { WalletData } from '../types';
import { VALIDATION } from '../constants';

/**
 * Valida si un objeto es una wallet válida
 */
export function isValidWallet(wallet: any): wallet is WalletData {
  return (
    wallet !== null &&
    wallet !== undefined &&
    typeof wallet === 'object' &&
    typeof wallet.address === 'string' &&
    wallet.address.length >= VALIDATION.ETH_ADDRESS_LENGTH &&
    typeof wallet.mnemonic === 'string' &&
    wallet.mnemonic.trim().length > 0
  );
}

/**
 * Filtra wallets válidas de un array
 */
export function filterValidWallets(wallets: any[]): WalletData[] {
  if (!Array.isArray(wallets)) {
    return [];
  }
  
  return wallets.filter(isValidWallet);
}

/**
 * Valida formato de dirección Ethereum
 */
export function isValidEthereumAddress(address: string): boolean {
  if (!address || typeof address !== 'string') {
    return false;
  }
  
  // Debe empezar con 0x y tener longitud correcta
  if (!address.startsWith('0x') || address.length !== VALIDATION.ETH_ADDRESS_LENGTH) {
    return false;
  }
  
  // Debe ser hexadecimal
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

/**
 * Valida formato de mnemonic
 */
export function isValidMnemonicFormat(mnemonic: string): boolean {
  if (!mnemonic || typeof mnemonic !== 'string') {
    return false;
  }
  
  const words = mnemonic.trim().split(/\s+/);
  const wordCount = words.length;
  return VALIDATION.MNEMONIC_WORD_COUNT.includes(wordCount as 12 | 24);
}

/**
 * Normaliza una dirección Ethereum (lowercase)
 */
export function normalizeAddress(address: string): string {
  if (!address) {
    return '';
  }
  
  if (address.startsWith('0x') || address.startsWith('0X')) {
    return address.toLowerCase();
  }
  
  return `0x${address.toLowerCase()}`;
}

/**
 * Compara dos direcciones sin distinguir mayúsculas/minúsculas
 */
export function addressesEqual(address1: string, address2: string): boolean {
  return normalizeAddress(address1) === normalizeAddress(address2);
}

