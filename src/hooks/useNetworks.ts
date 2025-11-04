/**
 * Custom Hook para gestión de redes
 */

import { useState, useEffect, useCallback } from 'react';
import type { NetworkInfo } from '../types';
import { sendChromeMessage, getChromeStorage } from '../utils/chromeMessaging';
import { STORAGE_KEYS } from '../constants';

interface UseNetworksReturn {
  activeNetwork: NetworkInfo | null;
  allNetworks: Record<string, NetworkInfo>;
  switchNetwork: (chainId: string) => Promise<void>;
  loadActiveNetwork: () => Promise<void>;
  loadAllNetworks: () => Promise<void>;
}

export function useNetworks(): UseNetworksReturn {
  const [activeNetwork, setActiveNetwork] = useState<NetworkInfo | null>(null);
  const [allNetworks, setAllNetworks] = useState<Record<string, NetworkInfo>>({});

  const loadActiveNetwork = useCallback(async () => {
    try {
      const result = await getChromeStorage([STORAGE_KEYS.ACTIVE_NETWORK]);
      const network = result.activeNetwork;
      if (network && typeof network === 'object' && 'chainId' in network) {
        setActiveNetwork(network as NetworkInfo);
      } else {
        setActiveNetwork(null);
      }
    } catch (error) {
      console.error('[useNetworks] Error loading active network:', error);
      setActiveNetwork(null);
    }
  }, []);

  const loadAllNetworks = useCallback(async () => {
    try {
      const response = await sendChromeMessage<Record<string, NetworkInfo>>({
        method: 'wallet_getNetworks',
      });
      
      if (response) {
        setAllNetworks(response);
      }
    } catch (error) {
      console.error('[useNetworks] Error loading networks:', error);
    }
  }, []);

  const switchNetwork = useCallback(async (chainId: string) => {
    try {
      const response = await sendChromeMessage({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId }],
      });

      if (response !== undefined) {
        await loadActiveNetwork();
      }
      
      return response;
    } catch (error) {
      console.error('[useNetworks] Error switching network:', error);
      throw error;
    }
  }, [loadActiveNetwork]);

  // Cargar redes al montar
  useEffect(() => {
    loadActiveNetwork();
    loadAllNetworks();
  }, [loadActiveNetwork, loadAllNetworks]);

  return {
    activeNetwork,
    allNetworks,
    switchNetwork,
    loadActiveNetwork,
    loadAllNetworks,
  };
}

