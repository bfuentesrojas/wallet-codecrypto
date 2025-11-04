# 📋 Recomendaciones de Buenas Prácticas para el Código

## 🎯 Resumen Ejecutivo

Este documento presenta recomendaciones específicas para mejorar la calidad, mantenibilidad y escalabilidad del código de la extensión Codecrypto Wallet.

---

## 1. 🏗️ Arquitectura y Separación de Responsabilidades

### Problema Identificado
- **App.tsx tiene 724 líneas** con demasiada lógica de negocio mezclada
- **background.ts tiene 1611 líneas** con múltiples responsabilidades

### Recomendaciones

#### 1.1. Dividir App.tsx en Componentes Más Pequeños

```typescript
// Recomendación: Crear componentes específicos
src/
  components/
    WalletList.tsx          // Lista de wallets
    WalletCard.tsx          // Tarjeta individual de wallet
    PendingRequestsList.tsx // Lista de solicitudes pendientes
    NetworkManager.tsx      // Gestor de redes
    ImportWalletForm.tsx    // Formulario de importación
    MnemonicDisplay.tsx     // Mostrar mnemonic
    AlertModal.tsx          // Modal de alertas
```

**Beneficio**: Mejora la legibilidad, testabilidad y reutilización de código.

#### 1.2. Extraer Lógica de Negocio a Custom Hooks

```typescript
// src/hooks/useWallets.ts
export function useWallets() {
  const [wallets, setWallets] = useState<WalletData[]>([]);
  // Toda la lógica de carga, creación, importación
  return { wallets, createWallet, importWallet, selectWallet };
}

// src/hooks/useBalances.ts
export function useBalances(wallets: WalletData[]) {
  // Lógica de balances
}

// src/hooks/usePendingRequests.ts
export function usePendingRequests() {
  // Lógica de solicitudes pendientes
}
```

**Beneficio**: Separación clara entre lógica y UI, fácil de testear.

#### 1.3. Separar Handlers del Background Script

```typescript
// src/background/handlers/
  - walletHandlers.ts    // CREATE_WALLET, IMPORT_WALLET, etc.
  - connectionHandlers.ts // CONNECT_CONFIRM, etc.
  - transactionHandlers.ts // TX_CONFIRM, etc.
  - requestHandlers.ts    // eth_requestAccounts, etc.
  - networkHandlers.ts    // wallet_switchEthereumChain, etc.
```

**Beneficio**: Código más organizado y fácil de mantener.

---

## 2. 📦 Gestión de Estado

### Problema Identificado
- Múltiples `useState` individuales que podrían consolidarse
- Estado duplicado entre componentes

### Recomendaciones

#### 2.1. Usar un Context API para Estado Compartido

```typescript
// src/context/WalletContext.tsx
interface WalletContextType {
  wallets: WalletData[];
  selectedWallet: WalletData | null;
  activeNetwork: NetworkInfo | null;
  balances: Record<string, string>;
  // Métodos...
}

export const WalletContext = createContext<WalletContextType | null>(null);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  // Estado centralizado
}
```

**Beneficio**: Evita prop drilling y duplicación de estado.

#### 2.2. Considerar Zustand o Jotai para Estado Global

Para un proyecto de esta complejidad, una librería de estado ligera como Zustand sería ideal:

```typescript
// src/store/walletStore.ts
import { create } from 'zustand';

interface WalletStore {
  wallets: WalletData[];
  selectedWallet: WalletData | null;
  addWallet: (wallet: WalletData) => void;
  selectWallet: (address: string) => void;
}

export const useWalletStore = create<WalletStore>((set) => ({
  wallets: [],
  selectedWallet: null,
  addWallet: (wallet) => set((state) => ({ 
    wallets: [...state.wallets, wallet] 
  })),
  // ...
}));
```

---

## 3. 🔄 Reducción de Código Duplicado

### Problema Identificado
- Validación de wallets repetida en múltiples lugares
- Manejo de errores similar en varios handlers
- Lógica de mensajes de Chrome repetida

### Recomendaciones

#### 3.1. Crear Utilidades Compartidas

```typescript
// src/utils/walletValidation.ts
export function isValidWallet(wallet: any): wallet is WalletData {
  return (
    wallet &&
    typeof wallet === 'object' &&
    wallet.address &&
    typeof wallet.address === 'string' &&
    wallet.address.length >= 42 &&
    wallet.mnemonic &&
    typeof wallet.mnemonic === 'string'
  );
}

export function filterValidWallets(wallets: any[]): WalletData[] {
  return wallets.filter(isValidWallet);
}
```

#### 3.2. Crear Wrapper para Chrome Messages

```typescript
// src/utils/chromeMessaging.ts
export async function sendChromeMessage<T = any>(
  message: any,
  timeout = 30000
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Message timeout'));
    }, timeout);

    chrome.runtime.sendMessage(message, (response) => {
      clearTimeout(timer);
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else if (response?.success) {
        resolve(response.result);
      } else {
        reject(new Error(response?.error || 'Unknown error'));
      }
    });
  });
}
```

---

## 4. 🛡️ Type Safety

### Problema Identificado
- Uso de `any` en varios lugares
- Falta de interfaces para algunos tipos
- `@ts-nocheck` en inject.ts

### Recomendaciones

#### 4.1. Definir Tipos Estrictos

```typescript
// src/types/index.ts
export interface ChromeMessageRequest {
  type?: string;
  method?: string;
  params?: any[];
  data?: any;
  injectRequestId?: string;
}

export interface ChromeMessageResponse<T = any> {
  success: boolean;
  result?: T;
  error?: string | { code: number; message: string };
}

export interface PendingRequest {
  type: 'connect' | 'transaction' | 'sign';
  id: string;
  origin: string;
  timestamp: number;
  data?: any;
  tabId?: number;
  injectRequestId?: string;
}
```

#### 4.2. Eliminar `@ts-nocheck` de inject.ts

```typescript
// Convertir a TypeScript completo con tipos apropiados
interface CodecryptoProvider {
  isConnected(): boolean;
  request(args: { method: string; params?: any[] }): Promise<any>;
  on(event: string, handler: Function): void;
  removeListener(event: string, handler: Function): void;
}
```

---

## 5. ⚠️ Manejo de Errores Consistente

### Problema Identificado
- Manejo de errores inconsistente
- Algunos errores se ignoran silenciosamente
- Mensajes de error no estandarizados

### Recomendaciones

#### 5.1. Crear Clases de Error Personalizadas

```typescript
// src/utils/errors.ts
export class WalletError extends Error {
  constructor(
    message: string,
    public code: string,
    public context?: any
  ) {
    super(message);
    this.name = 'WalletError';
  }
}

export class NetworkError extends WalletError {
  constructor(message: string, context?: any) {
    super(message, 'NETWORK_ERROR', context);
    this.name = 'NetworkError';
  }
}

export class WalletNotFoundError extends WalletError {
  constructor(address: string) {
    super(`Wallet not found: ${address}`, 'WALLET_NOT_FOUND', { address });
    this.name = 'WalletNotFoundError';
  }
}
```

#### 5.2. Función de Manejo de Errores Centralizada

```typescript
// src/utils/errorHandler.ts
export function handleError(error: unknown, context?: string): void {
  if (error instanceof WalletError) {
    Logger.logError(`${context}: ${error.message}`, {
      code: error.code,
      context: error.context,
    });
  } else if (error instanceof Error) {
    Logger.logError(`${context}: ${error.message}`, error);
  } else {
    Logger.logError(`${context}: Unknown error`, error);
  }
}
```

---

## 6. 🧪 Testing

### Problema Identificado
- No se encontraron archivos de test
- El código no está preparado para testing

### Recomendaciones

#### 6.1. Configurar Suite de Tests

```bash
npm install --save-dev vitest @testing-library/react @testing-library/jest-dom
```

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
```

#### 6.2. Tests de Utilidades

```typescript
// src/utils/walletValidation.test.ts
import { describe, it, expect } from 'vitest';
import { isValidWallet } from './walletValidation';

describe('isValidWallet', () => {
  it('should validate correct wallet', () => {
    const wallet = {
      address: '0x' + 'a'.repeat(40),
      mnemonic: 'test test test',
    };
    expect(isValidWallet(wallet)).toBe(true);
  });
});
```

#### 6.3. Tests de Componentes

```typescript
// src/components/WalletCard.test.tsx
import { render, screen } from '@testing-library/react';
import { WalletCard } from './WalletCard';

describe('WalletCard', () => {
  it('should display wallet address', () => {
    const wallet = { address: '0x1234...5678' };
    render(<WalletCard wallet={wallet} />);
    expect(screen.getByText(/0x1234/)).toBeInTheDocument();
  });
});
```

---

## 7. 📝 Constantes y Configuración

### Problema Identificado
- Valores mágicos hardcodeados
- Timeouts y límites sin constantes
- URLs y configuraciones mezcladas con lógica

### Recomendaciones

#### 7.1. Archivo de Constantes

```typescript
// src/constants/index.ts
export const POLLING_INTERVALS = {
  BALANCES: 5000,      // 5 segundos
  PENDING_REQUESTS: 2000, // 2 segundos
} as const;

export const STORAGE_KEYS = {
  WALLETS: 'wallets',
  SELECTED_WALLET: 'selectedWallet',
  CONNECTED_ACCOUNT: 'connectedAccount',
  ACTIVE_NETWORK: 'activeNetwork',
  PENDING_CONNECT: 'pendingConnectRequest',
  PENDING_TRANSACTIONS: 'pendingTransactionRequests',
  PENDING_SIGN: 'pendingSignRequest',
} as const;

export const TIMEOUTS = {
  MESSAGE: 30000,
  RPC_REQUEST: 5000,
  CONNECTION_CHECK: 1000,
} as const;

export const LIMITS = {
  MAX_LOGS: 1000,
  MAX_HISTORY_ITEMS: 100,
  MAX_BADGE_COUNT: 99,
} as const;
```

#### 7.2. Configuración Externa

```typescript
// src/config/index.ts
export const config = {
  defaultNetwork: {
    chainId: '0x7a69',
    rpcUrl: 'http://localhost:8545',
  },
  polling: {
    balances: 5000,
    pendingRequests: 2000,
  },
  limits: {
    maxLogs: 1000,
    maxHistory: 100,
  },
} as const;
```

---

## 8. 🎨 Estilos y UI

### Problema Identificado
- Estilos inline mezclados con lógica
- Valores de estilos hardcodeados

### Recomendaciones

#### 8.1. Extraer Estilos a Constantes

```typescript
// src/styles/constants.ts
export const COLORS = {
  PRIMARY: 'var(--color-primary)',
  TEXT_PRIMARY: 'var(--color-text-primary)',
  TEXT_MUTED: 'var(--color-text-muted)',
  ERROR: '#dc3545',
  SUCCESS: '#00ff00',
} as const;

export const SPACING = {
  XS: '4px',
  SM: '8px',
  MD: '12px',
  LG: '16px',
  XL: '24px',
} as const;
```

#### 8.2. Considerar Styled Components o CSS Modules

Para mejor organización de estilos:

```typescript
// WalletCard.module.css
.walletCard {
  padding: var(--spacing-md);
  border: 1px solid var(--color-border);
}

// WalletCard.tsx
import styles from './WalletCard.module.css';
```

---

## 9. 🚀 Performance

### Problema Identificado
- Polling de balances cada 5 segundos para todas las wallets
- No hay debouncing en algunos inputs
- Re-renders innecesarios

### Recomendaciones

#### 9.1. Optimizar Polling de Balances

```typescript
// src/hooks/useBalances.ts
export function useBalances(wallets: WalletData[]) {
  // Solo hacer polling de la wallet seleccionada
  const selectedWallet = useWalletStore(state => state.selectedWallet);
  
  useEffect(() => {
    if (!selectedWallet) return;
    
    const interval = setInterval(() => {
      loadBalance(selectedWallet.address);
    }, POLLING_INTERVALS.BALANCES);
    
    return () => clearInterval(interval);
  }, [selectedWallet]);
}
```

#### 9.2. Usar React.memo y useMemo

```typescript
// src/components/WalletCard.tsx
export const WalletCard = React.memo(({ wallet, isSelected }: Props) => {
  const displayAddress = useMemo(
    () => `${wallet.address.slice(0, 6)}...${wallet.address.slice(-4)}`,
    [wallet.address]
  );
  // ...
});
```

#### 9.3. Debounce en Inputs

```typescript
import { useDebouncedCallback } from 'use-debounce';

function ImportWalletForm() {
  const [mnemonic, setMnemonic] = useState('');
  
  const validateMnemonic = useDebouncedCallback((value: string) => {
    // Validar mnemonic
  }, 300);
  
  // ...
}
```

---

## 10. 🔒 Seguridad

### Recomendaciones

#### 10.1. Validación de Inputs del Usuario

```typescript
// src/utils/validation.ts
export function validateMnemonic(mnemonic: string): {
  valid: boolean;
  error?: string;
} {
  const words = mnemonic.trim().split(/\s+/);
  
  if (words.length !== 12 && words.length !== 24) {
    return { valid: false, error: 'Mnemonic debe tener 12 o 24 palabras' };
  }
  
  // Validar palabras contra lista BIP-39
  // ...
}
```

#### 10.2. Sanitización de Orígenes

```typescript
// src/utils/security.ts
export function sanitizeOrigin(origin: string): string | null {
  try {
    const url = new URL(origin);
    // Validar protocolo permitido
    if (!['http:', 'https:'].includes(url.protocol)) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}
```

#### 10.3. Nunca Loggear Información Sensible

```typescript
// ❌ MAL
Logger.logSystem(`Wallet creada: ${wallet.mnemonic}`);

// ✅ BIEN
Logger.logSystem(`Wallet creada: ${wallet.address}`);
```

---

## 11. 📚 Documentación

### Recomendaciones

#### 11.1. Documentación JSDoc en Funciones Públicas

```typescript
/**
 * Genera un nuevo wallet con mnemonic BIP-39
 * @returns Promise que resuelve a los datos del wallet generado
 * @throws {WalletError} Si hay error al generar el wallet
 * @example
 * ```ts
 * const wallet = await generateWallet();
 * console.log(wallet.address);
 * ```
 */
export async function generateWallet(): Promise<WalletData> {
  // ...
}
```

#### 11.2. README de Componentes

```markdown
# WalletCard Component

Componente para mostrar información de una wallet individual.

## Props

- `wallet: WalletData` - Datos de la wallet a mostrar
- `isSelected: boolean` - Si la wallet está seleccionada
- `onSelect: (address: string) => void` - Callback al seleccionar
```

---

## 12. 🛠️ Herramientas de Desarrollo

### Recomendaciones

#### 12.1. Prettier para Formateo

```json
// .prettierrc
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5"
}
```

#### 12.2. ESLint Rules Más Estrictas

```javascript
// eslint.config.js
export default {
  rules: {
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/no-unused-vars': 'error',
    'react-hooks/exhaustive-deps': 'warn',
  },
};
```

#### 12.3. Pre-commit Hooks

```bash
npm install --save-dev husky lint-staged
```

```json
// package.json
{
  "lint-staged": {
    "*.{ts,tsx}": ["eslint --fix", "prettier --write"]
  }
}
```

---

## 13. 📊 Métricas y Monitoreo

### Recomendaciones

#### 13.1. Agregar Métricas de Performance

```typescript
// src/utils/metrics.ts
export function trackMetric(name: string, value: number, unit: string) {
  // Guardar métrica para análisis posterior
  Logger.logSystem(`Metric: ${name}=${value}${unit}`);
}

// Uso
trackMetric('balance_load_time', duration, 'ms');
```

#### 13.2. Health Checks

```typescript
// src/utils/healthCheck.ts
export async function healthCheck(): Promise<boolean> {
  try {
    const result = await chrome.storage.local.get(['wallets']);
    const activeNetwork = await getActiveNetwork();
    // Verificar conexión RPC
    const provider = createProvider(activeNetwork.rpcUrls[0]);
    await provider.getBlockNumber();
    return true;
  } catch {
    return false;
  }
}
```

---

## 14. 🎯 Priorización de Mejoras

### Alto Impacto (Implementar Primero)

1. ✅ **Extraer Custom Hooks** - Mejora mantenibilidad significativamente
2. ✅ **Dividir App.tsx** - Código más legible y testable
3. ✅ **Constantes y Configuración** - Reduce errores y facilita cambios
4. ✅ **Type Safety Mejorado** - Previene bugs en tiempo de desarrollo

### Impacto Medio

5. ✅ **Manejo de Errores Consistente** - Mejora UX y debugging
6. ✅ **Reducción de Código Duplicado** - Facilita mantenimiento
7. ✅ **Optimizaciones de Performance** - Mejora experiencia de usuario

### Impacto Bajo (Puede Esperar)

8. ✅ **Testing Suite** - Importante pero no bloquea
9. ✅ **Documentación JSDoc** - Mejora pero no crítica
10. ✅ **Pre-commit Hooks** - Mejora calidad a largo plazo

---

## 📝 Checklist de Implementación

- [ ] Crear estructura de carpetas para componentes
- [ ] Extraer lógica a custom hooks
- [ ] Crear archivo de constantes
- [ ] Definir tipos estrictos en types/index.ts
- [ ] Implementar manejo de errores centralizado
- [ ] Configurar suite de tests básica
- [ ] Refactorizar App.tsx dividiéndolo en componentes
- [ ] Optimizar polling de balances
- [ ] Agregar validación de inputs
- [ ] Configurar Prettier y ESLint estricto
- [ ] Documentar funciones públicas con JSDoc
- [ ] Implementar Context API o Zustand para estado global

---

## 🔗 Recursos Útiles

- [React Best Practices](https://react.dev/learn)
- [TypeScript Deep Dive](https://basarat.gitbook.io/typescript/)
- [Chrome Extension Best Practices](https://developer.chrome.com/docs/extensions/mv3/)
- [Testing Library](https://testing-library.com/)
- [Zustand Documentation](https://github.com/pmndrs/zustand)

---

**Última actualización**: $(date)

