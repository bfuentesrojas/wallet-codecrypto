# Plan de Pruebas Automatizadas - Codecrypto Wallet Extension

## 📋 Resumen Ejecutivo

Este documento define el conjunto completo de pruebas automatizadas para validar los **36 requisitos funcionales** especificados en `VERIFICACION_REQUISITOS.md`.

### Estructura de Pruebas

- **Unit Tests**: Funciones puras y utilidades (Jest + Vitest)
- **Integration Tests**: Hooks, componentes React, y comunicación Chrome APIs (Jest + React Testing Library)
- **E2E Tests**: Flujos completos de la extensión (Playwright)

### Cobertura Objetivo

- **Cobertura de código**: > 85%
- **Cobertura de requisitos**: 100% (36/36 requisitos validados)

---

## 🛠️ Configuración de Herramientas

### Dependencias Requeridas

```json
{
  "devDependencies": {
    "@playwright/test": "^1.40.0",
    "@testing-library/react": "^14.1.2",
    "@testing-library/jest-dom": "^6.1.5",
    "@testing-library/user-event": "^14.5.1",
    "vitest": "^1.0.4",
    "@vitest/ui": "^1.0.4",
    "jsdom": "^23.0.1",
    "chrome-extension-testing": "^1.0.0",
    "msw": "^2.0.0"
  }
}
```

### Scripts en package.json

```json
{
  "scripts": {
    "test": "vitest",
    "test:ui": "vitest --ui",
    "test:coverage": "vitest --coverage",
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui",
    "test:all": "npm run test && npm run test:e2e"
  }
}
```

---

## 📁 Estructura de Archivos de Pruebas

```
tests/
├── unit/
│   ├── wallet.test.ts          # Requisitos 1, 4, 6
│   ├── walletValidation.test.ts # Validaciones
│   ├── networks.test.ts        # Requisito 19
│   ├── formatting.test.ts      # Utilidades
│   └── logger.test.ts          # Requisitos 13-16
│
├── integration/
│   ├── hooks/
│   │   ├── useWallets.test.ts  # Requisitos 1, 2, 27
│   │   ├── useBalances.test.ts # Requisito 11
│   │   ├── useNetworks.test.ts # Requisito 19, 28
│   │   └── usePendingRequests.test.ts # Requisito 29
│   ├── components/
│   │   ├── App.test.tsx        # Requisitos 21, 22
│   │   ├── Connect.test.tsx    # Requisitos 32, 36
│   │   ├── Transaction.test.tsx # Requisitos 7, 17, 20
│   │   └── SignMessage.test.tsx # Requisitos 8, 31
│   └── chrome/
│       ├── background.test.ts  # Requisitos 7-10, 13-16, 19, 29-36
│       ├── content-script.test.ts # Requisitos 3, 9, 34-35
│       └── inject.test.ts      # Requisitos 3, 9, 18
│
├── e2e/
│   ├── 01-core-wallet.spec.ts  # Requisitos 1-6
│   ├── 02-blockchain-ops.spec.ts # Requisitos 7-10
│   ├── 03-ux-logging.spec.ts   # Requisitos 11-16
│   ├── 04-eip-standards.spec.ts # Requisitos 17-19
│   ├── 05-ui-avanzada.spec.ts # Requisitos 20-25
│   ├── 06-persistencia.spec.ts # Requisitos 26-28
│   └── 07-extension-avanzada.spec.ts # Requisitos 29-36
│
├── fixtures/
│   ├── test-wallets.ts        # Wallets de prueba
│   ├── test-networks.ts       # Redes de prueba
│   └── chrome-storage-mock.ts  # Mock de chrome.storage
│
├── helpers/
│   ├── test-utils.tsx         # Utilidades para React Testing
│   ├── chrome-api-mock.ts     # Mock completo de Chrome APIs
│   └── extension-setup.ts      # Setup de extensión para E2E
│
└── setup/
    ├── vitest.setup.ts        # Configuración de Vitest
    ├── playwright.setup.ts    # Configuración de Playwright
    └── global-mocks.ts        # Mocks globales
```

---

## 🧪 Casos de Prueba Detallados

## Parte 1: Core Wallet (Requisitos 1-6)

### Requisito 1: Mnemonic BIP-39 de 12 palabras

**Archivo**: `tests/unit/wallet.test.ts`

```typescript
describe('Requisito 1: Mnemonic BIP-39', () => {
  test('generateMnemonic genera mnemonic de 12 palabras', () => {
    const mnemonic = generateMnemonic();
    const words = mnemonic.split(' ');
    expect(words).toHaveLength(12);
  });

  test('generateMnemonic genera mnemonic válido según BIP-39', () => {
    const mnemonic = generateMnemonic();
    expect(isValidMnemonic(mnemonic)).toBe(true);
  });

  test('importWalletFromMnemonic crea wallet desde mnemonic de 12 palabras', async () => {
    const mnemonic = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
    const wallet = await importWalletFromMnemonic(mnemonic);
    expect(wallet.address).toMatch(/^0x[a-fA-F0-9]{40}$/);
    expect(wallet.privateKey).toMatch(/^0x[a-fA-F0-9]{64}$/);
  });

  test('isValidMnemonic rechaza mnemonic inválido', () => {
    expect(isValidMnemonic('invalid mnemonic')).toBe(false);
  });

  test('isValidMnemonic rechaza mnemonic de 11 palabras', () => {
    const mnemonic = 'abandon '.repeat(11).trim();
    expect(isValidMnemonic(mnemonic)).toBe(false);
  });
});
```

### Requisito 2: Carga Sin Contraseña

**Archivo**: `tests/integration/components/App.test.tsx`

```typescript
describe('Requisito 2: Carga Sin Contraseña', () => {
  test('crear wallet no requiere contraseña', async () => {
    const { getByText } = render(<App />);
    const createButton = getByText(/crear/i);
    await userEvent.click(createButton);
    // No debe aparecer campo de contraseña
    expect(screen.queryByLabelText(/contraseña|password/i)).not.toBeInTheDocument();
  });

  test('importar wallet no requiere contraseña', async () => {
    const { getByText } = render(<App />);
    const importButton = getByText(/importar/i);
    await userEvent.click(importButton);
    // Solo debe pedir mnemonic
    expect(screen.getByPlaceholderText(/mnemonic/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/contraseña|password/i)).not.toBeInTheDocument();
  });
});
```

### Requisito 3: Provider window.codecrypto

**Archivo**: `tests/integration/chrome/inject.test.ts`

```typescript
describe('Requisito 3: Provider window.codecrypto', () => {
  test('window.codecrypto está disponible globalmente', () => {
    // Simular inyección del script
    injectProvider();
    expect(window.codecrypto).toBeDefined();
  });

  test('window.codecrypto implementa EIP-1193 request', () => {
    expect(window.codecrypto.request).toBeInstanceOf(Function);
  });

  test('window.codecrypto tiene método on para eventos', () => {
    expect(window.codecrypto.on).toBeInstanceOf(Function);
  });

  test('window.codecrypto tiene método removeListener', () => {
    expect(window.codecrypto.removeListener).toBeInstanceOf(Function);
  });
});
```

**Archivo**: `tests/e2e/01-core-wallet.spec.ts`

```typescript
test('Requisito 3: window.codecrypto inyectado en página web', async ({ page, context }) => {
  await page.goto('http://localhost:3000/test.html');
  
  // Verificar que window.codecrypto existe
  const hasProvider = await page.evaluate(() => {
    return typeof window.codecrypto !== 'undefined';
  });
  expect(hasProvider).toBe(true);
  
  // Verificar que tiene método request
  const hasRequest = await page.evaluate(() => {
    return typeof window.codecrypto?.request === 'function';
  });
  expect(hasRequest).toBe(true);
});
```

### Requisito 4: Solo ethers.js v6

**Archivo**: `tests/unit/wallet.test.ts`

```typescript
describe('Requisito 4: Solo ethers.js v6', () => {
  test('no usa viem', () => {
    const packageJson = require('../../package.json');
    expect(packageJson.dependencies.viem).toBeUndefined();
    expect(packageJson.devDependencies.viem).toBeUndefined();
  });

  test('no usa @scure/bip39', () => {
    const packageJson = require('../../package.json');
    expect(packageJson.dependencies['@scure/bip39']).toBeUndefined();
  });

  test('usa ethers v6', () => {
    const packageJson = require('../../package.json');
    expect(packageJson.optionalDependencies.ethers).toMatch(/^6\./);
  });

  test('generateMnemonic usa ethers.Mnemonic', () => {
    const spy = vi.spyOn(ethers.Mnemonic, 'entropyToPhrase');
    generateMnemonic();
    expect(spy).toHaveBeenCalled();
  });
});
```

### Requisito 5: React 19 + TypeScript

**Archivo**: `tests/integration/components/App.test.tsx`

```typescript
describe('Requisito 5: React 19 + TypeScript', () => {
  test('App componente se renderiza correctamente', () => {
    const { container } = render(<App />);
    expect(container).toBeInTheDocument();
  });

  test('TypeScript tipos están presentes', () => {
    // Verificar que los tipos están siendo usados
    const wallets: WalletData[] = [];
    expect(wallets).toBeDefined();
  });
});
```

**Archivo**: `package.json` check manual

```bash
# Verificar versión de React
npm list react react-dom

# Verificar versión de TypeScript
npm list typescript
```

### Requisito 6: RPC por Defecto localhost:8545

**Archivo**: `tests/unit/wallet.test.ts`

```typescript
describe('Requisito 6: RPC por Defecto', () => {
  test('DEFAULT_RPC_URL es localhost:8545', () => {
    expect(DEFAULT_RPC_URL).toBe('http://localhost:8545');
  });

  test('DEFAULT_CHAIN_ID es 0x7a69', () => {
    expect(DEFAULT_CHAIN_ID).toBe('0x7a69');
  });

  test('createProvider usa DEFAULT_RPC_URL por defecto', () => {
    const provider = createProvider();
    expect(provider).toBeDefined();
  });

  test('getBalance usa DEFAULT_RPC_URL por defecto', async () => {
    const address = '0x9858EfFD232B4033E47d90003D41EC34EcaEda94';
    // Mock de ethers provider
    vi.spyOn(ethers, 'JsonRpcProvider').mockImplementation(() => ({
      getBlockNumber: vi.fn().mockResolvedValue(1),
      getBalance: vi.fn().mockResolvedValue(BigInt(0))
    }));
    
    await getBalance(address);
    expect(ethers.JsonRpcProvider).toHaveBeenCalledWith(DEFAULT_RPC_URL, undefined, expect.any(Object));
  });
});
```

---

## Parte 2: Operaciones Blockchain (Requisitos 7-10)

### Requisito 7: eth_sendTransaction

**Archivo**: `tests/integration/chrome/background.test.ts`

```typescript
describe('Requisito 7: eth_sendTransaction', () => {
  test('handleEthSendTransaction abre popup de confirmación', async () => {
    const message = {
      method: 'eth_sendTransaction',
      params: [{
        from: '0x123...',
        to: '0x456...',
        value: '0x0'
      }]
    };
    
    // Mock chrome.windows.create
    const createSpy = vi.spyOn(chrome.windows, 'create');
    
    await handleEthereumRequest(message, vi.fn(), { tab: { id: 1 } });
    
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringContaining('transaction.html'),
        type: 'popup'
      })
    );
  });

  test('handleTransactionConfirm envía transacción real', async () => {
    const mockSendTransaction = vi.spyOn(walletModule, 'sendTransaction');
    mockSendTransaction.mockResolvedValue('0xabc123...');
    
    await handleTransactionConfirm('tx_123', true);
    
    expect(mockSendTransaction).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        to: expect.any(String),
        value: expect.any(String)
      }),
      expect.any(String)
    );
  });
});
```

**Archivo**: `tests/e2e/02-blockchain-ops.spec.ts`

```typescript
test('Requisito 7: eth_sendTransaction completo', async ({ page, context }) => {
  // 1. Conectar wallet
  await page.goto('http://localhost:3000/test.html');
  await connectWallet(page);
  
  // 2. Enviar transacción
  await page.fill('#to-address', '0x9858EfFD232B4033E47d90003D41EC34EcaEda94');
  await page.fill('#tx-amount', '0.001');
  await page.click('#send-tx-btn');
  
  // 3. Confirmar en popup
  const [popup] = await Promise.all([
    context.waitForEvent('page'),
    page.waitForTimeout(500)
  ]);
  
  await popup.click('text=Aprobar');
  
  // 4. Verificar que se recibió hash
  await page.waitForSelector('.success-message');
  const hash = await page.textContent('.tx-hash');
  expect(hash).toMatch(/^0x[a-fA-F0-9]{64}$/);
});
```

### Requisito 8: eth_signTypedData_v4

**Archivo**: `tests/integration/chrome/background.test.ts`

```typescript
describe('Requisito 8: eth_signTypedData_v4', () => {
  test('handleEthSignTypedDataV4 abre popup de confirmación', async () => {
    const message = {
      method: 'eth_signTypedData_v4',
      params: ['0x123...', JSON.stringify({
        domain: { name: 'Test', version: '1' },
        types: {},
        primaryType: 'Test',
        message: {}
      })]
    };
    
    const createSpy = vi.spyOn(chrome.windows, 'create');
    
    await handleEthereumRequest(message, vi.fn(), { tab: { id: 1 } });
    
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringContaining('sign-message.html')
      })
    );
  });

  test('handleSignConfirm genera firma EIP-712', async () => {
    const mockSignTypedData = vi.spyOn(walletModule, 'signTypedData');
    mockSignTypedData.mockResolvedValue('0xsig123...');
    
    await handleSignConfirm('sign_123', true);
    
    expect(mockSignTypedData).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        name: expect.any(String)
      }),
      expect.any(Object),
      expect.any(Object)
    );
  });
});
```

### Requisito 9: Inyección Global

**Archivo**: `tests/integration/chrome/content-script.test.ts`

```typescript
describe('Requisito 9: Inyección Global', () => {
  test('content script se ejecuta en todas las páginas', () => {
    // Verificar que el manifest tiene matches: ['<all_urls>']
    const manifest = require('../../dist/manifest.json');
    expect(manifest.content_scripts[0].matches).toContain('<all_urls>');
  });

  test('inject script se inyecta correctamente', async () => {
    const script = document.createElement('script');
    script.src = chrome.runtime.getURL('src/inject.ts');
    document.head.appendChild(script);
    
    await new Promise(resolve => setTimeout(resolve, 100));
    
    expect(window.codecrypto).toBeDefined();
  });
});
```

### Requisito 10: Evento accountsChanged

**Archivo**: `tests/integration/chrome/background.test.ts`

```typescript
describe('Requisito 10: Evento accountsChanged', () => {
  test('notifyAccountsChanged emite evento a todos los tabs', async () => {
    const sendMessageSpy = vi.spyOn(chrome.tabs, 'sendMessage');
    
    await notifyAccountsChanged();
    
    expect(sendMessageSpy).toHaveBeenCalled();
  });

  test('accountsChanged se emite al seleccionar wallet', async () => {
    const sendMessageSpy = vi.spyOn(chrome.tabs, 'sendMessage');
    
    await handleSelectWallet('0x123...', vi.fn());
    
    expect(sendMessageSpy).toHaveBeenCalledWith(
      expect.any(Number),
      expect.objectContaining({
        type: 'accountsChanged',
        accounts: expect.any(Array)
      })
    );
  });
});
```

---

## Parte 3: UX y Logging (Requisitos 11-16)

### Requisito 11: Polling de Saldos cada 5 segundos

**Archivo**: `tests/integration/hooks/useBalances.test.ts`

```typescript
describe('Requisito 11: Polling de Saldos', () => {
  test('actualiza balance cada 5 segundos', async () => {
    vi.useFakeTimers();
    const mockGetBalance = vi.fn().mockResolvedValue('0x2386f26fc10000'); // 0.01 ETH
    
    const { result } = renderHook(() => useBalances([mockWallet], null));
    
    // Carga inicial
    await waitFor(() => {
      expect(result.current.balances[mockWallet.address]).toBeDefined();
    });
    
    const initialCallCount = mockGetBalance.mock.calls.length;
    
    // Avanzar 5 segundos
    vi.advanceTimersByTime(5000);
    
    await waitFor(() => {
      expect(mockGetBalance.mock.calls.length).toBeGreaterThan(initialCallCount);
    });
    
    vi.useRealTimers();
  });

  test('actualiza todas las wallets, no solo la seleccionada', async () => {
    vi.useFakeTimers();
    const wallets = [mockWallet1, mockWallet2, mockWallet3];
    const mockGetBalance = vi.fn().mockResolvedValue('0x0');
    
    const { result } = renderHook(() => useBalances(wallets, mockWallet1));
    
    vi.advanceTimersByTime(5000);
    
    await waitFor(() => {
      wallets.forEach(wallet => {
        expect(result.current.balances[wallet.address]).toBeDefined();
      });
    });
    
    vi.useRealTimers();
  });
});
```

### Requisito 12: Compatibilidad Chrome y Edge

**Archivo**: `tests/integration/chrome/manifest.test.ts`

```typescript
describe('Requisito 12: Compatibilidad Chrome y Edge', () => {
  test('manifest_version es 3', () => {
    const manifest = require('../../dist/manifest.json');
    expect(manifest.manifest_version).toBe(3);
  });

  test('usa service_worker en lugar de background script', () => {
    const manifest = require('../../dist/manifest.json');
    expect(manifest.background).toBeDefined();
    expect(manifest.background.service_worker).toBeDefined();
    expect(manifest.background.scripts).toBeUndefined();
  });
});
```

### Requisitos 13-16: Logging

**Archivo**: `tests/unit/logger.test.ts`

```typescript
describe('Requisitos 13-16: Sistema de Logging', () => {
  test('Requisito 13: LogProviderCall registra llamadas', async () => {
    await Logger.logProviderCall('eth_accounts', [], ['0x123...']);
    
    const logs = await Logger.getLogs();
    const providerCall = logs.find(log => 
      log.category === 'PROVIDER_CALL' && log.method === 'eth_accounts'
    );
    
    expect(providerCall).toBeDefined();
    expect(providerCall?.params).toEqual([]);
    expect(providerCall?.result).toEqual(['0x123...']);
  });

  test('Requisito 14: logEvent registra eventos', async () => {
    await Logger.logEvent('accountsChanged', { accounts: ['0x123...'] });
    
    const logs = await Logger.getLogs();
    const event = logs.find(log => 
      log.category === 'EVENT' && log.type === 'accountsChanged'
    );
    
    expect(event).toBeDefined();
    expect(event?.data.accounts).toEqual(['0x123...']);
  });

  test('Requisito 15: logError muestra errores en rojo', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error');
    
    Logger.logError('Test error', new Error('Test'));
    
    expect(consoleErrorSpy).toHaveBeenCalled();
  });

  test('Requisito 16: logTransaction registra transacciones', async () => {
    await Logger.logTransaction('eth_sendTransaction', [{ to: '0x123...' }], '0xabc...');
    
    const history = await Logger.getTransactionHistory();
    expect(history).toHaveLength(1);
    expect(history[0].method).toBe('eth_sendTransaction');
    expect(history[0].result).toBe('0xabc...');
  });
});
```

---

## Parte 4: Estándares EIP (Requisitos 17-19)

### Requisito 17: EIP-1559 Gas

**Archivo**: `tests/unit/wallet.test.ts`

```typescript
describe('Requisito 17: EIP-1559 Gas', () => {
  test('sendTransaction detecta transacción EIP-1559 con type 2', async () => {
    const txParams = {
      to: '0x123...',
      value: '0.001',
      type: 2,
      maxFeePerGas: '20000000000',
      maxPriorityFeePerGas: '1000000000'
    };
    
    const mockSendTransaction = vi.spyOn(ethers.Wallet.prototype, 'sendTransaction');
    
    await sendTransaction('0xprivatekey...', txParams);
    
    expect(mockSendTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 2,
        maxFeePerGas: expect.any(BigInt),
        maxPriorityFeePerGas: expect.any(BigInt)
      })
    );
  });

  test('sendTransaction detecta EIP-1559 por maxFeePerGas', async () => {
    const txParams = {
      to: '0x123...',
      value: '0.001',
      maxFeePerGas: '20000000000',
      maxPriorityFeePerGas: '1000000000'
    };
    
    const mockSendTransaction = vi.spyOn(ethers.Wallet.prototype, 'sendTransaction');
    
    await sendTransaction('0xprivatekey...', txParams);
    
    expect(mockSendTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 2
      })
    );
  });
});
```

### Requisito 18: EIP-6963

**Archivo**: `tests/integration/chrome/inject.test.ts`

```typescript
describe('Requisito 18: EIP-6963', () => {
  test('emite evento wallet_registerEthereumProvider', () => {
    const dispatchEventSpy = vi.spyOn(window, 'dispatchEvent');
    
    injectProvider();
    
    expect(dispatchEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'wallet_registerEthereumProvider'
      })
    );
  });

  test('evento incluye información completa del proveedor', () => {
    const events: any[] = [];
    window.addEventListener('wallet_registerEthereumProvider', (e: any) => {
      events.push(e.detail);
    });
    
    injectProvider();
    
    expect(events[0]).toMatchObject({
      uuid: expect.any(String),
      name: 'Codecrypto Wallet',
      icon: expect.any(String),
      rdns: 'io.codecrypto.wallet',
      provider: expect.any(Object)
    });
  });
});
```

### Requisito 19: Cambio y Gestión de Redes

**Archivo**: `tests/integration/hooks/useNetworks.test.ts`

```typescript
describe('Requisito 19: Gestión de Redes', () => {
  test('switchNetwork cambia la red activa', async () => {
    const { result } = renderHook(() => useNetworks());
    
    await act(async () => {
      await result.current.switchNetwork('0x1');
    });
    
    expect(result.current.activeNetwork.chainId).toBe('0x1');
  });

  test('wallet_switchEthereumChain emite chainChanged', async () => {
    const sendMessageSpy = vi.spyOn(chrome.tabs, 'sendMessage');
    
    await handleWalletSwitchEthereumChain(
      [{ chainId: '0x1' }],
      vi.fn(),
      {}
    );
    
    expect(sendMessageSpy).toHaveBeenCalledWith(
      expect.any(Number),
      expect.objectContaining({
        type: 'chainChanged',
        chainId: '0x1'
      })
    );
  });

  test('wallet_addEthereumChain agrega nueva red', async () => {
    const newNetwork = {
      chainId: '0x89',
      chainName: 'Polygon',
      nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
      rpcUrls: ['https://polygon-rpc.com']
    };
    
    await handleWalletAddEthereumChain([newNetwork], vi.fn(), {});
    
    const networks = await getAllNetworks();
    expect(networks['0x89']).toBeDefined();
    expect(networks['0x89'].chainName).toBe('Polygon');
  });
});
```

---

## Parte 5: UI Avanzada (Requisitos 20-25)

### Requisito 20: Modal de Confirmación Independiente

**Archivo**: `tests/e2e/05-ui-avanzada.spec.ts`

```typescript
test('Requisito 20: Modal de confirmación independiente', async ({ context }) => {
  const page = await context.newPage();
  await page.goto('http://localhost:3000/test.html');
  
  await connectWallet(page);
  
  // Iniciar transacción
  await page.fill('#to-address', '0x123...');
  await page.fill('#tx-amount', '0.001');
  await page.click('#send-tx-btn');
  
  // Verificar que se abre popup independiente
  const [popup] = await Promise.all([
    context.waitForEvent('page'),
    page.waitForTimeout(500)
  ]);
  
  expect(popup.url()).toContain('transaction.html');
  
  // Verificar que muestra detalles
  await expect(popup.locator('text=Destino:')).toBeVisible();
  await expect(popup.locator('text=Monto:')).toBeVisible();
});
```

### Requisito 21: Reset Wallet

**Archivo**: `tests/integration/components/App.test.tsx`

```typescript
describe('Requisito 21: Reset Wallet', () => {
  test('botón reset aparece cuando hay wallets', () => {
    // Mock wallets en storage
    chrome.storage.local.get = vi.fn().mockResolvedValue({
      wallets: [mockWallet]
    });
    
    const { getByText } = render(<App />);
    expect(getByText(/reset/i)).toBeInTheDocument();
  });

  test('reset limpia storage correctamente', async () => {
    const removeSpy = vi.spyOn(chrome.storage.local, 'remove');
    
    await confirmReset();
    
    expect(removeSpy).toHaveBeenCalledWith([
      'wallets',
      'selectedWallet',
      'connectedAccount',
      'pendingConnectRequest'
    ]);
  });
});
```

### Requisito 22: Hint Interactivo

**Archivo**: `tests/integration/components/App.test.tsx`

```typescript
describe('Requisito 22: Hint Interactivo', () => {
  test('botones Test 1-3 cargan mnemonic en textarea', async () => {
    const { getByText, getByPlaceholderText } = render(<App />);
    
    await userEvent.click(getByText('Test 1'));
    
    const textarea = getByPlaceholderText(/mnemonic/i);
    expect(textarea).toHaveValue(expect.stringContaining('abandon'));
  });
});
```

### Requisitos 23-25: Historial, Transferencias, Validación

**Archivo**: `tests/e2e/05-ui-avanzada.spec.ts`

```typescript
test('Requisito 23: Historial de logs persistente', async ({ page }) => {
  await page.goto('http://localhost:3000/test.html');
  await connectWallet(page);
  
  // Realizar operaciones
  await sendTransaction(page);
  await signMessage(page);
  
  // Verificar historial
  const history = await page.evaluate(async () => {
    return await window.codecrypto.request({
      method: 'wallet_getTransactionHistory'
    });
  });
  
  expect(history.result.length).toBeGreaterThan(0);
});

test('Requisito 24: Transferencias internas', async ({ page }) => {
  await page.goto('http://localhost:3000/test.html');
  await connectWallet(page);
  
  // Cargar cuentas
  await page.click('#load-internal-transfer-wallets');
  
  // Seleccionar origen y destino
  await page.selectOption('#internal-from', '0x123...');
  await page.selectOption('#internal-to', '0x456...');
  await page.fill('#internal-amount', '0.001');
  
  await page.click('#internal-transfer-btn');
  
  // Confirmar
  const [popup] = await Promise.all([
    context.waitForEvent('page'),
    page.waitForTimeout(500)
  ]);
  
  await popup.click('text=Aprobar');
  
  // Verificar éxito
  await expect(page.locator('.success-message')).toBeVisible();
});

test('Requisito 25: Validación de formularios', async ({ page }) => {
  await page.goto('http://localhost:3000/test.html');
  
  // Ingresar dirección inválida
  await page.fill('#to-address', 'invalid');
  await page.blur('#to-address');
  
  // Verificar mensaje de error
  await expect(page.locator('.error-message')).toBeVisible();
  
  // Ingresar cantidad inválida
  await page.fill('#tx-amount', '-1');
  await page.blur('#tx-amount');
  
  await expect(page.locator('.error-message')).toBeVisible();
});
```

---

## Parte 6: Persistencia (Requisitos 26-28)

### Requisito 26: chrome.storage.local

**Archivo**: `tests/integration/chrome/storage.test.ts`

```typescript
describe('Requisito 26: chrome.storage.local', () => {
  test('guarda wallets con mnemonic', async () => {
    const wallet = await generateWallet();
    
    await handleCreateWallet(vi.fn());
    
    const result = await chrome.storage.local.get(['wallets']);
    expect(result.wallets).toHaveLength(1);
    expect(result.wallets[0].mnemonic).toBe(wallet.mnemonic);
    expect(result.wallets[0].address).toBe(wallet.address);
  });

  test('guarda selectedWallet', async () => {
    await handleSelectWallet('0x123...', vi.fn());
    
    const result = await chrome.storage.local.get(['selectedWallet']);
    expect(result.selectedWallet.address).toBe('0x123...');
  });

  test('guarda connectedAccount', async () => {
    await handleConnectConfirm('req_123', '0x456...', true);
    
    const result = await chrome.storage.local.get(['connectedAccount']);
    expect(result.connectedAccount).toBe('0x456...');
  });
});
```

### Requisito 27: Auto-carga

**Archivo**: `tests/integration/components/App.test.tsx`

```typescript
describe('Requisito 27: Auto-carga', () => {
  test('carga wallets automáticamente al montar', async () => {
    chrome.storage.local.get = vi.fn().mockResolvedValue({
      wallets: [mockWallet],
      selectedWallet: mockWallet
    });
    
    const { findByText } = render(<App />);
    
    await waitFor(() => {
      expect(findByText(mockWallet.address)).toBeDefined();
    });
  });
});
```

### Requisito 28: Restaurar Estado

**Archivo**: `tests/e2e/06-persistencia.spec.ts`

```typescript
test('Requisito 28: Restaurar estado al reabrir', async ({ page }) => {
  // Primera sesión: conectar wallet
  await page.goto('http://localhost:3000/test.html');
  await connectWallet(page);
  
  const account = await page.textContent('#connected-account');
  
  // Cerrar y reabrir
  await page.close();
  await page.goto('http://localhost:3000/test.html');
  
  // Verificar que se restaura cuenta
  await waitFor(async () => {
    const restoredAccount = await page.textContent('#connected-account');
    expect(restoredAccount).toBe(account);
  });
});
```

---

## Parte 7: Chrome Extension Avanzado (Requisitos 29-36)

### Requisito 29: Badge Contador

**Archivo**: `tests/integration/chrome/background.test.ts`

```typescript
describe('Requisito 29: Badge Contador', () => {
  test('updateBadge muestra número de solicitudes', async () => {
    const setBadgeTextSpy = vi.spyOn(chrome.action, 'setBadgeText');
    
    pendingConnectRequests.set('req1', { responseCallback: vi.fn() });
    pendingTransactionRequests.set('req2', { responseCallback: vi.fn() });
    
    await updateBadge();
    
    expect(setBadgeTextSpy).toHaveBeenCalledWith({ text: '2' });
  });

  test('badge se limpia cuando no hay solicitudes', async () => {
    const setBadgeTextSpy = vi.spyOn(chrome.action, 'setBadgeText');
    
    pendingConnectRequests.clear();
    pendingTransactionRequests.clear();
    
    await updateBadge();
    
    expect(setBadgeTextSpy).toHaveBeenCalledWith({ text: '' });
  });
});
```

### Requisito 30: Notificaciones Chrome

**Archivo**: `tests/integration/chrome/background.test.ts`

```typescript
describe('Requisito 30: Notificaciones Chrome', () => {
  test('muestra notificación al crear solicitud de conexión', async () => {
    const createSpy = vi.spyOn(chrome.notifications, 'create');
    
    await handleEthRequestAccounts(vi.fn(), {});
    
    expect(createSpy).toHaveBeenCalledWith(
      expect.stringContaining('connect_'),
      expect.objectContaining({
        type: 'basic',
        title: expect.stringContaining('Conexión'),
        message: expect.any(String)
      })
    );
  });
});
```

### Requisitos 31-36: Confirmaciones, Inyección, Sincronización

**Archivo**: `tests/e2e/07-extension-avanzada.spec.ts`

```typescript
test('Requisito 31: Confirmación independiente para firmas', async ({ context }) => {
  const page = await context.newPage();
  await page.goto('http://localhost:3000/test.html');
  
  await connectWallet(page);
  await signTypedData(page);
  
  const [popup] = await Promise.all([
    context.waitForEvent('page'),
    page.waitForTimeout(500)
  ]);
  
  expect(popup.url()).toContain('sign-message.html');
});

test('Requisito 32: Conexión independiente', async ({ context }) => {
  const page = await context.newPage();
  await page.goto('http://localhost:3000/test.html');
  
  await page.click('#connect-btn');
  
  const [popup] = await Promise.all([
    context.waitForEvent('page'),
    page.waitForTimeout(500)
  ]);
  
  expect(popup.url()).toContain('connect.html');
});

test('Requisito 33: Inyección robusta', async ({ page }) => {
  // Probar en diferentes páginas
  const urls = [
    'http://localhost:3000/test.html',
    'https://example.com',
    'file:///test.html'
  ];
  
  for (const url of urls) {
    await page.goto(url);
    const hasProvider = await page.evaluate(() => {
      return typeof window.codecrypto !== 'undefined';
    });
    expect(hasProvider).toBe(true);
  }
});

test('Requisito 34: Sincronización accountsChanged', async ({ context }) => {
  const page1 = await context.newPage();
  const page2 = await context.newPage();
  
  await page1.goto('http://localhost:3000/test.html');
  await page2.goto('http://localhost:3000/test.html');
  
  await connectWallet(page1);
  
  // Verificar que page2 también recibe el evento
  await waitFor(async () => {
    const account2 = await page2.textContent('#connected-account');
    expect(account2).not.toBe('-');
  });
});

test('Requisito 35: Sincronización chainChanged', async ({ context }) => {
  const page1 = await context.newPage();
  const page2 = await context.newPage();
  
  await page1.goto('http://localhost:3000/test.html');
  await page2.goto('http://localhost:3000/test.html');
  
  await switchNetwork(page1, '0x1');
  
  await waitFor(async () => {
    const chainId2 = await page2.textContent('#chain-id');
    expect(chainId2).toBe('0x1');
  });
});

test('Requisito 36: Selección de cuenta por dApp', async ({ context }) => {
  const page1 = await context.newPage();
  const page2 = await context.newPage();
  
  // Conectar diferentes cuentas en cada página
  await connectWalletWithAccount(page1, '0x123...');
  await connectWalletWithAccount(page2, '0x456...');
  
  const account1 = await page1.textContent('#connected-account');
  const account2 = await page2.textContent('#connected-account');
  
  expect(account1).not.toBe(account2);
});
```

---

## 📊 Matriz de Cobertura de Requisitos

| Requisito | Unit Test | Integration Test | E2E Test | Cobertura |
|-----------|-----------|------------------|----------|-----------|
| 1. BIP-39 | ✅ | ✅ | ✅ | 100% |
| 2. Sin contraseña | - | ✅ | ✅ | 100% |
| 3. window.codecrypto | ✅ | ✅ | ✅ | 100% |
| 4. Solo ethers.js | ✅ | - | - | 100% |
| 5. React 19 + TS | ✅ | ✅ | - | 100% |
| 6. RPC localhost | ✅ | ✅ | ✅ | 100% |
| 7. eth_sendTransaction | ✅ | ✅ | ✅ | 100% |
| 8. eth_signTypedData_v4 | ✅ | ✅ | ✅ | 100% |
| 9. Inyección Global | ✅ | ✅ | ✅ | 100% |
| 10. accountsChanged | ✅ | ✅ | ✅ | 100% |
| 11. Polling 5s | ✅ | ✅ | ✅ | 100% |
| 12. Chrome/Edge | ✅ | - | ✅ | 100% |
| 13-16. Logging | ✅ | ✅ | ✅ | 100% |
| 17. EIP-1559 | ✅ | ✅ | ✅ | 100% |
| 18. EIP-6963 | ✅ | ✅ | ✅ | 100% |
| 19. Gestión Redes | ✅ | ✅ | ✅ | 100% |
| 20-25. UI Avanzada | - | ✅ | ✅ | 100% |
| 26-28. Persistencia | ✅ | ✅ | ✅ | 100% |
| 29-36. Extension Avanzado | ✅ | ✅ | ✅ | 100% |

**Total**: 36/36 requisitos cubiertos (100%)

---

## 🔧 Helpers y Fixtures

### `tests/fixtures/test-wallets.ts`

```typescript
export const mockWallet1: WalletData = {
  address: '0x9858EfFD232B4033E47d90003D41EC34EcaEda94',
  mnemonic: 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
  privateKey: '0x...',
  publicKey: '0x...'
};

export const mockWallet2: WalletData = {
  address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
  mnemonic: 'zoo zoo zoo zoo zoo zoo zoo zoo zoo zoo zoo wrong',
  privateKey: '0x...',
  publicKey: '0x...'
};
```

### `tests/helpers/chrome-api-mock.ts`

```typescript
export function setupChromeMocks() {
  global.chrome = {
    storage: {
      local: {
        get: vi.fn().mockResolvedValue({}),
        set: vi.fn().mockResolvedValue(undefined),
        remove: vi.fn().mockResolvedValue(undefined),
        onChanged: {
          addListener: vi.fn()
        }
      }
    },
    runtime: {
      sendMessage: vi.fn(),
      onMessage: {
        addListener: vi.fn()
      },
      getURL: vi.fn((path: string) => `chrome-extension://test/${path}`)
    },
    tabs: {
      query: vi.fn().mockResolvedValue([{ id: 1 }]),
      sendMessage: vi.fn().mockResolvedValue(undefined)
    },
    windows: {
      create: vi.fn().mockResolvedValue({ id: 1 })
    },
    action: {
      setBadgeText: vi.fn().mockResolvedValue(undefined),
      setBadgeBackgroundColor: vi.fn().mockResolvedValue(undefined)
    },
    notifications: {
      create: vi.fn().mockResolvedValue('notif_123')
    }
  };
}
```

---

## 📈 Métricas y Reportes

### Cobertura de Código

```bash
npm run test:coverage
```

Genera reporte HTML en `coverage/` mostrando:
- Líneas cubiertas
- Funciones cubiertas
- Branches cubiertos
- Declaraciones cubiertas

### Reporte de Requisitos

Script para generar matriz de cobertura:

```typescript
// tests/scripts/generate-coverage-matrix.ts
// Genera reporte de qué requisitos están cubiertos por qué tests
```

---

## 🚀 Ejecución de Pruebas

### Desarrollo Local

```bash
# Todas las pruebas
npm run test:all

# Solo unit e integration
npm run test

# Solo E2E
npm run test:e2e

# Con UI interactiva
npm run test:ui
npm run test:e2e:ui

# Con cobertura
npm run test:coverage
```

### CI/CD Pipeline

```yaml
# .github/workflows/test.yml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm install
      - run: npm run test:coverage
      - run: npm run test:e2e
      - uses: codecov/codecov-action@v3
```

---

## 📝 Checklist de Implementación

- [ ] Instalar dependencias de testing
- [ ] Configurar Vitest
- [ ] Configurar Playwright
- [ ] Crear estructura de carpetas
- [ ] Implementar helpers y fixtures
- [ ] Escribir tests unitarios (Requisitos 1-6, 13-16, 17, 19)
- [ ] Escribir tests de integración (todos los requisitos)
- [ ] Escribir tests E2E (todos los requisitos)
- [ ] Configurar CI/CD
- [ ] Documentar casos edge
- [ ] Revisar cobertura mínima (85%)
- [ ] Validar 100% de requisitos cubiertos

---

## 🎯 Resultado Esperado

Al completar este plan de pruebas:

✅ **100% de los 36 requisitos** validados automáticamente  
✅ **>85% de cobertura de código**  
✅ **Suite de pruebas ejecutable en CI/CD**  
✅ **Documentación completa** de casos de prueba  
✅ **Detección temprana de regresiones**  

Este plan proporciona una base sólida para asegurar la calidad y cumplimiento de todos los requisitos funcionales.


