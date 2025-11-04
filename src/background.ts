// Background Service Worker - Maneja la lógica de fondo de la extensión

import { generateWallet, importWalletFromMnemonic, getBalance, sendTransaction, signMessage, signTypedData, createProvider, DEFAULT_RPC_URL } from './wallet'
import { Logger } from './utils/logger'
import { 
  getActiveNetwork, 
  setActiveNetwork, 
  addNetwork, 
  getAllNetworks,
  validateNetworkInfo,
  type NetworkInfo
} from './utils/networks'

interface Message {
  type: string;
  method?: string;
  params?: any[];
  data?: any;
  injectRequestId?: string; // RequestId del inject script
}

// Chain ID por defecto: Localhost (31337 = 0x7a69) - Se sobrescribirá con la red activa
const DEFAULT_CHAIN_ID = '0x7a69'

// Inicializar red por defecto al cargar el service worker
chrome.runtime.onStartup.addListener(() => {
  initializeDefaultNetwork();
});

chrome.runtime.onInstalled.addListener(() => {
  initializeDefaultNetwork();
});

// También inicializar inmediatamente
initializeDefaultNetwork();

async function initializeDefaultNetwork() {
  try {
    const result = await chrome.storage.local.get(['activeNetwork']);
    if (!result.activeNetwork) {
      // Si no hay red activa, establecer localhost por defecto
      const defaultNetwork: NetworkInfo = {
        chainId: DEFAULT_CHAIN_ID,
        chainName: 'Localhost',
        nativeCurrency: {
          name: 'Ether',
          symbol: 'ETH',
          decimals: 18,
        },
        rpcUrls: ['http://localhost:8545'],
        blockExplorerUrls: [],
      };
      await setActiveNetwork(defaultNetwork);
    }
  } catch (error) {
    console.error('[Background] Error initializing default network:', error);
  }
}

/**
 * Notifica a todos los tabs activos cuando cambia la cuenta activa
 * Emite el evento accountsChanged según EIP-1193
 */
async function notifyAccountsChanged() {
  try {
    // Obtener la cuenta activa actual
    const result = await chrome.storage.local.get(['wallets', 'selectedWallet', 'connectedAccount']);
    const selectedWallet = result.selectedWallet || (result.wallets?.length > 0 ? result.wallets[0] : null);
    const connectedAccount = result.connectedAccount;
    
    // Determinar qué cuenta usar (connectedAccount tiene prioridad, luego selectedWallet)
    const activeAccount = connectedAccount || selectedWallet?.address || null;
    const accounts = activeAccount ? [activeAccount] : [];
    
    // Log de evento
    Logger.logEvent('accountsChanged', { accounts });
    
    // Obtener todos los tabs activos
    const tabs = await chrome.tabs.query({});
    
    // Enviar evento accountsChanged a cada tab
    for (const tab of tabs) {
      if (tab.id) {
        try {
          await chrome.tabs.sendMessage(tab.id, {
            type: 'accountsChanged',
            accounts: accounts
          });
        } catch (error) {
          // Ignorar errores (tab puede no tener content script o estar cerrado)
        }
      }
    }
  } catch (error) {
    Logger.logError('[Background] Error notifying accountsChanged', error);
  }
}

// Mapa para almacenar solicitudes de conexión pendientes
const pendingConnectRequests = new Map<string, { 
  responseCallback: (response: any) => void;
  tabId?: number;
  injectRequestId?: string;
}>();

// Mapa para almacenar solicitudes de transacciones pendientes
const pendingTransactionRequests = new Map<string, { 
  responseCallback: (response: any) => void;
  tabId?: number;
  injectRequestId?: string;
}>();

// Mapa para almacenar solicitudes de firma pendientes
const pendingSignRequests = new Map<string, { 
  responseCallback: (response: any) => void;
  tabId?: number;
  injectRequestId?: string;
}>();

/**
 * Actualiza el badge del icono de la extensión con el número de solicitudes pendientes
 * Requisito 29: Badge Contador
 */
async function updateBadge() {
  try {
    const totalPending = pendingConnectRequests.size + 
                        pendingTransactionRequests.size + 
                        pendingSignRequests.size;
    
    if (totalPending > 0) {
      // Mostrar número de solicitudes pendientes
      await chrome.action.setBadgeText({
        text: totalPending > 99 ? '99+' : totalPending.toString()
      });
      
      // Color rojo para indicar acción requerida
      await chrome.action.setBadgeBackgroundColor({
        color: '#dc3545' // Rojo para alertar
      });
    } else {
      // Limpiar badge cuando no hay solicitudes pendientes
      await chrome.action.setBadgeText({ text: '' });
    }
  } catch (error) {
    console.error('[Background] Error updating badge:', error);
  }
}

/**
 * Muestra una notificación del sistema cuando hay una nueva solicitud
 * Requisito 30: Notificaciones Chrome
 */
async function showNotification(
  type: 'connect' | 'transaction' | 'sign',
  origin: string,
  details?: string
) {
  try {
    let title = '';
    let message = '';
    let notificationId = '';
    
    switch (type) {
      case 'connect':
        title = '🔌 Solicitud de Conexión';
        message = `${origin} solicita conectar con tu wallet`;
        notificationId = `connect_${Date.now()}`;
        break;
      
      case 'transaction':
        title = '📤 Solicitud de Transacción';
        message = `${origin} solicita enviar una transacción`;
        notificationId = `tx_${Date.now()}`;
        break;
      
      case 'sign':
        title = '✍️ Solicitud de Firma';
        message = `${origin} solicita firmar un mensaje`;
        notificationId = `sign_${Date.now()}`;
        break;
    }
    
    if (details) {
      message += `\n${details}`;
    }
    
    // Preparar opciones de notificación
    // Intentar usar icono del manifest como fallback
    const iconPath = chrome.runtime.getURL('public/vite.svg');
    
    const notificationOptions: any = {
      type: 'basic',
      title: title,
      message: message,
      priority: 2, // Alta prioridad
      requireInteraction: false, // No requerir interacción (se puede cerrar automáticamente)
      iconUrl: iconPath
    };
    
    // Intentar crear la notificación, si falla el icono, usar icono del manifest
    try {
      await chrome.notifications.create(notificationId, notificationOptions);
    } catch (iconError: any) {
      // Si el error es por el icono, intentar con icono del manifest o sin icono
      if (iconError?.message?.includes('icon') || iconError?.message?.includes('image') || iconError?.message?.includes('Unable to download')) {
        // Intentar usar el icono del manifest (si está disponible)
        const manifestIcon = chrome.runtime.getManifest().icons?.[16] || chrome.runtime.getManifest().icons?.[48];
        if (manifestIcon) {
          notificationOptions.iconUrl = chrome.runtime.getURL(manifestIcon);
        } else {
          // Si no hay icono en manifest, usar data URL simple (pixel transparente)
          notificationOptions.iconUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
        }
        try {
          await chrome.notifications.create(notificationId, notificationOptions);
        } catch (retryError) {
          // Si aún falla, simplemente continuar - no es crítico
          console.warn('[Background] Could not create notification, continuing without it');
        }
      } else {
        throw iconError; // Re-lanzar si es otro tipo de error
      }
    }
    
    Logger.logSystem(`Notificación mostrada: ${type} desde ${origin}`);
  } catch (error) {
    // Si falla la notificación, no es crítico - el popup ya se abrió
    // No loggear el error para no spammear la consola, pero continuar normalmente
    console.warn('[Background] Error showing notification (non-critical):', error instanceof Error ? error.message : 'Unknown error');
  }
}

// Función para sincronizar Maps desde storage (útil cuando se recarga el service worker)
async function syncMapsFromStorage() {
  try {
    const result = await chrome.storage.local.get([
      'pendingConnectRequest',
      'pendingTransactionRequests',
      'pendingSignRequest'
    ]);
    
    // Limpiar Maps primero
    pendingConnectRequests.clear();
    pendingTransactionRequests.clear();
    pendingSignRequests.clear();
    
    // Reconstruir Maps desde storage (solo para mantener contador, no callbacks)
    // Los callbacks no se pueden restaurar porque se pierden al recargar el service worker
    if (result.pendingConnectRequest) {
      // No podemos restaurar el callback, pero mantenemos el contador correcto
      // El callback se perderá, pero la solicitud seguirá visible en UI
    }
    
    // Transacciones (ahora array)
    const transactionRequests = result.pendingTransactionRequests || [];
    transactionRequests.forEach((req: any) => {
      // Crear entrada dummy en Map solo para contador
      pendingTransactionRequests.set(req.id, {
        responseCallback: () => {}, // Callback dummy - se perderá al recargar
        tabId: req.tabId,
        injectRequestId: req.injectRequestId,
      });
    });
    
    if (result.pendingSignRequest) {
      // Similar a conexión
    }
  } catch (error) {
    console.error('[Background] Error syncing maps from storage:', error);
  }
}

// Inicializar badge después de que todos los Maps estén declarados
// Se ejecuta después de la declaración de pendingConnectRequests, pendingTransactionRequests, pendingSignRequests
setTimeout(async () => {
  await syncMapsFromStorage();
  await updateBadge();
}, 0);

// Escuchar mensajes desde content scripts y popup
chrome.runtime.onMessage.addListener((message: Message, _sender: any, sendResponse: (response: any) => void) => {

  // Manejar solicitudes EIP-1193 desde el inject script
  if (message.method) {
    // Para eth_requestAccounts, manejar directamente
    if (message.method === 'eth_requestAccounts') {
      handleEthRequestAccounts(sendResponse, _sender, message.injectRequestId).catch((error) => {
        console.error('[Background] Error in handleEthRequestAccounts:', error);
        try {
          sendResponse({
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        } catch (e) {
          console.error('[Background] Error sending error response:', e);
        }
      });
      return true; // Mantener canal abierto
    }
    
    // Para otros métodos, ejecutar normalmente
    handleEthereumRequest(message, sendResponse, _sender).catch((error) => {
      console.error('[Background] Error in handleEthereumRequest:', error);
      // Solo enviar error si no es un método asíncrono que abre popup
      const asyncMethods = ['eth_requestAccounts', 'eth_sendTransaction', 'eth_signTypedData_v4'];
      if (!asyncMethods.includes(message.method || '')) {
        try {
          sendResponse({
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        } catch (e) {
          // Canal ya cerrado, ignorar
        }
      }
    });
    return true; // Mantener canal abierto para respuesta asíncrona
  }
  
  // Manejar otros mensajes
  if (message.type) {
    switch (message.type) {
    case 'GET_WALLETS':
      handleGetWallets(sendResponse).catch((error) => {
        console.error('[Background] Error in handleGetWallets:', error);
        sendResponse({
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      });
      return true;
    case 'CREATE_WALLET':
      handleCreateWallet(sendResponse).catch((error) => {
        console.error('[Background] Error in handleCreateWallet:', error);
        sendResponse({
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      });
      return true;
    case 'IMPORT_WALLET':
      handleImportWallet(message.data?.mnemonic || message.data, sendResponse).catch((error) => {
        console.error('[Background] Error in handleImportWallet:', error);
        sendResponse({
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      });
      return true;
    case 'SELECT_WALLET':
      handleSelectWallet(message.data?.address || message.data, sendResponse).catch((error) => {
        console.error('[Background] Error in handleSelectWallet:', error);
        sendResponse({
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      });
      return true;
    case 'CONNECT_CONFIRM':
      handleConnectConfirm(message.data?.requestId, message.data?.account, message.data?.approved).catch((error) => {
        console.error('[Background] Error in handleConnectConfirm:', error);
      });
      return false; // No se espera respuesta
    case 'TX_CONFIRM':
      handleTransactionConfirm(message.data?.requestId, message.data?.approved).catch((error) => {
        console.error('[Background] Error in handleTransactionConfirm:', error);
      });
      return false; // No se espera respuesta
    case 'SIGN_CONFIRM':
      handleSignConfirm(message.data?.requestId, message.data?.approved).catch((error) => {
        console.error('[Background] Error in handleSignConfirm:', error);
      });
      return false; // No se espera respuesta
    case 'RESUME_PENDING_REQUEST':
      handleResumePendingRequest(message.data?.type, message.data?.requestId).catch((error) => {
        console.error('[Background] Error in handleResumePendingRequest:', error);
      });
      return false; // No se espera respuesta
    default:
      return false;
    }
  }
  
  return false;
});

async function handleEthereumRequest(message: Message, sendResponse: (response: any) => void, senderInfo?: any): Promise<void> {
  try {
    // Log de llamada al proveedor
    Logger.logProviderCall(message.method || 'unknown', message.params);
    
    switch (message.method) {
      case 'eth_requestAccounts':
        // NO enviar respuesta aquí - el popup lo hará
        await handleEthRequestAccounts(sendResponse, senderInfo, message.injectRequestId);
        return; // Retornar sin llamar a sendResponse

      case 'eth_accounts':
        await handleEthAccounts(sendResponse);
        break;

      case 'eth_chainId':
        await handleEthChainId(sendResponse);
        break;

      case 'wallet_switchEthereumChain':
        await handleWalletSwitchEthereumChain(message.params || [], sendResponse, senderInfo);
        return; // Respuesta asíncrona

      case 'wallet_addEthereumChain':
        await handleWalletAddEthereumChain(message.params || [], sendResponse, senderInfo);
        return; // Respuesta asíncrona

      case 'eth_getBalance':
        await handleEthGetBalance(message.params || [], sendResponse);
        break;

      case 'eth_sendTransaction':
        // NO enviar respuesta aquí - el popup lo hará
        await handleEthSendTransaction(message.params || [], sendResponse, senderInfo, message.injectRequestId);
        return; // Retornar sin llamar a sendResponse

      case 'personal_sign':
        await handlePersonalSign(message.params || [], sendResponse);
        break;

      case 'eth_signTypedData_v4':
        // NO enviar respuesta aquí - el popup lo hará
        await handleEthSignTypedDataV4(message.params || [], sendResponse, senderInfo, message.injectRequestId);
        return; // Retornar sin llamar a sendResponse

      case 'wallet_getTransactionHistory':
        await handleGetTransactionHistory(sendResponse);
        break;

      case 'wallet_getSignatureHistory':
        await handleGetSignatureHistory(sendResponse);
        break;

      case 'wallet_getNetworks':
        await handleGetNetworks(sendResponse);
        break;

      case 'wallet_getAllAccounts':
        await handleGetAllAccounts(sendResponse);
        break;

      case 'wallet_getPendingRequests':
        await handleGetPendingRequests(sendResponse);
        break;

      default:
        const errorMsg = `Método no soportado: ${message.method}`;
        Logger.logError(errorMsg);
        sendResponse({
          success: false,
          error: errorMsg,
        });
    }
  } catch (error) {
    // Log de error
    Logger.logError(`Error en handleEthereumRequest: ${message.method}`, error);
    
    // Solo enviar error si no es un método asíncrono que abre popup
    const asyncMethods = ['eth_requestAccounts', 'eth_sendTransaction', 'eth_signTypedData_v4'];
    if (!asyncMethods.includes(message.method || '')) {
      sendResponse({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}

async function handleEthRequestAccounts(sendResponse: (response: any) => void, senderInfo?: any, injectRequestId?: string) {
  // SIEMPRE abrir popup para aprobación del usuario
  const result = await chrome.storage.local.get(['wallets', 'selectedWallet']);
  const wallets = result.wallets || [];

  if (wallets.length === 0) {
    sendResponse({
      success: false,
      error: 'No hay wallets disponibles',
    });
    return;
  }

  // SIEMPRE abrir popup para aprobación del usuario
  // Generar ID único para esta solicitud
  const requestId = `connect_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  // Capturar información del origen y el tab
  let originInfo = 'unknown';
  let tabId: number | undefined = undefined;
  try {
    const origin = senderInfo?.tab?.url || senderInfo?.url || 'unknown';
    originInfo = new URL(origin).origin;
    tabId = senderInfo?.tab?.id;
  } catch (e) {
    console.error('Error parsing origin:', e);
  }
  
  // Almacenar la solicitud con el callback, tab ID y el requestId del inject script
  pendingConnectRequests.set(requestId, {
    responseCallback: sendResponse,
    tabId: tabId,
    injectRequestId: injectRequestId,
  });
  
  // Guardar información de la solicitud en storage
  await chrome.storage.local.set({ 
    pendingConnectRequest: {
      id: requestId,
      origin: originInfo,
      timestamp: Date.now(),
      tabId: tabId,
      injectRequestId: injectRequestId, // Guardar también aquí
    }
  });

  // Actualizar badge y mostrar notificación
  await updateBadge();
  await showNotification('connect', originInfo);

  // Abrir ventana de conexión
  const connectUrl = chrome.runtime.getURL('connect.html');
  chrome.windows.create({
    url: connectUrl,
    type: 'popup',
    width: 400,
    height: 600,
  });
  
  // IMPORTANTE: No enviar respuesta inmediatamente
  // El canal se mantendrá abierto porque retornamos true en el listener
  // La respuesta real se enviará cuando el usuario confirme desde el popup
}

// Manejar confirmación de conexión desde el popup
async function handleConnectConfirm(requestId: string, account: string, approved: boolean) {
  const request = pendingConnectRequests.get(requestId);
  
  if (!request) {
    // Verificar si la solicitud ya fue procesada (existe en storage pero no en Map)
    const storageResult = await chrome.storage.local.get(['pendingConnectRequest']);
    if (storageResult.pendingConnectRequest?.id === requestId) {
      // La solicitud está en storage pero no en Map - probablemente ya fue procesada
      // Limpiar storage de todos modos
      await chrome.storage.local.remove('pendingConnectRequest');
      await updateBadge();
    }
    console.error('[Background] No pending request found:', requestId);
    return;
  }
  
  const response = approved 
    ? { success: true, result: [account] }
    : { success: false, error: 'Connection rejected by user' };
  
  // Guardar la cuenta conectada en storage
  if (approved) {
    await chrome.storage.local.set({
      connectedAccount: account
    });
  } else {
    await chrome.storage.local.remove('connectedAccount');
  }
  
  // Enviar mensaje directamente al tab con el injectRequestId correcto
  if (request.tabId) {
    try {
      await chrome.tabs.sendMessage(request.tabId, {
        type: 'CONNECT_CONFIRMED',
        requestId: request.injectRequestId, // Incluir el requestId del inject script
        ...response
      });
    } catch (tabError) {
      console.error('[Background] Error sending tab message:', tabError);
    }
  }
  
  // Eliminar del Map inmediatamente para evitar procesamiento duplicado
  pendingConnectRequests.delete(requestId);
  
  // Notificar cambio de cuenta a todas las páginas
  if (approved) {
    await notifyAccountsChanged();
  }
  
  // Limpiar datos de conexión pendiente del storage (IMPORTANTE: debe ser lo último)
  await chrome.storage.local.remove('pendingConnectRequest');
  
  // Actualizar badge después de resolver solicitud
  await updateBadge();
}

async function handleEthAccounts(sendResponse: (response: any) => void) {
  const result = await chrome.storage.local.get(['wallets', 'selectedWallet']);
  const wallets = result.wallets || [];
  const selectedWallet = result.selectedWallet || (wallets.length > 0 ? wallets[0] : null);
  const accounts = selectedWallet ? [selectedWallet.address] : [];

  const response = {
    success: true,
    result: accounts,
  };
  
  // Log del resultado
  Logger.logProviderCall('eth_accounts', [], accounts);
  
  sendResponse(response);
}

async function handleEthChainId(sendResponse: (response: any) => void) {
  try {
    const activeNetwork = await getActiveNetwork();
    const chainId = activeNetwork.chainId;
    
    const response = {
      success: true,
      result: chainId,
    };
    
    // Log del resultado
    Logger.logProviderCall('eth_chainId', [], chainId);
    
    sendResponse(response);
  } catch (error) {
    Logger.logError('[Background] Error getting chain ID', error);
  sendResponse({
    success: true,
      result: DEFAULT_CHAIN_ID, // Fallback
    });
  }
}

// Manejar cambio de red (wallet_switchEthereumChain)
async function handleWalletSwitchEthereumChain(
  params: any[],
  sendResponse: (response: any) => void,
  _senderInfo?: any
) {
  try {
    const chainIdParam = params[0];
    if (!chainIdParam || !chainIdParam.chainId) {
      sendResponse({
        success: false,
        error: {
          code: -32602,
          message: 'Invalid params: chainId is required',
        },
      });
      return;
    }

    const requestedChainId = chainIdParam.chainId;
    
    // Verificar que la red existe
    const allNetworks = await getAllNetworks();
    const targetNetwork = allNetworks[requestedChainId];

    if (!targetNetwork) {
      // Red no encontrada - retornar error según EIP-3326
      sendResponse({
        success: false,
        error: {
          code: 4902,
          message: `Unrecognized chain ID: ${requestedChainId}. Try adding the chain using wallet_addEthereumChain first.`,
        },
      });
      return;
    }

    // Cambiar a la red solicitada
    await setActiveNetwork(targetNetwork);
    
    Logger.logSystem(`Red cambiada a: ${targetNetwork.chainName} (${requestedChainId})`);

    // Notificar cambio de red a todas las pestañas
    await notifyChainChanged(requestedChainId);
  
  sendResponse({
    success: true,
      result: null,
    });
  } catch (error) {
    Logger.logError('[Background] Error switching network', error);
    sendResponse({
      success: false,
      error: {
        code: -32603,
        message: error instanceof Error ? error.message : 'Internal error',
      },
    });
  }
}

// Manejar agregar nueva red (wallet_addEthereumChain)
async function handleWalletAddEthereumChain(
  params: any[],
  sendResponse: (response: any) => void,
  _senderInfo?: any
) {
  try {
    const networkParams = params[0];
    
    if (!networkParams) {
      sendResponse({
        success: false,
        error: {
          code: -32602,
          message: 'Invalid params: network information is required',
        },
      });
      return;
    }

    // Validar información de red
    if (!validateNetworkInfo(networkParams)) {
      sendResponse({
        success: false,
        error: {
          code: -32602,
          message: 'Invalid network parameters',
        },
      });
      return;
    }

    // Crear objeto de red
    const newNetwork: NetworkInfo = {
      chainId: networkParams.chainId,
      chainName: networkParams.chainName,
      nativeCurrency: networkParams.nativeCurrency,
      rpcUrls: networkParams.rpcUrls || [],
      blockExplorerUrls: networkParams.blockExplorerUrls || [],
    };

    // Agregar red
    await addNetwork(newNetwork);
    
    Logger.logSystem(`Red agregada: ${newNetwork.chainName} (${newNetwork.chainId})`);

    // Si es la primera red o se solicita, cambiar a ella automáticamente
    const activeNetwork = await getActiveNetwork();
    if (activeNetwork.chainId === DEFAULT_CHAIN_ID || networkParams.chainId) {
      await setActiveNetwork(newNetwork);
      await notifyChainChanged(newNetwork.chainId);
    }

    sendResponse({
      success: true,
      result: null,
    });
  } catch (error) {
    Logger.logError('[Background] Error adding network', error);
    sendResponse({
      success: false,
      error: {
        code: -32603,
        message: error instanceof Error ? error.message : 'Internal error',
      },
    });
  }
}

// Notificar cambio de red a todas las pestañas
async function notifyChainChanged(newChainId: string) {
  try {
    Logger.logEvent('chainChanged', { chainId: newChainId });
    
    // Obtener todos los tabs activos
    const tabs = await chrome.tabs.query({});
    
    // Enviar evento chainChanged a cada tab
    for (const tab of tabs) {
      if (tab.id) {
        try {
          await chrome.tabs.sendMessage(tab.id, {
            type: 'chainChanged',
            chainId: newChainId,
          });
        } catch (error) {
          // Ignorar errores (tab puede no tener content script o estar cerrado)
        }
      }
    }
  } catch (error) {
    Logger.logError('[Background] Error notifying chainChanged', error);
  }
}

async function handleGetTransactionHistory(sendResponse: (response: any) => void) {
  try {
    const history = await Logger.getTransactionHistory();
    sendResponse({
      success: true,
      result: history,
    });
  } catch (error) {
    Logger.logError('Error getting transaction history', error);
    sendResponse({
      success: false,
      error: error instanceof Error ? error.message : 'Error getting transaction history',
    });
  }
}

async function handleGetSignatureHistory(sendResponse: (response: any) => void) {
  try {
    const history = await Logger.getSignatureHistory();
    sendResponse({
      success: true,
      result: history,
    });
  } catch (error) {
    Logger.logError('Error getting signature history', error);
    sendResponse({
      success: false,
      error: error instanceof Error ? error.message : 'Error getting signature history',
    });
  }
}

async function handleGetNetworks(sendResponse: (response: any) => void) {
  try {
    const networks = await getAllNetworks();
    sendResponse({
      success: true,
      result: networks,
    });
  } catch (error) {
    Logger.logError('Error getting networks', error);
    sendResponse({
      success: false,
      error: error instanceof Error ? error.message : 'Error getting networks',
    });
  }
}

async function handleGetAllAccounts(sendResponse: (response: any) => void) {
  try {
    const result = await chrome.storage.local.get(['wallets']);
    const wallets = result.wallets || [];
    // Extraer todas las direcciones de todas las wallets
    const allAccounts = wallets.map((wallet: any) => wallet.address).filter(Boolean);
    
    sendResponse({
      success: true,
      result: allAccounts,
    });
  } catch (error) {
    Logger.logError('Error getting all accounts', error);
    sendResponse({
      success: false,
      error: error instanceof Error ? error.message : 'Error getting all accounts',
    });
  }
}

/**
 * Obtiene información sobre las solicitudes pendientes almacenadas en storage
 * Permite al usuario retomar solicitudes desde el popup principal
 */
async function handleGetPendingRequests(sendResponse: (response: any) => void) {
  try {
    const result = await chrome.storage.local.get([
      'pendingConnectRequest',
      'pendingTransactionRequest',
      'pendingTransactionRequests', // Formato nuevo (array)
      'pendingSignRequest'
    ]);
    
    console.log('[Background] handleGetPendingRequests - Storage result:', {
      pendingConnectRequest: !!result.pendingConnectRequest,
      pendingTransactionRequest: !!result.pendingTransactionRequest,
      pendingTransactionRequests: Array.isArray(result.pendingTransactionRequests) ? result.pendingTransactionRequests.length : 'not array',
      pendingSignRequest: !!result.pendingSignRequest
    });
    
    const pendingRequests: Array<{
      type: 'connect' | 'transaction' | 'sign';
      id: string;
      origin: string;
      timestamp: number;
      data?: any;
    }> = [];
    
    if (result.pendingConnectRequest) {
      pendingRequests.push({
        type: 'connect',
        id: result.pendingConnectRequest.id,
        origin: result.pendingConnectRequest.origin,
        timestamp: result.pendingConnectRequest.timestamp,
      });
    }
    
    // Obtener todas las solicitudes de transacción (ahora es un array)
    const transactionRequests = result.pendingTransactionRequests || [];
    console.log('[Background] Transaction requests from array:', transactionRequests.length);
    transactionRequests.forEach((req: any) => {
      pendingRequests.push({
        type: 'transaction',
        id: req.id,
        origin: req.origin,
        timestamp: req.timestamp,
        data: req.data,
      });
    });
    
    // Mantener compatibilidad con formato antiguo (objeto único)
    if (result.pendingTransactionRequest && transactionRequests.length === 0) {
      console.log('[Background] Using old format transaction request');
      pendingRequests.push({
        type: 'transaction',
        id: result.pendingTransactionRequest.id,
        origin: result.pendingTransactionRequest.origin,
        timestamp: result.pendingTransactionRequest.timestamp,
        data: result.pendingTransactionRequest.data,
      });
    }
    
    if (result.pendingSignRequest) {
      pendingRequests.push({
        type: 'sign',
        id: result.pendingSignRequest.id,
        origin: result.pendingSignRequest.origin,
        timestamp: result.pendingSignRequest.timestamp,
        data: result.pendingSignRequest.data,
      });
    }
    
    console.log('[Background] Total pending requests:', pendingRequests.length);
    
    sendResponse({
      success: true,
      result: pendingRequests,
    });
  } catch (error) {
    Logger.logError('Error getting pending requests', error);
    sendResponse({
      success: false,
      error: error instanceof Error ? error.message : 'Error getting pending requests',
    });
  }
}

/**
 * Abre la ventana de confirmación para una solicitud pendiente específica
 */
async function handleResumePendingRequest(requestType: 'connect' | 'transaction' | 'sign', requestId: string) {
  try {
    // Guardar temporalmente el requestId para que la ventana pueda identificarlo
    await chrome.storage.local.set({
      [`current${requestType.charAt(0).toUpperCase() + requestType.slice(1)}RequestId`]: requestId
    });
    
    let url: string;
    
    switch (requestType) {
      case 'connect':
        url = chrome.runtime.getURL('connect.html');
        break;
      case 'transaction':
        url = chrome.runtime.getURL('transaction.html');
        break;
      case 'sign':
        url = chrome.runtime.getURL('sign-message.html');
        break;
      default:
        throw new Error('Unknown request type');
    }
    
    await chrome.windows.create({
      url: url,
      type: 'popup',
      width: requestType === 'connect' ? 400 : 450,
      height: requestType === 'sign' ? 600 : 550,
    });
  } catch (error) {
    console.error('[Background] Error resuming pending request:', error);
    throw error;
  }
}

async function handleEthGetBalance(params: any[], sendResponse: (response: any) => void) {
  try {
    // Obtener la dirección del primer parámetro
    const address = params[0];
    if (!address) {
      const error = 'Address parameter required';
      Logger.logError(error);
      sendResponse({
        success: false,
        error,
      });
      return;
    }

    Logger.logProviderCall('eth_getBalance', params);
    
    // Obtener la red activa para usar su RPC
    const activeNetwork = await getActiveNetwork();
    const rpcUrl = activeNetwork.rpcUrls[0] || DEFAULT_RPC_URL;
    
    // Obtener balance real desde el RPC (usando import estático)
    const balanceWei = await getBalance(address, rpcUrl);
    
    // Convertir a formato hex si no lo está ya
    const balanceHex = balanceWei.startsWith('0x') 
      ? balanceWei 
      : '0x' + BigInt(balanceWei).toString(16);
    
    Logger.logProviderCall('eth_getBalance', params, balanceHex);
    
    sendResponse({
      success: true,
      result: balanceHex,
    });
  } catch (error) {
    Logger.logError('[Background] Error getting balance', error);
    // Si hay error, retornar balance 0 en lugar de aleatorio
    sendResponse({
      success: true,
      result: '0x0',
    });
  }
}

async function handleEthSendTransaction(params: any[], sendResponse: (response: any) => void, senderInfo?: any, injectRequestId?: string) {
  // Generar ID único para esta solicitud
  const requestId = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // Capturar información del origen y el tab
  let originInfo = 'unknown';
  let tabId: number | undefined = undefined;
  try {
    const origin = senderInfo?.tab?.url || senderInfo?.url || 'unknown';
    originInfo = new URL(origin).origin;
    tabId = senderInfo?.tab?.id;
  } catch (e) {
    console.error('Error parsing origin:', e);
  }

  // Extraer datos de la transacción
  const txData = params[0];
  
  // Almacenar la solicitud
  pendingTransactionRequests.set(requestId, {
    responseCallback: sendResponse,
    tabId: tabId,
    injectRequestId: injectRequestId,
  });

  // Guardar información de la solicitud en storage (mantener todas las solicitudes)
  const storageResult = await chrome.storage.local.get(['pendingTransactionRequests']);
  const existingRequests = storageResult.pendingTransactionRequests || [];
  existingRequests.push({
      id: requestId,
      origin: originInfo,
      timestamp: Date.now(),
      tabId: tabId,
      injectRequestId: injectRequestId,
      data: txData,
  });
  await chrome.storage.local.set({
    pendingTransactionRequests: existingRequests
  });

  // Actualizar badge y mostrar notificación
  await updateBadge();
  
  // Preparar detalles de la transacción para la notificación
  const txValue = txData.value ? BigInt(txData.value) : BigInt(0);
  const txValueEth = Number(txValue) / Math.pow(10, 18);
  const txDetails = `Monto: ${txValueEth.toFixed(6)} ETH\nDestino: ${txData.to?.slice(0, 10)}...${txData.to?.slice(-8) || ''}`;
  
  await showNotification('transaction', originInfo, txDetails);
  
  // Guardar temporalmente el requestId para que Transaction.tsx pueda identificarlo
  await chrome.storage.local.set({
    currentTransactionRequestId: requestId
  });

  // Abrir ventana de autorización de transacción
  const transactionUrl = chrome.runtime.getURL('transaction.html');
  chrome.windows.create({
    url: transactionUrl,
    type: 'popup',
    width: 450,
    height: 550,
  });

  // No enviar respuesta inmediatamente - el canal se mantendrá abierto
}

async function handleTransactionConfirm(requestId: string, approved: boolean) {
  const request = pendingTransactionRequests.get(requestId);

  if (!request) {
    // Verificar si la solicitud ya fue procesada (existe en storage pero no en Map)
    const storageResult = await chrome.storage.local.get(['pendingTransactionRequests']);
    const existingRequests = storageResult.pendingTransactionRequests || [];
    const requestIndex = existingRequests.findIndex((r: any) => r.id === requestId);
    if (requestIndex !== -1) {
      // La solicitud está en storage pero no en Map - probablemente ya fue procesada
      // Limpiar del storage
      existingRequests.splice(requestIndex, 1);
      await chrome.storage.local.set({
        pendingTransactionRequests: existingRequests
      });
      await updateBadge();
    }
    console.error('[Background] No pending transaction request found:', requestId);
    return;
  }

  // Eliminar del Map inmediatamente para evitar procesamiento duplicado
  pendingTransactionRequests.delete(requestId);

  let response: any;
  
  // Obtener datos de la transacción del storage fuera del try para que esté disponible en catch
  const result = await chrome.storage.local.get(['pendingTransactionRequests', 'wallets', 'connectedAccount', 'selectedWallet']);
  const existingRequests = result.pendingTransactionRequests || [];
  const requestData = existingRequests.find((r: any) => r.id === requestId);
  const txData = requestData?.data;

  if (approved) {
    try {
      if (!txData) {
        throw new Error('Transaction data not found');
      }

      // Obtener la wallet y clave privada
      const connectedAccount = result.connectedAccount || result.selectedWallet?.address;
      const wallets = result.wallets || [];
      const wallet = wallets.find((w: any) => w.address.toLowerCase() === connectedAccount?.toLowerCase() || 
                                          (txData.from && w.address.toLowerCase() === txData.from.toLowerCase()));
      
      if (!wallet || !wallet.privateKey) {
        throw new Error('Wallet not found or private key missing');
      }

      // Log de transacción
      Logger.logTransaction('eth_sendTransaction', [txData], undefined);

      // Convertir value de hex wei a ether para sendTransaction
      const valueInWei = BigInt(txData.value || '0x0');
      const valueInEther = Number(valueInWei) / 1e18;
      
      // Preparar parámetros de transacción (soporta EIP-1559)
      const txParams: any = {
        to: txData.to,
        value: valueInEther.toString(),
      };
      
      // Agregar parámetros de gas si están presentes
      if (txData.gas) {
        txParams.gas = txData.gas;
      }
      
      // EIP-1559: maxFeePerGas y maxPriorityFeePerGas
      if (txData.maxFeePerGas) {
        txParams.maxFeePerGas = txData.maxFeePerGas;
      }
      
      if (txData.maxPriorityFeePerGas) {
        txParams.maxPriorityFeePerGas = txData.maxPriorityFeePerGas;
      }
      
      // Tipo de transacción (0 = legacy, 2 = EIP-1559)
      if (txData.type !== undefined) {
        txParams.type = typeof txData.type === 'string' ? parseInt(txData.type, 16) : txData.type;
      }
      
      // Gas price (solo para transacciones legacy)
      if (txData.gasPrice && !txParams.maxFeePerGas) {
        txParams.gasPrice = txData.gasPrice;
      }
      
      // Obtener la red activa para usar su RPC
      const activeNetwork = await getActiveNetwork();
      const rpcUrl = activeNetwork.rpcUrls[0] || 'http://localhost:8545';

      // Enviar transacción real con todos los parámetros
      const txHash = await sendTransaction(
        wallet.privateKey,
        txParams,
        rpcUrl
      );

      // Log de transacción exitosa
      Logger.logTransaction('eth_sendTransaction', [txData], txHash);

      // Esperar confirmación de la transacción (opcional, pero recomendado)
      const provider = createProvider(rpcUrl);
      const receipt = await provider.waitForTransaction(txHash);
      
      if (receipt) {
        Logger.logSystem(`Transacción confirmada en bloque: ${receipt.blockNumber}`);
      }

      response = { success: true, result: txHash };
      
      // Notificar cambio de cuenta para actualizar balances
      await notifyAccountsChanged();
    } catch (error) {
      Logger.logTransaction('eth_sendTransaction', txData ? [{ from: txData.from, to: txData.to, value: txData.value }] : [], undefined, error instanceof Error ? error.message : 'Error sending transaction');
      response = {
        success: false,
        error: error instanceof Error ? error.message : 'Error sending transaction'
      };
    }
  } else {
    Logger.logTransaction('eth_sendTransaction', [], undefined, 'Transaction rejected by user');
    response = { success: false, error: 'Transaction rejected by user' };
  }

  // Enviar mensaje directamente al tab
  if (request.tabId) {
    try {
      await chrome.tabs.sendMessage(request.tabId, {
        type: 'TX_CONFIRMED',
        requestId: request.injectRequestId,
        ...response
      });
    } catch (tabError) {
      console.error('[Background] Error sending tab message:', tabError);
    }
  }

  // Limpiar datos de transacción pendiente del storage (el Map ya fue limpiado arriba)
  const cleanupResult = await chrome.storage.local.get(['pendingTransactionRequests']);
  const allRequests = cleanupResult.pendingTransactionRequests || [];
  const filteredRequests = allRequests.filter((r: any) => r.id !== requestId);
  await chrome.storage.local.set({
    pendingTransactionRequests: filteredRequests
  });
  
  // Actualizar badge después de resolver solicitud
  await updateBadge();
}

async function handlePersonalSign(params: any[], sendResponse: (response: any) => void) {
  try {
    // personal_sign recibe: [message, address]
    const message = params[0];
    const address = params[1];
    
    if (!message || !address) {
      sendResponse({
        success: false,
        error: 'Missing message or address parameter',
      });
      return;
    }

    // Obtener la wallet y clave privada
    const result = await chrome.storage.local.get(['wallets', 'connectedAccount', 'selectedWallet']);
    const connectedAccount = result.connectedAccount || result.selectedWallet?.address;
    const wallets = result.wallets || [];
    const wallet = wallets.find((w: any) => 
      w.address.toLowerCase() === address.toLowerCase() || 
      w.address.toLowerCase() === connectedAccount?.toLowerCase()
    );
    
    if (!wallet || !wallet.privateKey) {
      sendResponse({
        success: false,
        error: 'Wallet not found or private key missing',
      });
      return;
    }

    console.log(`[Background] Firmando mensaje con personal_sign para ${address}`);

    // Firmar mensaje real usando ethers.js
    const signature = await signMessage(wallet.privateKey, message);
    
    console.log(`[Background] Mensaje firmado exitosamente`);
  
  sendResponse({
    success: true,
    result: signature,
  });
  } catch (error) {
    console.error('[Background] Error signing message:', error);
    sendResponse({
      success: false,
      error: error instanceof Error ? error.message : 'Error signing message',
    });
  }
}

async function handleEthSignTypedDataV4(params: any[], sendResponse: (response: any) => void, senderInfo?: any, injectRequestId?: string) {
  // Generar ID único para esta solicitud
  const requestId = `sign_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // Capturar información del origen y el tab
  let originInfo = 'unknown';
  let tabId: number | undefined = undefined;
  try {
    const origin = senderInfo?.tab?.url || senderInfo?.url || 'unknown';
    originInfo = new URL(origin).origin;
    tabId = senderInfo?.tab?.id;
  } catch (e) {
    console.error('Error parsing origin:', e);
  }

  // Extraer datos de la firma (typedData)
  const typedDataStr = params[1];
  
  let typedData;
  try {
    typedData = JSON.parse(typedDataStr);
  } catch (e) {
    sendResponse({
      success: false,
      error: 'Invalid typed data format',
    });
    return;
  }

  // Obtener cuenta conectada
  const result = await chrome.storage.local.get(['wallets', 'selectedWallet', 'connectedAccount']);
  const connectedAccount = result.connectedAccount || result.selectedWallet?.address;
  
  if (!connectedAccount) {
    sendResponse({
      success: false,
      error: 'No hay cuenta conectada',
    });
    return;
  }
  
  // Usar la cuenta conectada en lugar de la pasada como parámetro para mayor seguridad
  const accountToUse = connectedAccount;
  
  // Almacenar la solicitud
  pendingSignRequests.set(requestId, {
    responseCallback: sendResponse,
    tabId: tabId,
    injectRequestId: injectRequestId,
  });

  // Guardar información de la solicitud en storage
  await chrome.storage.local.set({
    pendingSignRequest: {
      id: requestId,
      origin: originInfo,
      timestamp: Date.now(),
      tabId: tabId,
      injectRequestId: injectRequestId,
      data: {
        address: accountToUse,
        domain: typedData.domain,
        types: typedData.types,
        primaryType: typedData.primaryType,
        message: typedData.message,
      }
    }
  });

  // Actualizar badge y mostrar notificación
  await updateBadge();
  
  // Preparar detalles de la firma para la notificación
  const signDetails = `Tipo: ${typedData.primaryType || 'EIP-712'}\nDominio: ${typedData.domain?.name || 'N/A'}`;
  await showNotification('sign', originInfo, signDetails);
  
  // Guardar temporalmente el requestId para que SignMessage.tsx pueda identificarlo
  await chrome.storage.local.set({
    currentSignRequestId: requestId
  });

  // Abrir ventana de autorización de firma
  const signUrl = chrome.runtime.getURL('sign-message.html');
  chrome.windows.create({
    url: signUrl,
    type: 'popup',
    width: 450,
    height: 600,
  });
}

async function handleSignConfirm(requestId: string, approved: boolean) {
  const request = pendingSignRequests.get(requestId);

  if (!request) {
    // Verificar si la solicitud ya fue procesada (existe en storage pero no en Map)
    const storageResult = await chrome.storage.local.get(['pendingSignRequest']);
    if (storageResult.pendingSignRequest?.id === requestId) {
      // La solicitud está en storage pero no en Map - probablemente ya fue procesada
      // Limpiar storage de todos modos
      await chrome.storage.local.remove('pendingSignRequest');
      await updateBadge();
    }
    console.error('[Background] No pending sign request found:', requestId);
    return;
  }

  // Eliminar del Map inmediatamente para evitar procesamiento duplicado
  pendingSignRequests.delete(requestId);

  let response: any;
  
  // Obtener datos de la firma del storage fuera del try para que esté disponible en catch
  const result = await chrome.storage.local.get(['pendingSignRequest', 'wallets', 'connectedAccount', 'selectedWallet']);
  const signData = result.pendingSignRequest?.data;

  if (approved) {
    try {
      if (!signData) {
        throw new Error('Sign data not found');
      }

      // Obtener la wallet y clave privada
      const connectedAccount = result.connectedAccount || result.selectedWallet?.address;
      const wallets = result.wallets || [];
      const wallet = wallets.find((w: any) => 
        w.address.toLowerCase() === signData.address.toLowerCase() ||
        w.address.toLowerCase() === connectedAccount?.toLowerCase()
      );
      
      if (!wallet || !wallet.privateKey) {
        throw new Error('Wallet not found or private key missing');
      }

      // Preparar parámetros para el log
      const signParams = [
        signData.address,
        JSON.stringify({
          domain: signData.domain,
          types: signData.types,
          primaryType: signData.primaryType,
          message: signData.message
        })
      ];

      // Log de firma antes de firmar
      Logger.logSignature('eth_signTypedData_v4', signParams, undefined);

      // Firmar datos estructurados EIP-712 usando ethers.js
      const signature = await signTypedData(
        wallet.privateKey,
        signData.domain,
        signData.types,
        signData.message
      );

      // Log de firma exitosa
      Logger.logSignature('eth_signTypedData_v4', signParams, signature);

      response = { success: true, result: signature };
    } catch (error) {
      const signParams = signData ? [
        signData.address,
        JSON.stringify({
          domain: signData.domain,
          types: signData.types,
          primaryType: signData.primaryType,
          message: signData.message
        })
      ] : [];
      Logger.logSignature('eth_signTypedData_v4', signParams, undefined, error instanceof Error ? error.message : 'Error signing typed data');
      response = {
        success: false,
        error: error instanceof Error ? error.message : 'Error signing typed data'
      };
    }
  } else {
    Logger.logSignature('eth_signTypedData_v4', [], undefined, 'Signing rejected by user');
    response = { success: false, error: 'Signing rejected by user' };
  }

  // Enviar mensaje directamente al tab
  if (request.tabId) {
    try {
      await chrome.tabs.sendMessage(request.tabId, {
        type: 'SIGN_CONFIRMED',
        requestId: request.injectRequestId,
        ...response
      });
    } catch (tabError) {
      console.error('[Background] Error sending tab message:', tabError);
    }
  }

  // Limpiar datos de firma pendiente del storage (el Map ya fue limpiado arriba)
  await chrome.storage.local.remove('pendingSignRequest');
  
  // Actualizar badge después de resolver solicitud
  await updateBadge();
}

async function handleGetWallets(sendResponse: (response: any) => void) {
  try {
    const result = await chrome.storage.local.get(['wallets', 'selectedWallet']);
    sendResponse({
      success: true,
      wallets: result.wallets || [],
      selectedWallet: result.selectedWallet || null,
    });
  } catch (error) {
    sendResponse({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

async function handleCreateWallet(sendResponse: (response: any) => void) {
  try {
    // generateWallet es async, necesita await
    const wallet = await generateWallet();
    const result = await chrome.storage.local.get(['wallets']);
    const wallets = result.wallets || [];
    wallets.push(wallet);
    
    await chrome.storage.local.set({
      wallets: wallets,
      selectedWallet: wallet,
    });
    
    Logger.logSystem(`Nueva wallet creada: ${wallet.address}`);
    
    // Notificar cambio de cuenta a todas las páginas
    await notifyAccountsChanged();
    
    sendResponse({
      success: true,
      wallet: wallet,
    });
  } catch (error) {
    Logger.logError('[Background] Error creating wallet', error);
    sendResponse({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

async function handleImportWallet(mnemonic: string, sendResponse: (response: any) => void) {
  try {
    // importWalletFromMnemonic es async, necesita await
    const wallet = await importWalletFromMnemonic(mnemonic);
    const result = await chrome.storage.local.get(['wallets']);
    const wallets = result.wallets || [];
    wallets.push(wallet);
    
    await chrome.storage.local.set({
      wallets: wallets,
      selectedWallet: wallet,
    });
    
    // Notificar cambio de cuenta a todas las páginas
    await notifyAccountsChanged();
    
    sendResponse({
      success: true,
      wallet: wallet,
    });
  } catch (error) {
    sendResponse({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

async function handleSelectWallet(walletAddress: string, sendResponse: (response: any) => void) {
  try {
    const result = await chrome.storage.local.get(['wallets', 'connectedAccount']);
    const wallets = result.wallets || [];
    const wallet = wallets.find((w: any) => w.address === walletAddress);
    
    if (!wallet) {
      sendResponse({
        success: false,
        error: 'Wallet not found',
      });
      return;
    }
    
    // Si hay una cuenta conectada, actualizarla también para que coincida con la wallet seleccionada
    const hasConnectedAccount = !!result.connectedAccount;
    const updates: any = {
      selectedWallet: wallet,
    };
    
    // Si hay una cuenta conectada, actualizarla para reflejar el cambio de wallet
    if (hasConnectedAccount) {
      updates.connectedAccount = wallet.address;
    }
    
    await chrome.storage.local.set(updates);
    
    // Notificar cambio de cuenta a todas las páginas
    await notifyAccountsChanged();
    
    sendResponse({
      success: true,
    });
  } catch (error) {
    sendResponse({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}