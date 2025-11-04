/**
 * Custom Hook para gestión de balances
 * Hace polling de todas las wallets cada 5 segundos
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import type { WalletData, Balances } from '../types';
import { sendChromeMessage } from '../utils/chromeMessaging';
import { POLLING_INTERVALS, VALIDATION } from '../constants';

interface UseBalancesReturn {
  balances: Balances;
  loadingBalances: Set<string>;
  loadBalance: (address: string) => Promise<void>;
  refreshAllBalances: () => Promise<void>;
}

export function useBalances(wallets: WalletData[], _selectedWallet: WalletData | null): UseBalancesReturn {
  const [balances, setBalances] = useState<Balances>({});
  const [loadingBalances, setLoadingBalances] = useState<Set<string>>(new Set());
  const loadingBalancesRef = useRef<Set<string>>(new Set());
  const walletsRef = useRef<WalletData[]>(wallets);

  // Actualizar ref cuando cambien las wallets
  useEffect(() => {
    walletsRef.current = wallets;
  }, [wallets]);

  const loadBalance = useCallback(async (address: string) => {
    // Evitar múltiples llamadas simultáneas para la misma dirección
    if (loadingBalancesRef.current.has(address)) {
      return;
    }

    loadingBalancesRef.current.add(address);
    setLoadingBalances(new Set(loadingBalancesRef.current));

    try {
      const result = await sendChromeMessage<string>({
        method: 'eth_getBalance',
        params: [address, 'latest'],
      });

      if (result) {
        // Convertir de Wei a Ether
        const balanceInWei = BigInt(result);
        const balanceInEther = Number(balanceInWei) / 1e18;

        // Actualizar balance solo si cambió para evitar renders innecesarios
        setBalances((prev) => {
          const currentBalance = prev[address];
          const newBalance = balanceInEther.toFixed(VALIDATION.BALANCE_DECIMALS);

          // Solo actualizar si el valor cambió
          if (currentBalance !== newBalance) {
            return { ...prev, [address]: newBalance };
          }
          return prev;
        });
      } else {
        // Si no hay respuesta, mantener el último balance o mostrar 0
        setBalances((prev) => {
          if (!prev[address]) {
            return { ...prev, [address]: '0.000000' };
          }
          return prev;
        });
      }
    } catch (error) {
      // Silenciar error - el nodo RPC no está disponible, mantener último balance conocido
      setBalances((prev) => {
        if (!prev[address]) {
          return { ...prev, [address]: '0.000000' };
        }
        return prev;
      });
    } finally {
      // Remover el flag de carga
      loadingBalancesRef.current.delete(address);
      setLoadingBalances(new Set(loadingBalancesRef.current));
    }
  }, []);

  const refreshAllBalances = useCallback(async () => {
    const validWallets = walletsRef.current.filter((wallet) => wallet && wallet.address);
    await Promise.all(validWallets.map((wallet) => loadBalance(wallet.address)));
  }, [loadBalance]);

  // Polling continuo: actualizar todas las wallets cada 5 segundos
  useEffect(() => {
    if (wallets.length === 0) {
      return;
    }

    // Cargar balances iniciales inmediatamente
    const validWallets = wallets.filter((wallet) => wallet && wallet.address);
    validWallets.forEach((wallet) => {
      loadBalance(wallet.address);
    });

    // Configurar polling para todas las wallets
    const intervalId = setInterval(() => {
      const currentWallets = walletsRef.current.filter((wallet) => wallet && wallet.address);
      currentWallets.forEach((wallet) => {
        loadBalance(wallet.address);
      });
    }, POLLING_INTERVALS.BALANCES);

    return () => {
      clearInterval(intervalId);
    };
  }, [wallets, loadBalance]);

  return {
    balances,
    loadingBalances,
    loadBalance,
    refreshAllBalances,
  };
}

