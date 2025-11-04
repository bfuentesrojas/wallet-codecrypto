import { useEffect, useState } from 'react'
import './App.css'

interface SignMessageData {
  address: string
  domain: any
  types: any
  primaryType: string
  message: any
}

function SignMessage() {
  const [signData, setSignData] = useState<SignMessageData | null>(null)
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
    loadSignRequest()
  }, [])

  async function loadSignRequest() {
    try {
      const result = await chrome.storage.local.get([
        'pendingSignRequest',
        'currentSignRequestId'
      ])

      let requestData = null;

      // Si hay un requestId específico (cuando se retoma desde popup principal)
      if (result.currentSignRequestId) {
        // Para sign, todavía usamos formato de objeto único
        if (result.pendingSignRequest && result.pendingSignRequest.id === result.currentSignRequestId) {
          requestData = result.pendingSignRequest;
        }
        // Limpiar el requestId temporal después de usarlo
        chrome.storage.local.remove('currentSignRequestId');
      }
      
      // Si no se encontró por ID específico, usar formato estándar
      if (!requestData && result.pendingSignRequest) {
        requestData = result.pendingSignRequest;
      }

      if (requestData) {
        setSignData(requestData.data)
        setRequestId(requestData.id)
        setOrigin(requestData.origin)
      }
    } catch (error) {
      console.error('Error loading sign request:', error)
    }
  }

  async function handleApprove() {
    if (!signData || !requestId) {
      showAlert('Datos de firma inválidos')
      return
    }

    // Enviar confirmación al background
    try {
      chrome.runtime.sendMessage({
        type: 'SIGN_CONFIRM',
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
            console.warn('[SignMessage] Runtime error:', errorMsg);
          }
        }

        setTimeout(() => {
          window.close()
        }, 100)
      })
    } catch (error) {
      console.error('[SignMessage] Error sending message:', error)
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
        type: 'SIGN_CONFIRM',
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
            console.warn('[SignMessage] Runtime error:', errorMsg);
          }
        }

        setTimeout(() => {
          window.close()
        }, 100)
      })
    } catch (error) {
      console.error('[SignMessage] Error sending reject message:', error)
      window.close()
    }
  }

  function formatMessage(message: any): string {
    try {
      // Formatear el mensaje de manera legible
      let formatted = '';
      for (const key in message) {
        const value = message[key];
        formatted += `${key}: ${typeof value === 'object' ? JSON.stringify(value, null, 2) : value}\n`;
      }
      return formatted.trim();
    } catch (e) {
      return JSON.stringify(message, null, 2);
    }
  }

  if (!signData) {
    return (
      <div className="app">
        <header className="header">
          <h1>⏳ Firmar Mensaje</h1>
        </header>
        <main className="main">
          <div style={{ padding: '24px' }}>
            <p>Cargando datos del mensaje...</p>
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
        <h1>✍️ Firmar Mensaje EIP-712</h1>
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
            <h3 style={{ marginBottom: '12px', color: 'var(--color-text-dark)' }}>Detalles de la Firma</h3>
            
            <div style={{ 
              background: 'var(--color-bg-light)', 
              border: '1px solid var(--color-bg-light-border)', 
              borderRadius: '8px', 
              padding: '16px',
              marginBottom: '12px'
            }}>
              <div style={{ marginBottom: '12px' }}>
                <strong style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--color-text-dark-tertiary)' }}>Dirección:</strong>
                <span style={{ fontFamily: 'Courier New, monospace', fontSize: '13px', wordBreak: 'break-all', color: 'var(--color-text-dark)' }}>
                  {signData.address}
                </span>
              </div>
              
              <div style={{ marginBottom: '12px' }}>
                <strong style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--color-text-dark-tertiary)' }}>Dominio:</strong>
                <pre style={{ 
                  fontSize: '12px', 
                  background: 'var(--color-bg-light-border)', 
                  padding: '8px', 
                  borderRadius: '4px',
                  overflow: 'auto',
                  maxHeight: '100px',
                  color: 'var(--color-text-dark)'
                }}>
                  {JSON.stringify(signData.domain, null, 2)}
                </pre>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <strong style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--color-text-dark-tertiary)' }}>Mensaje:</strong>
                <pre style={{ 
                  fontSize: '12px', 
                  background: 'var(--color-bg-light-border)', 
                  padding: '8px', 
                  borderRadius: '4px',
                  overflow: 'auto',
                  maxHeight: '150px',
                  color: 'var(--color-text-dark)'
                }}>
                  {formatMessage(signData.message)}
                </pre>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button 
              className="btn-secondary" 
              onClick={handleReject} style={{ flex: 1 }}
            >
              ❌ Rechazar
            </button>
            <button 
              className="btn-primary" 
              onClick={handleApprove}
              style={{ flex: 1 }}
            >
              ✅ Firmar
            </button>
          </div>
        </div>
      </main>
    </div>
    </>
  )
}

export default SignMessage

