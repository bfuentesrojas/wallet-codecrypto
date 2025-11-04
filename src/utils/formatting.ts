/**
 * Utilidades de formateo
 * Funciones compartidas para formatear datos
 */

/**
 * Formatea tiempo relativo (hace X segundos/minutos/horas)
 */
export function formatTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  
  if (seconds < 60) {
    return `hace ${seconds}s`;
  }
  
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `hace ${minutes}m`;
  }
  
  const hours = Math.floor(minutes / 60);
  return `hace ${hours}h`;
}

/**
 * Formatea dirección Ethereum (primeros 6 + últimos 4 caracteres)
 */
export function formatAddress(address: string): string {
  if (!address || address.length < 42) {
    return 'Dirección inválida';
  }
  
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

/**
 * Formatea Wei a Ether
 */
export function formatEther(wei: string | bigint, decimals: number = 4): string {
  try {
    const value = typeof wei === 'string' ? BigInt(wei) : wei;
    const ether = Number(value) / Math.pow(10, 18);
    return ether.toFixed(decimals);
  } catch (e) {
    return typeof wei === 'string' ? wei : wei.toString();
  }
}

/**
 * Formatea Wei a Gwei
 */
export function formatGwei(wei: string | bigint): string {
  try {
    const value = typeof wei === 'string' ? BigInt(wei) : wei;
    const gwei = Number(value) / Math.pow(10, 9);
    return gwei.toFixed(2);
  } catch (e) {
    return typeof wei === 'string' ? wei : wei.toString();
  }
}

/**
 * Obtiene etiqueta de tipo de solicitud
 */
export function getRequestTypeLabel(type: 'connect' | 'transaction' | 'sign'): string {
  switch (type) {
    case 'connect':
      return '🔌 Conexión';
    case 'transaction':
      return '📤 Transacción';
    case 'sign':
      return '✍️ Firma';
    default:
      return '❓ Desconocida';
  }
}


