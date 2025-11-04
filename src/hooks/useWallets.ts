/**
 * Custom Hook para gestión de wallets
 * Centraliza toda la lógica de wallets para evitar duplicación
 */

import { useState, useEffect, useCallback } from 'react';
import type { WalletData } from '../types';
import { filterValidWallets, addressesEqual } from '../utils/walletValidation';
import { getChromeStorage, sendChromeMessageWithType, removeChromeStorage } from '../utils/chromeMessaging';
import { STORAGE_KEYS } from '../constants';

interface UseWalletsReturn {
  wallets: WalletData[];
  selectedWallet: WalletData | null;
  isCreating: boolean;
  isImporting: boolean;
  createWallet: () => Promise<void>;
  importWallet: (mnemonic: string) => Promise<void>;
  selectWallet: (address: string) => Promise<void>;
  loadWallets: () => Promise<void>;
  resetWallets: () => Promise<void>;
}

export function useWallets(): UseWalletsReturn {
  const [wallets, setWallets] = useState<WalletData[]>([]);
  const [selectedWallet, setSelectedWallet] = useState<WalletData | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const loadWallets = useCallback(async () => {
    try {
      const result = await getChromeStorage([
        STORAGE_KEYS.WALLETS,
        STORAGE_KEYS.SELECTED_WALLET,
      ]);

      const walletsFromStorage: any[] = Array.isArray(result.wallets) ? result.wallets : [];
      const validWallets = filterValidWallets(walletsFromStorage);

      setWallets(validWallets);

      // Validar y establecer wallet seleccionada
      const selectedWalletFromStorage = result.selectedWallet;
      let selected: WalletData | null = (selectedWalletFromStorage && typeof selectedWalletFromStorage === 'object' && 'address' in selectedWalletFromStorage) 
        ? selectedWalletFromStorage as WalletData 
        : null;

      if (selected && !filterValidWallets([selected]).length) {
        // Wallet seleccionada es inválida
        selected = validWallets.length > 0 ? validWallets[0] : null;
      } else if (!selected && validWallets.length > 0) {
        selected = validWallets[0];
      } else if (!selected) {
        selected = null;
      }

      // Verificar que la wallet seleccionada esté en la lista
      if (selected && !validWallets.some((w) => addressesEqual(w.address, selected!.address))) {
        selected = validWallets.length > 0 ? validWallets[0] : null;
      }

      setSelectedWallet(selected);
    } catch (error) {
      console.error('[useWallets] Error loading wallets:', error);
      setWallets([]);
      setSelectedWallet(null);
    }
  }, []);

  const createWallet = useCallback(async () => {
    setIsCreating(true);
    try {
      // CREATE_WALLET es asíncrono, no espera respuesta inmediata
      await sendChromeMessageWithType('CREATE_WALLET');
      // Recargar wallets después de un delay para permitir que se complete la creación
      setTimeout(() => {
        loadWallets();
      }, 500);
    } catch (error) {
      console.error('[useWallets] Error creating wallet:', error);
      throw error;
    } finally {
      setIsCreating(false);
    }
  }, [loadWallets]);

  const importWallet = useCallback(async (mnemonic: string) => {
    setIsImporting(true);
    try {
      await sendChromeMessageWithType('IMPORT_WALLET', { mnemonic: mnemonic.trim() });
      await loadWallets();
    } catch (error) {
      console.error('[useWallets] Error importing wallet:', error);
      throw error;
    } finally {
      setIsImporting(false);
    }
  }, [loadWallets]);

  const selectWallet = useCallback(async (address: string) => {
    try {
      await sendChromeMessageWithType('SELECT_WALLET', { address });
      await loadWallets();
    } catch (error) {
      console.error('[useWallets] Error selecting wallet:', error);
      throw error;
    }
  }, [loadWallets]);

  const resetWallets = useCallback(async () => {
    try {
      await removeChromeStorage([
        STORAGE_KEYS.WALLETS,
        STORAGE_KEYS.SELECTED_WALLET,
        STORAGE_KEYS.CONNECTED_ACCOUNT,
        STORAGE_KEYS.PENDING_CONNECT,
        STORAGE_KEYS.PENDING_TRANSACTIONS,
        STORAGE_KEYS.PENDING_SIGN,
      ]);
      
      setWallets([]);
      setSelectedWallet(null);
      
      // Recargar para sincronizar
      await loadWallets();
    } catch (error) {
      console.error('[useWallets] Error resetting wallets:', error);
      await loadWallets();
    }
  }, [loadWallets]);

  // Cargar wallets al montar
  useEffect(() => {
    loadWallets();
  }, [loadWallets]);

  return {
    wallets,
    selectedWallet,
    isCreating,
    isImporting,
    createWallet,
    importWallet,
    selectWallet,
    loadWallets,
    resetWallets,
  };
}

