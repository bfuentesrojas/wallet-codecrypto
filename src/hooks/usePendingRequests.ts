/**
 * Custom Hook para gestión de solicitudes pendientes
 * Centraliza la lógica de solicitudes pendientes con polling optimizado
 */

import { useState, useEffect, useCallback } from 'react';
import type { PendingRequest } from '../types';
import { sendChromeMessage } from '../utils/chromeMessaging';
import { POLLING_INTERVALS, STORAGE_KEYS } from '../constants';

interface UsePendingRequestsReturn {
  pendingRequests: PendingRequest[];
  isLoading: boolean;
  resumeRequest: (type: 'connect' | 'transaction' | 'sign', requestId: string) => Promise<void>;
  refreshRequests: () => Promise<void>;
}

export function usePendingRequests(): UsePendingRequestsReturn {
  const [pendingRequests, setPendingRequests] = useState<PendingRequest[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadPendingRequests = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await sendChromeMessage<PendingRequest[]>({
        method: 'wallet_getPendingRequests',
      });

      if (Array.isArray(response)) {
        setPendingRequests(response);
      } else {
        setPendingRequests([]);
      }
    } catch (error) {
      console.error('[usePendingRequests] Error loading pending requests:', error);
      setPendingRequests([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const resumeRequest = useCallback(async (
    type: 'connect' | 'transaction' | 'sign',
    requestId: string
  ) => {
    try {
      await sendChromeMessage({
        type: 'RESUME_PENDING_REQUEST',
        data: { type, requestId },
      });

      // Recargar después de un breve delay para actualizar UI
      setTimeout(() => {
        loadPendingRequests();
      }, 500);
    } catch (error) {
      console.error('[usePendingRequests] Error resuming pending request:', error);
      throw error;
    }
  }, [loadPendingRequests]);

  const refreshRequests = useCallback(() => {
    return loadPendingRequests();
  }, [loadPendingRequests]);

  // Cargar solicitudes al montar
  useEffect(() => {
    loadPendingRequests();
  }, [loadPendingRequests]);

  // Listener para cambios en storage - actualizar inmediatamente cuando se resuelven solicitudes
  useEffect(() => {
    const storageListener = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string
    ) => {
      if (areaName === 'local') {
        // Verificar si se eliminaron solicitudes pendientes
        const hasRequestChange =
          (changes[STORAGE_KEYS.PENDING_CONNECT]?.oldValue !== undefined &&
            changes[STORAGE_KEYS.PENDING_CONNECT]?.newValue === undefined) ||
          (changes[STORAGE_KEYS.PENDING_TRANSACTIONS] &&
            Array.isArray(changes[STORAGE_KEYS.PENDING_TRANSACTIONS].oldValue) &&
            changes[STORAGE_KEYS.PENDING_TRANSACTIONS].oldValue.length >
              (changes[STORAGE_KEYS.PENDING_TRANSACTIONS].newValue?.length || 0)) ||
          (changes[STORAGE_KEYS.PENDING_TRANSACTION]?.oldValue !== undefined &&
            changes[STORAGE_KEYS.PENDING_TRANSACTION]?.newValue === undefined) ||
          (changes[STORAGE_KEYS.PENDING_SIGN]?.oldValue !== undefined &&
            changes[STORAGE_KEYS.PENDING_SIGN]?.newValue === undefined);

        if (hasRequestChange) {
          // Una solicitud pendiente fue eliminada, recargar inmediatamente
          loadPendingRequests();
        }
      }
    };

    chrome.storage.onChanged.addListener(storageListener);

    // Recargar solicitudes pendientes periódicamente (fallback)
    const interval = setInterval(() => {
      loadPendingRequests();
    }, POLLING_INTERVALS.PENDING_REQUESTS);

    return () => {
      chrome.storage.onChanged.removeListener(storageListener);
      clearInterval(interval);
    };
  }, [loadPendingRequests]);

  return {
    pendingRequests,
    isLoading,
    resumeRequest,
    refreshRequests,
  };
}

