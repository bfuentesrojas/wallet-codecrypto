/**
 * Utilidades para mensajería de Chrome
 * Wrapper centralizado para evitar duplicación de código
 */

import type { ChromeMessageRequest, ChromeMessageResponse } from '../types';
import { TIMEOUTS, ERROR_MESSAGES } from '../constants';

/**
 * Envía un mensaje a Chrome Runtime con timeout y manejo de errores
 */
export async function sendChromeMessage<T = any>(
  message: ChromeMessageRequest,
  timeout: number = TIMEOUTS.MESSAGE
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Message timeout'));
    }, timeout);

    chrome.runtime.sendMessage(message, (response: ChromeMessageResponse<T>) => {
      clearTimeout(timer);
      
      if (chrome.runtime.lastError) {
        const error = chrome.runtime.lastError.message;
        // Ignorar errores esperados de mensajes asíncronos
        const isExpectedError = error && (
          error.includes('message channel closed') ||
          error.includes('message port closed') ||
          error.includes('receiving end does not exist')
        );
        
        if (!isExpectedError) {
          reject(new Error(error));
        } else {
          // Para mensajes asíncronos, retornar respuesta parcial si existe
          if (response) {
            resolve(response as any);
          }
        }
        return;
      }

      if (response?.success) {
        resolve(response.result as T);
      } else if (response?.error) {
        const errorMessage = typeof response.error === 'string' 
          ? response.error 
          : response.error.message || ERROR_MESSAGES.NETWORK_ERROR;
        reject(new Error(errorMessage));
      } else {
        reject(new Error(ERROR_MESSAGES.NETWORK_ERROR));
      }
    });
  });
}

/**
 * Envía un mensaje de tipo (para handlers específicos)
 */
export async function sendChromeMessageWithType(
  type: string,
  data?: any
): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type, data }, (_response) => {
      if (chrome.runtime.lastError) {
        const error = chrome.runtime.lastError.message;
        const isExpectedError = error && (
          error.includes('message channel closed') ||
          error.includes('message port closed') ||
          error.includes('receiving end does not exist')
        );
        
        if (!isExpectedError) {
          reject(new Error(error));
        } else {
          resolve();
        }
        return;
      }
      
      resolve();
    });
  });
}

/**
 * Obtiene un valor del storage de Chrome
 */
export async function getChromeStorage<T = any>(
  keys: string | string[]
): Promise<Record<string, T>> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(keys, (result) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(result as Record<string, T>);
      }
    });
  });
}

/**
 * Guarda un valor en el storage de Chrome
 */
export async function setChromeStorage(items: Record<string, any>): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set(items, () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve();
      }
    });
  });
}

/**
 * Elimina valores del storage de Chrome
 */
export async function removeChromeStorage(keys: string | string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.remove(keys, () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve();
      }
    });
  });
}

