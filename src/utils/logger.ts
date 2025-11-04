// Sistema de Logging Completo
// Cumple requisitos 13-16: Logs de llamadas, eventos, errores con colores, y operaciones

export const LogLevel = {
  INFO: 'info',
  WARN: 'warn',
  ERROR: 'error',
  SUCCESS: 'success'
} as const;

export type LogLevel = typeof LogLevel[keyof typeof LogLevel];

export const LogCategory = {
  PROVIDER_CALL: 'provider_call',
  EVENT: 'event',
  TRANSACTION: 'transaction',
  SIGNATURE: 'signature',
  ERROR: 'error',
  SYSTEM: 'system'
} as const;

export type LogCategory = typeof LogCategory[keyof typeof LogCategory];

export interface LogEntry {
  id: string;
  timestamp: number;
  level: LogLevel;
  category: LogCategory;
  message: string;
  data?: any;
  method?: string;
  params?: any[];
  result?: any;
  error?: string;
}

const MAX_LOGS = 1000; // Máximo de logs a mantener en storage
const MAX_HISTORY_ITEMS = 100; // Máximo de transacciones/firmas en historial

/**
 * Obtiene color según el nivel de log
 */
function getLogColor(level: LogLevel): string {
  switch (level) {
    case LogLevel.ERROR:
      return '#ff0000'; // Rojo
    case LogLevel.WARN:
      return '#ffaa00'; // Amarillo
    case LogLevel.SUCCESS:
      return '#00ff00'; // Verde
    case LogLevel.INFO:
      return '#0066ff'; // Azul
    default:
      return '#666666'; // Gris
  }
}

/**
 * Formatea timestamp a string legible
 */
function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleString('es-ES', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

/**
 * Genera ID único para log
 */
function generateLogId(): string {
  return `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Log a la consola con colores
 */
function logToConsole(entry: LogEntry): void {
  const color = getLogColor(entry.level);
  const timestamp = formatTimestamp(entry.timestamp);
  const prefix = `[${timestamp}] [${entry.category.toUpperCase()}]`;
  
  const styles = `color: ${color}; font-weight: bold;`;
  
  switch (entry.level) {
    case LogLevel.ERROR:
      console.error(`%c${prefix}`, styles, entry.message, entry.data || entry.error || '');
      break;
    case LogLevel.WARN:
      console.warn(`%c${prefix}`, styles, entry.message, entry.data || '');
      break;
    case LogLevel.SUCCESS:
      console.log(`%c${prefix}`, styles, entry.message, entry.data || '');
      break;
    default:
      console.log(`%c${prefix}`, styles, entry.message, entry.data || '');
  }
}

/**
 * Guarda log en chrome.storage.local
 */
async function saveLog(entry: LogEntry): Promise<void> {
  try {
    // Verificar que chrome.storage esté disponible
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
      // En contextos donde chrome.storage no está disponible, solo log a consola
      return;
    }
    
    // Obtener logs existentes
    const result = await chrome.storage.local.get(['logs', 'transactionHistory', 'signatureHistory']);
    const logs: LogEntry[] = result.logs || [];
    
    // Agregar nuevo log
    logs.push(entry);
    
    // Limitar tamaño (mantener solo los últimos MAX_LOGS)
    if (logs.length > MAX_LOGS) {
      logs.shift(); // Eliminar el más antiguo
    }
    
    // Guardar logs
    try {
      await chrome.storage.local.set({ logs });
    } catch (error) {
      // Ignorar errores de storage en contextos donde no está disponible
      console.warn('[Logger] Error saving logs to storage:', error);
    }
    
    // Guardar en historiales específicos según categoría
    if (entry.category === LogCategory.TRANSACTION) {
      const transactionHistory = result.transactionHistory || [];
      transactionHistory.push({
        id: entry.id,
        timestamp: entry.timestamp,
        method: entry.method || 'eth_sendTransaction',
        params: entry.params,
        result: entry.result,
        error: entry.error,
        message: entry.message
      });
      
      // Limitar historial de transacciones
      if (transactionHistory.length > MAX_HISTORY_ITEMS) {
        transactionHistory.shift();
      }
      
      try {
        await chrome.storage.local.set({ transactionHistory });
      } catch (error) {
        console.warn('[Logger] Error saving transaction history:', error);
      }
    }
    
    if (entry.category === LogCategory.SIGNATURE) {
      const signatureHistory = result.signatureHistory || [];
      signatureHistory.push({
        id: entry.id,
        timestamp: entry.timestamp,
        method: entry.method || 'eth_signTypedData_v4',
        params: entry.params,
        result: entry.result,
        error: entry.error,
        message: entry.message
      });
      
      // Limitar historial de firmas
      if (signatureHistory.length > MAX_HISTORY_ITEMS) {
        signatureHistory.shift();
      }
      
      try {
        await chrome.storage.local.set({ signatureHistory });
      } catch (error) {
        console.warn('[Logger] Error saving signature history:', error);
      }
    }
  } catch (error) {
    // Silenciar errores de storage para no interrumpir el flujo
    // Esto es especialmente importante en content scripts donde el storage puede no estar disponible
    console.warn('[Logger] Error saving log:', error);
  }
}

/**
 * Logger principal
 */
export class Logger {
  /**
   * Log de llamada al proveedor
   */
  static logProviderCall(method: string, params?: any[], result?: any, error?: string): void {
    const entry: LogEntry = {
      id: generateLogId(),
      timestamp: Date.now(),
      level: error ? LogLevel.ERROR : LogLevel.INFO,
      category: LogCategory.PROVIDER_CALL,
      message: error ? `Llamada fallida: ${method}` : `Llamada al proveedor: ${method}`,
      method,
      params,
      result,
      error
    };
    
    logToConsole(entry);
    saveLog(entry);
  }
  
  /**
   * Log de evento emitido
   */
  static logEvent(eventType: string, data?: any): void {
    const entry: LogEntry = {
      id: generateLogId(),
      timestamp: Date.now(),
      level: LogLevel.INFO,
      category: LogCategory.EVENT,
      message: `Evento emitido: ${eventType}`,
      data: { eventType, ...data }
    };
    
    logToConsole(entry);
    saveLog(entry);
  }
  
  /**
   * Log de error
   */
  static logError(message: string, error?: any): void {
    const entry: LogEntry = {
      id: generateLogId(),
      timestamp: Date.now(),
      level: LogLevel.ERROR,
      category: LogCategory.ERROR,
      message,
      error: error instanceof Error ? error.message : String(error),
      data: error
    };
    
    logToConsole(entry);
    saveLog(entry);
  }
  
  /**
   * Log de transacción
   */
  static logTransaction(method: string, params?: any[], result?: any, error?: string): void {
    const entry: LogEntry = {
      id: generateLogId(),
      timestamp: Date.now(),
      level: error ? LogLevel.ERROR : LogLevel.SUCCESS,
      category: LogCategory.TRANSACTION,
      message: error ? `Transacción fallida: ${method}` : `Transacción exitosa: ${method}`,
      method,
      params,
      result,
      error
    };
    
    logToConsole(entry);
    saveLog(entry);
  }
  
  /**
   * Log de firma
   */
  static logSignature(method: string, params?: any[], result?: any, error?: string): void {
    const entry: LogEntry = {
      id: generateLogId(),
      timestamp: Date.now(),
      level: error ? LogLevel.ERROR : LogLevel.SUCCESS,
      category: LogCategory.SIGNATURE,
      message: error ? `Firma fallida: ${method}` : `Firma exitosa: ${method}`,
      method,
      params,
      result,
      error
    };
    
    logToConsole(entry);
    saveLog(entry);
  }
  
  /**
   * Log de sistema
   */
  static logSystem(message: string, data?: any): void {
    const entry: LogEntry = {
      id: generateLogId(),
      timestamp: Date.now(),
      level: LogLevel.INFO,
      category: LogCategory.SYSTEM,
      message,
      data
    };
    
    logToConsole(entry);
    saveLog(entry);
  }
  
  /**
   * Obtener todos los logs
   */
  static async getLogs(): Promise<LogEntry[]> {
    try {
      const result = await chrome.storage.local.get(['logs']);
      return result.logs || [];
    } catch (error) {
      console.error('[Logger] Error getting logs:', error);
      return [];
    }
  }
  
  /**
   * Obtener historial de transacciones
   */
  static async getTransactionHistory(): Promise<any[]> {
    try {
      const result = await chrome.storage.local.get(['transactionHistory']);
      return result.transactionHistory || [];
    } catch (error) {
      console.error('[Logger] Error getting transaction history:', error);
      return [];
    }
  }
  
  /**
   * Obtener historial de firmas
   */
  static async getSignatureHistory(): Promise<any[]> {
    try {
      const result = await chrome.storage.local.get(['signatureHistory']);
      return result.signatureHistory || [];
    } catch (error) {
      console.error('[Logger] Error getting signature history:', error);
      return [];
    }
  }
  
  /**
   * Limpiar todos los logs
   */
  static async clearLogs(): Promise<void> {
    try {
      await chrome.storage.local.set({
        logs: [],
        transactionHistory: [],
        signatureHistory: []
      });
    } catch (error) {
      console.error('[Logger] Error clearing logs:', error);
    }
  }
}

