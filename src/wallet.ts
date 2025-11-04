// Wallet Core - Manejo de BIP-39 Mnemonic y operaciones con ethers.js

import { ethers } from 'ethers'

// Chain ID por defecto: Localhost (31337 = 0x7a69)
export const DEFAULT_CHAIN_ID = '0x7a69'
export const DEFAULT_RPC_URL = 'http://localhost:8545'

export interface WalletData {
  address: string
  mnemonic: string
  privateKey: string
  publicKey: string
}

/**
 * Genera un nuevo mnemonic de 12 palabras según BIP-39
 * @returns Mnemonic de 12 palabras
 */
export function generateMnemonic(): string {
  // ethers.js tiene soporte nativo para BIP-39
  // Generar 16 bytes (128 bits) de entropía para mnemonic de 12 palabras
  const entropy = ethers.randomBytes(16);
  
  // Convertir a Uint8Array puro para evitar problemas de compatibilidad
  // En algunos entornos (especialmente testing), ethers.randomBytes puede retornar
  // un objeto que no es directamente compatible
  const bytesArray = new Uint8Array(16);
  for (let i = 0; i < 16; i++) {
    bytesArray[i] = entropy[i] & 0xFF;
  }
  
  // Usar el Uint8Array directamente - ethers.js debería aceptarlo
  return ethers.Mnemonic.entropyToPhrase(bytesArray);
}

/**
 * Valida si un mnemonic es válido según BIP-39
 * @param mnemonic - Frase de recuperación
 * @returns true si es válido
 */
export function isValidMnemonic(mnemonic: string): boolean {
  return ethers.Mnemonic.isValidMnemonic(mnemonic)
}

/**
 * Importa un wallet desde un mnemonic
 * @param mnemonic - Frase de recuperación de 12 palabras
 * @returns Datos del wallet
 */
export async function importWalletFromMnemonic(mnemonic: string): Promise<WalletData> {
  if (!isValidMnemonic(mnemonic)) {
    throw new Error('Mnemonic inválido')
  }

  // Crear wallet desde mnemonic
  const wallet = ethers.HDNodeWallet.fromPhrase(mnemonic)
  
  return {
    address: wallet.address,
    mnemonic: mnemonic,
    privateKey: wallet.privateKey,
    publicKey: wallet.publicKey || '',
  }
}

/**
 * Genera un nuevo wallet con mnemonic
 * @returns Datos del wallet
 */
export async function generateWallet(): Promise<WalletData> {
  const mnemonic = generateMnemonic()
  return importWalletFromMnemonic(mnemonic)
}

/**
 * Crea un provider de ethers.js conectado al RPC local
 * @param rpcUrl - URL del RPC (default: localhost:8545)
 * @returns Provider de ethers.js
 */
export function createProvider(rpcUrl: string = DEFAULT_RPC_URL) {
  return new ethers.JsonRpcProvider(rpcUrl)
}

/**
 * Obtiene el balance de una dirección
 * @param address - Dirección de Ethereum
 * @param rpcUrl - URL del RPC
 * @returns Balance en Wei (como string)
 */
export async function getBalance(address: string, rpcUrl: string = DEFAULT_RPC_URL): Promise<string> {
  try {
    console.log(`[Wallet] Obteniendo balance para ${address} desde ${rpcUrl}`);
    
    // Crear provider conectado al RPC
    const provider = new ethers.JsonRpcProvider(rpcUrl, undefined, {
      staticNetwork: null, // Permitir auto-detección de red
    })
    
    // Verificar que el provider esté conectado con timeout
    const blockNumber = await Promise.race([
      provider.getBlockNumber(),
      new Promise<number>((_, reject) => 
        setTimeout(() => reject(new Error('RPC connection timeout')), 5000)
      )
    ]);
    console.log(`[Wallet] Conectado al RPC, block number: ${blockNumber}`);
    
    // Obtener balance con timeout
    const balance = await Promise.race([
      provider.getBalance(address),
      new Promise<bigint>((_, reject) => 
        setTimeout(() => reject(new Error('Balance fetch timeout')), 5000)
      )
    ])
    
    const balanceStr = balance.toString();
    console.log(`[Wallet] Balance obtenido: ${balanceStr} wei para ${address}`);
    return balanceStr;
  } catch (error) {
    // Distinguir entre diferentes tipos de errores
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const isNetworkError = errorMessage.includes('Failed to fetch') || 
                          errorMessage.includes('network') ||
                          errorMessage.includes('ECONNREFUSED') ||
                          errorMessage.includes('timeout');
    
    if (isNetworkError) {
      console.warn(`[Wallet] No se pudo conectar al RPC en ${rpcUrl}. Asegúrate de que el nodo esté corriendo.`);
    } else {
      console.error(`[Wallet] Error obteniendo balance para ${address}:`, errorMessage);
    }
    
    // Retornar balance 0 cuando hay error (RPC no disponible, timeout, etc.)
    return '0'
  }
}

/**
 * Envía una transacción
 * @param privateKey - Clave privada de la wallet
 * @param txParams - Parámetros de la transacción (puede incluir EIP-1559)
 * @param rpcUrl - URL del RPC
 * @returns Hash de la transacción
 */
export async function sendTransaction(
  privateKey: string,
  txParams: {
    to: string;
    value: string; // En ether
    gas?: string | bigint;
    gasPrice?: string | bigint;
    maxFeePerGas?: string | bigint; // EIP-1559
    maxPriorityFeePerGas?: string | bigint; // EIP-1559
    type?: number; // 0 = legacy, 2 = EIP-1559
    [key: string]: any;
  },
  rpcUrl: string = DEFAULT_RPC_URL
): Promise<string> {
  const provider = createProvider(rpcUrl)
  const wallet = new ethers.Wallet(privateKey, provider)
  
  // Preparar parámetros de transacción
  const transactionRequest: any = {
    to: txParams.to,
    value: ethers.parseEther(txParams.value),
  }
  
  // Agregar gas si está presente
  if (txParams.gas) {
    transactionRequest.gasLimit = typeof txParams.gas === 'string' 
      ? BigInt(txParams.gas) 
      : txParams.gas;
  }
  
  // Determinar si es transacción EIP-1559 (type 2 o tiene maxFeePerGas)
  const isEIP1559 = txParams.type === 2 || (txParams.maxFeePerGas !== undefined || txParams.maxPriorityFeePerGas !== undefined);
  
  if (isEIP1559) {
    // Transacción EIP-1559
    transactionRequest.type = 2;
    
    if (txParams.maxFeePerGas) {
      transactionRequest.maxFeePerGas = typeof txParams.maxFeePerGas === 'string'
        ? BigInt(txParams.maxFeePerGas)
        : txParams.maxFeePerGas;
    }
    
    if (txParams.maxPriorityFeePerGas) {
      transactionRequest.maxPriorityFeePerGas = typeof txParams.maxPriorityFeePerGas === 'string'
        ? BigInt(txParams.maxPriorityFeePerGas)
        : txParams.maxPriorityFeePerGas;
    }
  } else {
    // Transacción legacy (type 0)
    if (txParams.gasPrice) {
      transactionRequest.gasPrice = typeof txParams.gasPrice === 'string'
        ? BigInt(txParams.gasPrice)
        : txParams.gasPrice;
    }
  }
  
  const tx = await wallet.sendTransaction(transactionRequest)
  
  return tx.hash
}

/**
 * Firma un mensaje simple
 * @param privateKey - Clave privada
 * @param message - Mensaje a firmar
 * @returns Firma
 */
export async function signMessage(privateKey: string, message: string): Promise<string> {
  const wallet = new ethers.Wallet(privateKey)
  return wallet.signMessageSync(message)
}

/**
 * Firma datos estructurados EIP-712
 * @param privateKey - Clave privada
 * @param domain - Dominio EIP-712
 * @param types - Tipos EIP-712
 * @param value - Valores del mensaje
 * @returns Firma
 */
export async function signTypedData(
  privateKey: string,
  domain: any,
  types: any,
  value: any
): Promise<string> {
  const wallet = new ethers.Wallet(privateKey)
  return wallet.signTypedData(domain, types, value)
}

