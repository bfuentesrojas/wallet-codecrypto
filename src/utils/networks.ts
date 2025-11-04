// Gestión de Redes Ethereum - Requisito 19

export interface NetworkInfo {
  chainId: string // Hex format (0x...)
  chainName: string
  nativeCurrency: {
    name: string
    symbol: string // e.g., ETH
    decimals: number // Usually 18
  }
  rpcUrls: string[]
  blockExplorerUrls?: string[]
}

// Redes predefinidas comunes
export const PREDEFINED_NETWORKS: Record<string, NetworkInfo> = {
  '0x1': {
    chainId: '0x1',
    chainName: 'Ethereum Mainnet',
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18,
    },
    rpcUrls: ['https://mainnet.infura.io/v3/YOUR-PROJECT-ID'],
    blockExplorerUrls: ['https://etherscan.io'],
  },
  '0x5': {
    chainId: '0x5',
    chainName: 'Goerli Testnet',
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18,
    },
    rpcUrls: ['https://goerli.infura.io/v3/YOUR-PROJECT-ID'],
    blockExplorerUrls: ['https://goerli.etherscan.io'],
  },
  '0x89': {
    chainId: '0x89',
    chainName: 'Polygon Mainnet',
    nativeCurrency: {
      name: 'MATIC',
      symbol: 'MATIC',
      decimals: 18,
    },
    rpcUrls: ['https://polygon-rpc.com'],
    blockExplorerUrls: ['https://polygonscan.com'],
  },
  '0x13881': {
    chainId: '0x13881',
    chainName: 'Polygon Mumbai',
    nativeCurrency: {
      name: 'MATIC',
      symbol: 'MATIC',
      decimals: 18,
    },
    rpcUrls: ['https://rpc-mumbai.maticvigil.com'],
    blockExplorerUrls: ['https://mumbai.polygonscan.com'],
  },
  '0x7a69': {
    chainId: '0x7a69',
    chainName: 'Localhost',
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18,
    },
    rpcUrls: ['http://localhost:8545'],
    blockExplorerUrls: [],
  },
}

// Obtener red activa desde storage
export async function getActiveNetwork(): Promise<NetworkInfo> {
  try {
    const result = await chrome.storage.local.get(['activeNetwork', 'networks']);
    
    if (result.activeNetwork) {
      return result.activeNetwork;
    }
    
    // Si no hay red activa, usar localhost por defecto
    return PREDEFINED_NETWORKS['0x7a69'];
  } catch (error) {
    console.error('[Networks] Error getting active network:', error);
    return PREDEFINED_NETWORKS['0x7a69'];
  }
}

// Guardar red activa
export async function setActiveNetwork(network: NetworkInfo): Promise<void> {
  try {
    await chrome.storage.local.set({ activeNetwork: network });
  } catch (error) {
    console.error('[Networks] Error setting active network:', error);
    throw error;
  }
}

// Obtener todas las redes disponibles
export async function getAllNetworks(): Promise<Record<string, NetworkInfo>> {
  try {
    const result = await chrome.storage.local.get(['networks']);
    const customNetworks = result.networks || {};
    
    // Combinar redes predefinidas con redes personalizadas
    return {
      ...PREDEFINED_NETWORKS,
      ...customNetworks,
    };
  } catch (error) {
    console.error('[Networks] Error getting all networks:', error);
    return PREDEFINED_NETWORKS;
  }
}

// Agregar nueva red personalizada
export async function addNetwork(network: NetworkInfo): Promise<void> {
  try {
    const result = await chrome.storage.local.get(['networks']);
    const customNetworks = result.networks || {};
    
    customNetworks[network.chainId] = network;
    
    await chrome.storage.local.set({ networks: customNetworks });
  } catch (error) {
    console.error('[Networks] Error adding network:', error);
    throw error;
  }
}

// Validar información de red
export function validateNetworkInfo(network: any): network is NetworkInfo {
  return (
    network &&
    typeof network.chainId === 'string' &&
    typeof network.chainName === 'string' &&
    network.nativeCurrency &&
    typeof network.nativeCurrency.name === 'string' &&
    typeof network.nativeCurrency.symbol === 'string' &&
    typeof network.nativeCurrency.decimals === 'number' &&
    Array.isArray(network.rpcUrls) &&
    network.rpcUrls.length > 0
  );
}


