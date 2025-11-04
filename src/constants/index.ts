/**
 * Constantes y Configuración Centralizada
 * Todas las constantes del proyecto están definidas aquí
 */

// ==================== POLLING INTERVALS ====================
export const POLLING_INTERVALS = {
  BALANCES: 5000,           // 5 segundos para balances
  PENDING_REQUESTS: 2000,   // 2 segundos para solicitudes pendientes
  CONNECTION_CHECK: 1000,   // 1 segundo para verificación de conexión
} as const;

// ==================== STORAGE KEYS ====================
export const STORAGE_KEYS = {
  WALLETS: 'wallets',
  SELECTED_WALLET: 'selectedWallet',
  CONNECTED_ACCOUNT: 'connectedAccount',
  ACTIVE_NETWORK: 'activeNetwork',
  NETWORKS: 'networks',
  PENDING_CONNECT: 'pendingConnectRequest',
  PENDING_TRANSACTIONS: 'pendingTransactionRequests',
  PENDING_TRANSACTION: 'pendingTransactionRequest', // Formato antiguo (compatibilidad)
  PENDING_SIGN: 'pendingSignRequest',
  CURRENT_TRANSACTION_REQUEST_ID: 'currentTransactionRequestId',
  CURRENT_SIGN_REQUEST_ID: 'currentSignRequestId',
  LOGS: 'logs',
  TRANSACTION_HISTORY: 'transactionHistory',
  SIGNATURE_HISTORY: 'signatureHistory',
} as const;

// ==================== TIMEOUTS ====================
export const TIMEOUTS = {
  MESSAGE: 30000,           // 30 segundos para mensajes de Chrome
  RPC_REQUEST: 5000,        // 5 segundos para solicitudes RPC
  REQUEST_TIMEOUT: 30000,  // 30 segundos timeout general
  UI_UPDATE_DELAY: 500,    // 500ms delay para actualizaciones de UI
  STATE_UPDATE_DELAY: 150, // 150ms delay para actualizaciones de estado
} as const;

// ==================== LIMITS ====================
export const LIMITS = {
  MAX_LOGS: 1000,
  MAX_HISTORY_ITEMS: 100,
  MAX_BADGE_COUNT: 99,
  MIN_ETH_ADDRESS_LENGTH: 42,
} as const;

// ==================== NETWORK CONFIG ====================
export const DEFAULT_CHAIN_ID = '0x7a69';
export const DEFAULT_RPC_URL = 'http://localhost:8545';

// ==================== TEST MNEMONICS ====================
export const TEST_MNEMONICS = [
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
  'zoo zoo zoo zoo zoo zoo zoo zoo zoo zoo zoo wrong',
  'legal winner thank year wave sausage worth useful legal winner thank yellow',
] as const;

// ==================== VALIDATION CONSTANTS ====================
export const VALIDATION = {
  ETH_ADDRESS_LENGTH: 42,
  MNEMONIC_WORD_COUNT: [12, 24],
  BALANCE_DECIMALS: 6,
} as const;

// ==================== UI CONSTANTS ====================
export const UI = {
  MODAL_CLOSE_DELAY: 100,
  BADGE_COLOR: '#dc3545',
  DEBOUNCE_DELAY: 300,
} as const;

// ==================== ERROR MESSAGES ====================
export const ERROR_MESSAGES = {
  WALLET_NOT_FOUND: 'Wallet no encontrada',
  INVALID_MNEMONIC: 'Mnemonic inválido. Debe tener 12 o 24 palabras.',
  NO_WALLETS: 'No hay wallets disponibles',
  NETWORK_ERROR: 'Error de conexión con la red',
  TRANSACTION_ERROR: 'Error al procesar la transacción',
  SIGN_ERROR: 'Error al firmar el mensaje',
  RPC_TIMEOUT: 'Timeout al conectar con el nodo RPC',
} as const;

// ==================== SUCCESS MESSAGES ====================
export const SUCCESS_MESSAGES = {
  WALLET_CREATED: 'Wallet creada exitosamente',
  WALLET_IMPORTED: 'Wallet importada correctamente',
  NETWORK_CHANGED: 'Red cambiada exitosamente',
  TRANSACTION_SENT: 'Transacción enviada exitosamente',
  MESSAGE_SIGNED: 'Mensaje firmado exitosamente',
} as const;

// ==================== REQUEST TYPES ====================
export const REQUEST_TYPES = {
  CONNECT: 'connect',
  TRANSACTION: 'transaction',
  SIGN: 'sign',
} as const;

export type RequestType = typeof REQUEST_TYPES[keyof typeof REQUEST_TYPES];

// ==================== ALERT TYPES ====================
export const ALERT_TYPES = {
  INFO: 'info',
  SUCCESS: 'success',
  ERROR: 'error',
} as const;

export type AlertType = typeof ALERT_TYPES[keyof typeof ALERT_TYPES];


