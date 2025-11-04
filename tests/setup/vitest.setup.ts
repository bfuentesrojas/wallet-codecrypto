import { vi } from 'vitest';
import '@testing-library/jest-dom';
import { setupChromeMocks } from '../helpers/chrome-api-mock';

// Configurar mocks globales
setupChromeMocks();

// Mock de window.ethereum si es necesario
global.window = global.window || {} as any;

// Limpiar storage antes de cada test
beforeEach(() => {
  vi.clearAllMocks();
  
  // Limpiar chrome.storage.local
  if (global.chrome?.storage?.local) {
    (global.chrome.storage.local.get as any).mockResolvedValue({});
    (global.chrome.storage.local.set as any).mockResolvedValue(undefined);
    (global.chrome.storage.local.remove as any).mockResolvedValue(undefined);
  }
});


