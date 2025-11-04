// @ts-nocheck
/**
 * Inject Script - Proporciona window.codecrypto a las páginas web
 * Implementa EIP-1193 y EIP-6963
 * 
 * NOTA: Este archivo NO puede usar imports ni sintaxis TypeScript porque
 * se inyecta directamente en la página web como un script no modular
 */

// Constantes (inline porque no podemos usar imports)
const REQUEST_TIMEOUT = 30000; // 30 segundos

/**
 * Implementación del proveedor Codecrypto según EIP-1193
 */
class CodecryptoProvider {
  eventHandlers;
  isCodecrypto;
  
  constructor() {
    this.eventHandlers = new Map();
    this.isCodecrypto = true;

    // Escuchar mensajes desde el content script
    window.addEventListener('message', (event) => {
      this.handleMessage(event);
    });

    // Periodically check connection
    this.startConnectionCheck();
  }

  isConnected() {
    return true;
  }

  request(args) {
    const requestId =
      Date.now().toString() + Math.random().toString(36).substr(2, 9);

    // Enviar mensaje al content script
    window.postMessage(
      {
        source: 'codecrypto-extension',
        requestId,
        method: args.method,
        params: args.params || [],
      },
      '*'
    );

    // Esperar respuesta
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        window.removeEventListener('message', handler);
        reject(new Error('Request timeout'));
      }, REQUEST_TIMEOUT);

      const handler = (event) => {
        if (
          event.source !== window ||
          !event.data ||
          event.data.source !== 'codecrypto-content' ||
          event.data.requestId !== requestId
        ) {
          return;
        }

        clearTimeout(timeout);
        window.removeEventListener('message', handler);

        if (event.data.success) {
          resolve(event.data.result);
        } else {
          reject(new Error(event.data.error || 'Request failed'));
        }
      };

      window.addEventListener('message', handler);
    });
  }

  on(event, handler) {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set());
    }
    this.eventHandlers.get(event).add(handler);
  }

  removeListener(event, handler) {
    if (this.eventHandlers.has(event)) {
      this.eventHandlers.get(event).delete(handler);
    }
  }

  handleMessage(event) {
    if (
      event.source !== window ||
      !event.data ||
      event.data.source !== 'codecrypto-content'
    ) {
      return;
    }

    // Emitir eventos a los handlers registrados
    if (event.data.type && this.eventHandlers.has(event.data.type)) {
      const eventType = event.data.type;
      const handlers = this.eventHandlers.get(eventType);

      if (!handlers) {
        return;
      }

      // Para accountsChanged, pasar las cuentas como argumento según EIP-1193
      if (eventType === 'accountsChanged') {
        const accounts = event.data.accounts || [];
        handlers.forEach((handler) => {
          handler(accounts);
        });
      } else if (eventType === 'chainChanged') {
        // Para chainChanged, pasar el chainId según EIP-1193
        const chainId = event.data.chainId;
        handlers.forEach((handler) => {
          handler(chainId);
        });
      } else {
        // Para otros eventos, pasar los datos completos
        handlers.forEach((handler) => {
          handler(event.data);
        });
      }
    }
  }

  startConnectionCheck() {
    // Deshabilitado temporalmente para evitar errores
    // TODO: Implementar conexión correcta con background
  }
}

// Proporcionar window.codecrypto
(function () {
  'use strict';

  if (typeof window === 'undefined') {
    return;
  }

  if (window.codecrypto) {
    return;
  }

  const codecryptoProvider = new CodecryptoProvider();

  window.codecrypto = codecryptoProvider;

  // Solo establecer window.ethereum si no existe otra wallet
  if (!window.ethereum) {
    window.ethereum = codecryptoProvider;
  }

  // EIP-6963: Anunciar proveedor para multi-wallet
  // Generar UUID único para esta instancia de wallet (persistente usando storage)
  const generateUUID = () => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  };

  // Intentar obtener UUID persistente del storage, si no existe, generar uno nuevo
  let walletUUID = 'codecrypto-wallet';
  try {
    // Usar un UUID fijo para esta extensión (cada instalación tiene uno único)
    // En una implementación real, esto debería persistirse en chrome.storage
    const storedUUID = localStorage.getItem('codecrypto-wallet-uuid');
    walletUUID = storedUUID || 'codecrypto-' + generateUUID();
    if (!storedUUID) {
      localStorage.setItem('codecrypto-wallet-uuid', walletUUID);
    }
  } catch (e) {
    walletUUID = 'codecrypto-' + generateUUID();
  }

  // Información del proveedor según EIP-6963
  const providerInfo = {
    uuid: walletUUID,
    name: 'Codecrypto Wallet',
    icon:
      'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTYiIGN5PSIxNiIgcj0iMTYiIGZpbGw9IiM2NjdlZWEiLz4KPHBhdGggZD0iTTE2IDEwTDIwIDE0SDE2VjEwWiIgZmlsbD0id2hpdGUiLz4KPHBhdGggZD0iTTE2IDE4TDIwIDIySDE2VjE4WiIgZmlsbD0id2hpdGUiLz4KPC9zdmc+',
    rdns: 'io.codecrypto.wallet',
  };

  // Flag para evitar bucles infinitos
  let isEmitting = false;

  // Función para emitir el evento de registro
  const emitProviderEvent = () => {
    // Evitar bucles infinitos
    if (isEmitting) {
      return;
    }

    isEmitting = true;

    try {
      const registerEvent = new CustomEvent('wallet_registerEthereumProvider', {
        detail: {
          info: providerInfo,
          provider: codecryptoProvider,
        },
      });

      window.dispatchEvent(registerEvent);
    } catch (error) {
      // Silenciar errores si no se puede emitir el evento
      console.warn('[Codecrypto] Error registrando proveedor EIP-6963:', error);
    } finally {
      // Permitir nueva emisión después de un breve delay
      setTimeout(() => {
        isEmitting = false;
      }, 100);
    }
  };

  // Emitir evento inmediatamente al cargar
  emitProviderEvent();

  // También escuchar solicitudes de proveedores (dApps pueden solicitar que nos registremos)
  // Según EIP-6963, cuando una dApp emite 'wallet_registerEthereumProvider',
  // los wallets deben responder emitiendo el evento con su información
  // IMPORTANTE: Verificar que el evento no sea el que nosotros mismos emitimos
  window.addEventListener('wallet_registerEthereumProvider', (event) => {
    // Solo responder si el evento NO contiene nuestro UUID (es decir, viene de otra fuente)
    // o si no tiene detail (solicitud vacía)
    if (
      !event.detail ||
      !event.detail.info ||
      event.detail.info.uuid !== providerInfo.uuid
    ) {
      // Responder a la solicitud emitiendo nuestro evento
      emitProviderEvent();
    }
  });
})();
