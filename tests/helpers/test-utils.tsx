import React from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { vi } from 'vitest';

/**
 * Utilidades para pruebas de componentes React
 */

/**
 * Render helper con providers por defecto
 */
export function renderWithProviders(
  ui: React.ReactElement,
  options?: RenderOptions
) {
  return render(ui, {
    ...options,
  });
}

/**
 * Helper para esperar que un elemento aparezca
 */
export async function waitForElement(
  queryFn: () => HTMLElement | null,
  timeout = 5000
) {
  const startTime = Date.now();
  
  while (Date.now() - startTime < timeout) {
    const element = queryFn();
    if (element) {
      return element;
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  throw new Error('Element not found within timeout');
}

/**
 * Helper para mockear chrome.storage.local con datos específicos
 */
export function mockChromeStorage(data: Record<string, any>) {
  if (global.chrome?.storage?.local) {
    (global.chrome.storage.local.get as any).mockImplementation((keys: string | string[]) => {
      const keysArray = Array.isArray(keys) ? keys : [keys];
      const result: Record<string, any> = {};
      
      keysArray.forEach((key: string) => {
        result[key] = data[key];
      });
      
      return Promise.resolve(result);
    });
  }
}

/**
 * Helper para simular delay
 */
export function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Helper para mockear respuesta de chrome.runtime.sendMessage
 */
export function mockChromeRuntimeResponse(response: any) {
  if (global.chrome?.runtime?.sendMessage) {
    (global.chrome.runtime.sendMessage as any).mockResolvedValue(response);
  }
}


