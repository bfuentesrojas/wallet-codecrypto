import { useEffect, useState } from 'react'
import './App.css'

interface TransactionData {
  from: string
  to: string
  value: string
  gas?: string
  gasPrice?: string
  maxFeePerGas?: string // EIP-1559
  maxPriorityFeePerGas?: string // EIP-1559
  type?: string | number // 0 = legacy, 2 = EIP-1559
}

function Transaction() {
  const [transactionData, setTransactionData] = useState<TransactionData | null>(null)
  const [requestId, setRequestId] = useState<string>('')
  const [origin, setOrigin] = useState<string>('')
  const [alertModal, setAlertModal] = useState<{ show: boolean; message: string }>({
    show: false,
    message: ''
  })

  function showAlert(message: string) {
    setAlertModal({ show: true, message })
  }

  function closeAlert() {
    setAlertModal({ show: false, message: '' })
  }

  useEffect(() => {
    loadTransactionRequest()
  }, [])

  async function loadTransactionRequest() {
    try {
      const result = await chrome.storage.local.get([
        'pendingTransactionRequest',
        'pendingTransactionRequests',
        'currentTransactionRequestId'
      ])

      let requestData = null;

      // Si hay un requestId específico (cuando se retoma desde popup principal)
      if (result.currentTransactionRequestId) {
        const requests = result.pendingTransactionRequests || [];
        requestData = requests.find((r: any) => r.id === result.currentTransactionRequestId);
        // Limpiar el requestId temporal después de usarlo
        chrome.storage.local.remove('currentTransactionRequestId');
      }
      
      // Si no se encontró por ID específico, intentar formato nuevo (array)
      if (!requestData && result.pendingTransactionRequests && Array.isArray(result.pendingTransactionRequests)) {
        // Tomar la más reciente (última del array)
        requestData = result.pendingTransactionRequests[result.pendingTransactionRequests.length - 1];
      }
      
      // Compatibilidad con formato antiguo (objeto único)
      if (!requestData && result.pendingTransactionRequest) {
        requestData = result.pendingTransactionRequest;
      }

      if (requestData) {
        setTransactionData(requestData.data)
        setRequestId(requestData.id)
        setOrigin(requestData.origin)
      }
    } catch (error) {
      console.error('Error loading transaction request:', error)
    }
  }

  async function handleApprove() {
    if (!transactionData || !requestId) {
      showAlert('Datos de transacción inválidos')
      return
    }

    // Enviar confirmación al background
    try {
      chrome.runtime.sendMessage({
        type: 'TX_CONFIRM',
        data: {
          requestId,
          approved: true,
        },
      }, (_response) => {
        // Ignorar errores de "message port closed" - es normal para mensajes asíncronos
        if (chrome.runtime.lastError) {
          const errorMsg = chrome.runtime.lastError.message;
          // Ignorar errores conocidos y esperados de mensajes asíncronos
          const isExpectedError = errorMsg && (
            errorMsg.includes('message channel closed') ||
            errorMsg.includes('message port closed') ||
            errorMsg.includes('receiving end does not exist')
          );
          if (!isExpectedError) {
            console.warn('[Transaction] Runtime error:', errorMsg);
          }
        }

        // Cerrar la ventana después de enviar el mensaje
        setTimeout(() => {
          window.close()
        }, 100)
      })
    } catch (error) {
      console.error('[Transaction] Error sending message:', error)
      window.close()
    }
  }

  async function handleReject() {
    if (!requestId) {
      window.close()
      return
    }

    // Enviar rechazo al background
    try {
      chrome.runtime.sendMessage({
        type: 'TX_CONFIRM',
        data: {
          requestId,
          approved: false,
        },
      }, (_response) => {
        // Ignorar errores de "message port closed" - es normal para mensajes asíncronos
        if (chrome.runtime.lastError) {
          const errorMsg = chrome.runtime.lastError.message;
          // Ignorar errores conocidos y esperados de mensajes asíncronos
          const isExpectedError = errorMsg && (
            errorMsg.includes('message channel closed') ||
            errorMsg.includes('message port closed') ||
            errorMsg.includes('receiving end does not exist')
          );
          if (!isExpectedError) {
            console.warn('[Transaction] Runtime error:', errorMsg);
          }
        }

        // Cerrar la ventana después de enviar el mensaje
        setTimeout(() => {
          window.close()
        }, 100)
      })
    } catch (error) {
      console.error('[Transaction] Error sending reject message:', error)
      window.close()
    }
  }

  function formatEther(wei: string): string {
    try {
      // Convertir de hex (0x...) a decimal
      const value = BigInt(wei)
      const ether = Number(value) / Math.pow(10, 18)
      return ether.toFixed(4)
    } catch (e) {
      return wei
    }
  }

  function formatWei(wei: string): string {
    try {
      // Convertir de hex (0x...) a Gwei (1 Gwei = 10^9 Wei)
      const value = BigInt(wei)
      const gwei = Number(value) / Math.pow(10, 9)
      return gwei.toFixed(2)
    } catch (e) {
      return wei
    }
  }

  if (!transactionData) {
    return (
      <div className="app">
        <header className="header">
          <h1>⏳ Autorizar Transacción</h1>
        </header>
        <main className="main">
          <div style={{ padding: '24px' }}>
            <p>Cargando datos de la transacción...</p>
          </div>
        </main>
      </div>
    )
  }

  return (
    <>
      {alertModal.show && (
        <div className="modal-overlay" onClick={closeAlert}>
          <div className="modal-content modal-alert" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-error">Error</h3>
            <p>{alertModal.message}</p>
            <div className="modal-actions">
              <button className="btn-primary" onClick={closeAlert}>
                Aceptar
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="app">
      <header className="header">
        <h1>🔐 Autorizar Transacción</h1>
      </header>
      <main className="main">
        <div className="connect-container" style={{ padding: '24px' }}>
          {origin && (
            <div style={{ 
              background: 'var(--color-bg-warning)', 
              border: '1px solid var(--color-bg-warning-border)', 
              borderRadius: '8px', 
              padding: '12px',
              marginBottom: '16px',
              fontSize: '13px',
              color: 'var(--color-bg-warning-text)'
            }}>
              <strong>🌐 Desde:</strong> {origin}
            </div>
          )}

          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ marginBottom: '12px', color: 'var(--color-text-dark)' }}>Detalles de la Transacción</h3>
            
            <div style={{ 
              background: 'var(--color-bg-light)', 
              border: '1px solid var(--color-bg-light-border)', 
              borderRadius: '8px', 
              padding: '16px',
              marginBottom: '12px'
            }}>
              <div style={{ marginBottom: '12px' }}>
                <strong style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--color-text-dark-tertiary)' }}>Desde:</strong>
                <span style={{ fontFamily: 'Courier New, monospace', fontSize: '13px', wordBreak: 'break-all', color: 'var(--color-text-dark)' }}>
                  {transactionData.from}
                </span>
              </div>
              
              <div style={{ marginBottom: '12px' }}>
                <strong style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--color-text-dark-tertiary)' }}>Hacia:</strong>
                <span style={{ fontFamily: 'Courier New, monospace', fontSize: '13px', wordBreak: 'break-all', color: 'var(--color-text-dark)' }}>
                  {transactionData.to}
                </span>
              </div>
              
              <div style={{ marginBottom: '12px' }}>
                <strong style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--color-text-dark-tertiary)' }}>Valor:</strong>
                <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--color-success)' }}>
                  {formatEther(transactionData.value)} ETH
                </span>
              </div>
              
              {/* Información de gas */}
              {transactionData.gas && (
                <div style={{ marginBottom: '12px' }}>
                  <strong style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--color-text-dark-tertiary)' }}>Gas Limit:</strong>
                  <span style={{ fontFamily: 'Courier New, monospace', fontSize: '13px', color: 'var(--color-text-dark)' }}>
                    {BigInt(transactionData.gas).toString()}
                  </span>
                </div>
              )}
              
              {/* EIP-1559: maxFeePerGas y maxPriorityFeePerGas */}
              {(transactionData.maxFeePerGas || transactionData.maxPriorityFeePerGas || transactionData.type === 2 || transactionData.type === '0x2') ? (
                <div style={{ 
                  marginTop: '12px', 
                  padding: '12px', 
                  background: 'rgba(102, 126, 234, 0.1)', 
                  border: '1px solid var(--color-primary)', 
                  borderRadius: '6px' 
                }}>
                  <strong style={{ display: 'block', marginBottom: '8px', fontSize: '12px', color: 'var(--color-primary)' }}>
                    ⛽ EIP-1559 Gas (Type 2)
                  </strong>
                  
                  {transactionData.maxFeePerGas && (
                    <div style={{ marginBottom: '6px', color: 'var(--color-text-dark)' }}>
                      <strong style={{ fontSize: '11px', color: 'var(--color-text-dark-tertiary)' }}>Max Fee Per Gas:</strong>
                      <span style={{ fontFamily: 'Courier New, monospace', fontSize: '12px', marginLeft: '8px', color: 'var(--color-text-dark)' }}>
                        {formatWei(transactionData.maxFeePerGas)} Gwei
                      </span>
                    </div>
                  )}
                  
                  {transactionData.maxPriorityFeePerGas && (
                    <div style={{ marginBottom: '6px', color: 'var(--color-text-dark)' }}>
                      <strong style={{ fontSize: '11px', color: 'var(--color-text-dark-tertiary)' }}>Max Priority Fee Per Gas:</strong>
                      <span style={{ fontFamily: 'Courier New, monospace', fontSize: '12px', marginLeft: '8px', color: 'var(--color-text-dark)' }}>
                        {formatWei(transactionData.maxPriorityFeePerGas)} Gwei
                      </span>
                    </div>
                  )}
                </div>
              ) : transactionData.gasPrice ? (
                <div style={{ marginBottom: '12px' }}>
                  <strong style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--color-text-dark-tertiary)' }}>Gas Price:</strong>
                  <span style={{ fontFamily: 'Courier New, monospace', fontSize: '13px', color: 'var(--color-text-dark)' }}>
                    {formatWei(transactionData.gasPrice)} Gwei
                  </span>
                </div>
              ) : null}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button 
              className="btn-secondary" 
              onClick={handleReject} 
              style={{ flex: 1 }}
            >
              ❌ Rechazar
            </button>
            <button 
              className="btn-primary" 
              onClick={handleApprove}
              style={{ flex: 1 }}
            >
              ✅ Autorizar
            </button>
          </div>
        </div>
      </main>
    </div>
    </>
  )
}

export default Transaction


