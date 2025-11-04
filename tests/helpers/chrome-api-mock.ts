import { vi } from 'vitest';

/**
 * Configuración completa de mocks para Chrome Extension APIs
 */
export function setupChromeMocks() {
  // Mock de chrome.storage.local
  const storageData: Record<string, any> = {};
  
  const chromeStorage = {
    local: {
      get: vi.fn((keys: string | string[] | object, callback?: (items: any) => void) => {
        const keysArray = Array.isArray(keys) ? keys : typeof keys === 'string' ? [keys] : Object.keys(keys);
        const result: Record<string, any> = {};
        
        keysArray.forEach((key: string) => {
          result[key] = storageData[key];
        });
        
        const promise = Promise.resolve(result);
        
        if (callback) {
          promise.then(callback);
        }
        
        return promise;
      }),
      
      set: vi.fn((items: Record<string, any>, callback?: () => void) => {
        Object.assign(storageData, items);
        const promise = Promise.resolve();
        if (callback) {
          promise.then(callback);
        }
        return promise;
      }),
      
      remove: vi.fn((keys: string | string[], callback?: () => void) => {
        const keysArray = Array.isArray(keys) ? keys : [keys];
        keysArray.forEach((key: string) => {
          delete storageData[key];
        });
        const promise = Promise.resolve();
        if (callback) {
          promise.then(callback);
        }
        return promise;
      }),
      
      clear: vi.fn((callback?: () => void) => {
        Object.keys(storageData).forEach(key => delete storageData[key]);
        const promise = Promise.resolve();
        if (callback) {
          promise.then(callback);
        }
        return promise;
      }),
      
      onChanged: {
        addListener: vi.fn(),
        removeListener: vi.fn(),
        hasListener: vi.fn().mockReturnValue(false),
        hasListeners: vi.fn().mockReturnValue(false)
      }
    }
  };
  
  // Mock de chrome.runtime
  const chromeRuntime = {
    sendMessage: vi.fn((message: any, responseCallback?: (response: any) => void) => {
      const promise = Promise.resolve({ success: true });
      if (responseCallback) {
        promise.then(responseCallback);
      }
      return promise;
    }),
    
    onMessage: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
      hasListener: vi.fn().mockReturnValue(false),
      hasListeners: vi.fn().mockReturnValue(false)
    },
    
    getURL: vi.fn((path: string) => {
      return `chrome-extension://test-id/${path}`;
    }),
    
    onStartup: {
      addListener: vi.fn()
    },
    
    onInstalled: {
      addListener: vi.fn()
    }
  };
  
  // Mock de chrome.tabs
  const chromeTabs = {
    query: vi.fn((queryInfo: any, callback?: (tabs: chrome.tabs.Tab[]) => void) => {
      const tabs: chrome.tabs.Tab[] = [
        { id: 1, url: 'http://localhost:3000/test.html' } as chrome.tabs.Tab
      ];
      const promise = Promise.resolve(tabs);
      if (callback) {
        promise.then(callback);
      }
      return promise;
    }),
    
    sendMessage: vi.fn((tabId: number, message: any, responseCallback?: (response: any) => void) => {
      const promise = Promise.resolve();
      if (responseCallback) {
        promise.then(responseCallback);
      }
      return promise;
    })
  };
  
  // Mock de chrome.windows
  const chromeWindows = {
    create: vi.fn((createData: chrome.windows.CreateData, callback?: (window: chrome.windows.Window) => void) => {
      const window = { id: 1, tabs: [] } as chrome.windows.Window;
      const promise = Promise.resolve(window);
      if (callback) {
        promise.then(callback);
      }
      return promise;
    })
  };
  
  // Mock de chrome.action
  const chromeAction = {
    setBadgeText: vi.fn((details: chrome.action.BadgeTextDetails, callback?: () => void) => {
      const promise = Promise.resolve();
      if (callback) {
        promise.then(callback);
      }
      return promise;
    }),
    
    setBadgeBackgroundColor: vi.fn((details: chrome.action.BadgeColorDetails, callback?: () => void) => {
      const promise = Promise.resolve();
      if (callback) {
        promise.then(callback);
      }
      return promise;
    })
  };
  
  // Mock de chrome.notifications
  const chromeNotifications = {
    create: vi.fn((notificationId: string, options: chrome.notifications.NotificationOptions, callback?: (notificationId: string) => void) => {
      const promise = Promise.resolve(notificationId);
      if (callback) {
        promise.then(callback);
      }
      return promise;
    })
  };
  
  // Asignar todos los mocks
  (global as any).chrome = {
    storage: chromeStorage,
    runtime: chromeRuntime,
    tabs: chromeTabs,
    windows: chromeWindows,
    action: chromeAction,
    notifications: chromeNotifications
  };
  
  // Helper para limpiar storage en tests
  (global as any).clearChromeStorage = () => {
    Object.keys(storageData).forEach(key => delete storageData[key]);
  };
  
  // Helper para obtener storage en tests
  (global as any).getChromeStorage = () => {
    return { ...storageData };
  };
}


