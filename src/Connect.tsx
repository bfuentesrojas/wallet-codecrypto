import { useState, useEffect } from 'react'
import './App.css'

interface WalletData {
  address: string
  mnemonic: string
  privateKey: string
  publicKey: string
}

function Connect() {
  const [origin, setOrigin] = useState<string>('')
  const [wallets, setWallets] = useState<WalletData[]>([])
  const [selectedWallet, setSelectedWallet] = useState<WalletData | null>(null)
  const [requestId, setRequestId] = useState<string>('')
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
    loadConnectionRequest()
  }, [])

  async function loadConnectionRequest() {
    try {
      const result = await chrome.storage.local.get(['pendingConnectRequest', 'wallets', 'selectedWallet', 'connectedAccount'])
      
      // Cargar información de la solicitud
      if (result.pendingConnectRequest) {
        setOrigin(result.pendingConnectRequest.origin)
        setRequestId(result.pendingConnectRequest.id)
      }
      
      // Cargar wallets disponibles
      if (result.wallets) {
        // Filtrar wallets inválidas (sin address o sin mnemonic)
        const validWallets = result.wallets.filter((wallet: WalletData) => 
          wallet && 
          typeof wallet === 'object' && 
          wallet.address && 
          typeof wallet.address === 'string' &&
          wallet.address.length >= 42 // Dirección Ethereum válida
        )
        
        setWallets(validWallets)
        
        // Buscar la cuenta conectada si existe
        const connectedAccount = result.connectedAccount
        let walletToSelect = null
        
        if (connectedAccount) {
          walletToSelect = validWallets.find((w: WalletData) => w.address === connectedAccount)
        }
        
        // Si no hay cuenta conectada, usar la wallet seleccionada o la primera
        if (!walletToSelect) {
          walletToSelect = result.selectedWallet || (validWallets.length > 0 ? validWallets[0] : null)
        }
        
        // Validar que walletToSelect sea válida antes de establecerla
        if (walletToSelect && (!walletToSelect.address || walletToSelect.address.length < 42)) {
          walletToSelect = validWallets.length > 0 ? validWallets[0] : null
        }
        
        setSelectedWallet(walletToSelect)
      }
    } catch (error) {
      console.error('Error loading connection request:', error)
    }
  }

  async function handleConnect() {
    if (!selectedWallet) {
      showAlert('Por favor selecciona una cuenta')
      return
    }
    
    // Enviar confirmación al background
    try {
      chrome.runtime.sendMessage({
        type: 'CONNECT_CONFIRM',
        data: {
          requestId,
          account: selectedWallet.address,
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
            console.warn('[Connect] Runtime error:', errorMsg);
          }
        }
        
        // Cerrar la ventana después de enviar el mensaje
        setTimeout(() => {
          window.close()
        }, 100)
      })
    } catch (error) {
      console.error('[Connect] Error sending message:', error)
      window.close()
    }
  }

  async function handleCancel() {
    // Enviar cancelación al background
    try {
      chrome.runtime.sendMessage({
        type: 'CONNECT_CONFIRM',
        data: {
          requestId,
          account: '',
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
            console.warn('[Connect] Runtime error:', errorMsg);
          }
        }
        
        // Cerrar la ventana después de enviar el mensaje
        setTimeout(() => {
          window.close()
        }, 100)
      })
    } catch (error) {
      console.error('[Connect] Error sending cancel message:', error)
      window.close()
    }
  }

  return (
    <>
      {alertModal.show && (
        <div className="modal-overlay" onClick={closeAlert}>
          <div className="modal-content modal-alert" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-info">Atención</h3>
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
        <h1>🦊 Conectar Wallet</h1>
      </header>

      <main className="main">
        <div className="connect-container" style={{ padding: '24px' }}>
          {/* Información del origen */}
          {origin && (
            <div className="origin-info">
              <p style={{ margin: 0, fontWeight: 600, marginBottom: '8px' }}>Solicitud de conexión desde:</p>
              <p style={{ margin: 0, color: 'var(--color-primary)', wordBreak: 'break-all' }}>{origin}</p>
            </div>
          )}

          {/* Instrucciones */}
          <p style={{ marginBottom: '16px', color: 'var(--color-text-primary)' }}>Selecciona la cuenta que deseas usar:</p>

          {/* Lista de cuentas */}
          <div className="accounts-list" style={{ marginBottom: '24px' }}>
            {wallets.length === 0 ? (
              <div style={{ padding: '16px', textAlign: 'center', color: 'var(--color-text-dark-tertiary)', background: 'var(--color-text-primary)', borderRadius: '8px' }}>
                <p>No hay wallets disponibles. Por favor, crea una wallet primero.</p>
              </div>
            ) : (
              wallets
                .filter((wallet) => wallet && wallet.address && typeof wallet.address === 'string')
                .map((wallet, index) => (
                  <div
                    key={wallet.address}
                    onClick={() => setSelectedWallet(wallet)}
                    style={{
                      padding: '16px',
                      border: selectedWallet?.address === wallet.address ? '2px solid var(--color-primary)' : '1px solid var(--color-bg-light-border)',
                      borderRadius: '8px',
                      marginBottom: '12px',
                      cursor: 'pointer',
                      background: selectedWallet?.address === wallet.address ? 'rgba(102, 126, 234, 0.1)' : 'var(--color-text-primary)',
                      transition: 'all 0.2s',
                      color: 'var(--color-text-dark)'
                    }}
                  >
                    <div style={{ fontWeight: 600, marginBottom: '4px', color: 'var(--color-text-dark)' }}>
                      Cuenta {index + 1}
                    </div>
                    <div style={{ color: 'var(--color-text-dark-tertiary)', fontSize: '14px', fontFamily: 'monospace' }}>
                      {wallet.address && wallet.address.length >= 42 
                        ? `${wallet.address.slice(0, 6)}...${wallet.address.slice(-4)}`
                        : 'Dirección inválida'}
                    </div>
                  </div>
                ))
            )}
          </div>

          {/* Botones */}
          <div style={{ display: 'flex', gap: '12px' }}>
            <button 
              className="btn-secondary" 
              onClick={handleCancel}
              style={{ flex: 1 }}
            >
              Cancelar
            </button>
            <button 
              className="btn-primary" 
              onClick={handleConnect}
              disabled={!selectedWallet}
              style={{ flex: 1 }}
            >
              Conectar
            </button>
          </div>
        </div>
      </main>
    </div>
    </>
  )
}

export default Connect

