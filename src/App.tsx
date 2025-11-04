import { useState, useCallback, useMemo } from 'react';
import './App.css';
import { useWallets } from './hooks/useWallets';
import { useBalances } from './hooks/useBalances';
import { usePendingRequests } from './hooks/usePendingRequests';
import { useNetworks } from './hooks/useNetworks';
import type { AlertModal } from './types';
import { TEST_MNEMONICS, TIMEOUTS, SUCCESS_MESSAGES, ERROR_MESSAGES } from './constants';
import { formatTimeAgo, formatAddress, getRequestTypeLabel } from './utils/formatting';
import { addressesEqual } from './utils/walletValidation';

function App() {
  // Custom Hooks - Gestión de estado centralizada
  const {
    wallets,
    selectedWallet,
    isCreating,
    isImporting,
    createWallet: createWalletHook,
    importWallet: importWalletHook,
    selectWallet,
    loadWallets,
    resetWallets,
  } = useWallets();

  const { balances, loadingBalances } = useBalances(wallets, selectedWallet);
  const { pendingRequests, resumeRequest } = usePendingRequests();
  const { activeNetwork, allNetworks, switchNetwork: switchNetworkHook } = useNetworks();

  // Estado local de UI
  const [showMnemonic, setShowMnemonic] = useState(false);
  const [showImportForm, setShowImportForm] = useState(false);
  const [importMnemonic, setImportMnemonic] = useState('');
  const [showNetworkManager, setShowNetworkManager] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [alertModal, setAlertModal] = useState<AlertModal>({
    show: false,
    title: '',
    message: '',
    type: 'info',
  });

  // Funciones helper
  const showAlert = useCallback(
    (title: string, message: string, type: AlertModal['type'] = 'info') => {
      setAlertModal({ show: true, title, message, type });
    },
    []
  );

  const closeAlert = useCallback(() => {
    setAlertModal({ show: false, title: '', message: '', type: 'info' });
  }, []);

  // Crear wallet con manejo de errores mejorado
  const createWallet = useCallback(async () => {
    setShowImportForm(false);
    try {
      await createWalletHook();
      setTimeout(() => {
        setShowMnemonic(true);
      }, TIMEOUTS.STATE_UPDATE_DELAY);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : ERROR_MESSAGES.NETWORK_ERROR;
      showAlert('Error', `Error al crear wallet: ${errorMsg}`, 'error');
    }
  }, [createWalletHook, showAlert]);

  // Importar wallet con validación
  const importWallet = useCallback(async () => {
    if (!importMnemonic.trim()) {
      showAlert('Error', ERROR_MESSAGES.INVALID_MNEMONIC, 'error');
      return;
    }

    try {
      await importWalletHook(importMnemonic);
      setShowImportForm(false);
      setImportMnemonic('');
      showAlert('Éxito', SUCCESS_MESSAGES.WALLET_IMPORTED, 'success');
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : ERROR_MESSAGES.NETWORK_ERROR;
      showAlert('Error', `Error al importar wallet: ${errorMsg}`, 'error');
    }
  }, [importMnemonic, importWalletHook, showAlert]);

  // Cambiar red con manejo de errores
  const switchNetwork = useCallback(
    async (chainId: string) => {
      try {
        await switchNetworkHook(chainId);
        const networkName = allNetworks[chainId]?.chainName || chainId;
        showAlert('Red Cambiada', `Red cambiada a ${networkName}`, 'success');
      } catch (error) {
        const errorMsg =
          error instanceof Error ? error.message : ERROR_MESSAGES.NETWORK_ERROR;
        showAlert('Error', `Error: ${errorMsg}`, 'error');
      }
    },
    [switchNetworkHook, allNetworks, showAlert]
  );

  // Resetear wallets
  const confirmReset = useCallback(async () => {
    setShowResetConfirm(false);
    try {
      await resetWallets();
      setShowMnemonic(false);
      setShowImportForm(false);
      setImportMnemonic('');
    } catch (error) {
      console.error('Error resetting wallet:', error);
    }
  }, [resetWallets]);

  // Helper para usar mnemonic de prueba
  const useTestMnemonic = useCallback((index: number) => {
    if (index >= 0 && index < TEST_MNEMONICS.length) {
      setImportMnemonic(TEST_MNEMONICS[index]);
    }
  }, []);

  // Memoizar wallets válidas para evitar recálculos
  const validWallets = useMemo(
    () => wallets.filter((wallet) => wallet && wallet.address),
    [wallets]
  );

  // Memoizar si la wallet está seleccionada
  const isWalletSelected = useCallback(
    (address: string) => {
      return selectedWallet ? addressesEqual(selectedWallet.address, address) : false;
    },
    [selectedWallet]
  );

  return (
    <>
      {/* Modal de confirmación de reset */}
      {showResetConfirm && (
        <div className="modal-overlay" onClick={() => setShowResetConfirm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>¿Resetear Wallet?</h3>
            <p>
              ¿Estás seguro de que quieres resetear la wallet? Esto eliminará todas las wallets
              guardadas. Esta acción no se puede deshacer.
            </p>
            <div className="modal-actions">
              <button
                className="btn-secondary"
                onClick={() => setShowResetConfirm(false)}
              >
                Cancelar
              </button>
              <button className="btn-primary btn-danger" onClick={confirmReset}>
                Aceptar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de alerta */}
      {alertModal.show && (
        <div className="modal-overlay" onClick={closeAlert}>
          <div className="modal-content modal-alert" onClick={(e) => e.stopPropagation()}>
            <h3
              className={
                alertModal.type === 'error'
                  ? 'modal-error'
                  : alertModal.type === 'success'
                    ? 'modal-success'
                    : 'modal-info'
              }
            >
              {alertModal.title}
            </h3>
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
          <h1>🔐 Codecrypto Wallet</h1>
          {activeNetwork && (
            <div
              style={{
                fontSize: '12px',
                color: 'var(--color-text-muted)',
                marginTop: '4px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                justifyContent: 'center',
              }}
            >
              <span>🌐 {activeNetwork.chainName}</span>
              <button
                onClick={() => setShowNetworkManager(!showNetworkManager)}
                style={{
                  padding: '2px 8px',
                  fontSize: '11px',
                  background: 'var(--color-primary)',
                  color: 'var(--color-text-primary)',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
              >
                {showNetworkManager ? 'Ocultar' : 'Gestionar'}
              </button>
            </div>
          )}
        </header>

        <main className="main">
          {/* Sección de solicitudes pendientes */}
          {pendingRequests.length > 0 && (
            <div className="pending-requests-container">
              <h3>⏳ Solicitudes Pendientes ({pendingRequests.length})</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {pendingRequests.map((request) => (
                  <div key={request.id} className="pending-request-item">
                    <div style={{ flex: 1 }}>
                      <div className="pending-request-label">
                        {getRequestTypeLabel(request.type)}
                      </div>
                      <div className="pending-request-origin">{request.origin}</div>
                      <div className="pending-request-time">
                        {formatTimeAgo(request.timestamp)}
                      </div>
                    </div>
                    <button
                      onClick={() => resumeRequest(request.type, request.id)}
                      className="btn-resume"
                    >
                      Revisar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Gestor de redes */}
          {showNetworkManager && (
            <div className="network-manager">
              <h3
                style={{
                  marginTop: 0,
                  marginBottom: '12px',
                  fontSize: '14px',
                  color: 'var(--color-text-dark)',
                }}
              >
                🌐 Gestión de Redes
              </h3>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  maxHeight: '200px',
                  overflowY: 'auto',
                }}
              >
                {Object.values(allNetworks).map((network) => {
                  const isActive = activeNetwork?.chainId === network.chainId;
                  return (
                    <div
                      key={network.chainId}
                      style={{
                        padding: '8px',
                        background: isActive
                          ? 'rgba(102, 126, 234, 0.1)'
                          : 'var(--color-text-primary)',
                        border: isActive
                          ? '2px solid var(--color-primary)'
                          : '1px solid var(--color-bg-light-border)',
                        borderRadius: '4px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        cursor: !isActive ? 'pointer' : 'default',
                        transition: 'all 0.2s',
                      }}
                      onClick={() => !isActive && switchNetwork(network.chainId)}
                    >
                      <div>
                        <div
                          style={{
                            fontWeight: 'bold',
                            fontSize: '13px',
                            color: 'var(--color-text-dark)',
                          }}
                        >
                          {network.chainName}
                          {isActive && (
                            <span
                              style={{
                                marginLeft: '8px',
                                color: 'var(--color-primary)',
                              }}
                            >
                              ✓ Activa
                            </span>
                          )}
                        </div>
                        <div
                          style={{
                            fontSize: '11px',
                            color: 'var(--color-text-dark-tertiary)',
                            fontFamily: 'monospace',
                          }}
                        >
                          Chain ID: {network.chainId} ({parseInt(network.chainId, 16)})
                        </div>
                      </div>
                      {!isActive && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            switchNetwork(network.chainId);
                          }}
                          style={{
                            padding: '4px 12px',
                            fontSize: '11px',
                            background: 'var(--color-primary)',
                            color: 'var(--color-text-primary)',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            transition: 'all 0.2s',
                          }}
                        >
                          Cambiar
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Contenido principal */}
          {wallets.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🔐</div>
              <p>No tienes wallets todavía</p>

              {!showMnemonic && !showImportForm && (
                <div className="actions">
                  <button
                    className="btn-primary"
                    onClick={createWallet}
                    disabled={isCreating}
                  >
                    {isCreating ? 'Creando...' : 'Crear Nueva Wallet'}
                  </button>
                  <button
                    className="btn-secondary"
                    onClick={() => setShowImportForm(true)}
                    disabled={isCreating}
                  >
                    Importar Wallet
                  </button>
                </div>
              )}

              {isCreating && (
                <p
                  style={{
                    marginTop: '12px',
                    color: 'var(--color-text-muted)',
                    fontSize: '14px',
                  }}
                >
                  Creando wallet...
                </p>
              )}

              {showMnemonic && (
                <div className="mnemonic-warning">
                  <p>
                    <strong>⚠️ IMPORTANTE:</strong>
                  </p>
                  <p>Guarda tu frase de recuperación:</p>
                  {selectedWallet ? (
                    <>
                      <p className="mnemonic-phrase">{selectedWallet.mnemonic}</p>
                      <p className="small-text">No la compartas con nadie</p>
                    </>
                  ) : wallets.length > 0 && wallets[0] ? (
                    <>
                      <p className="mnemonic-phrase">{wallets[0].mnemonic}</p>
                      <p className="small-text">No la compartas con nadie</p>
                    </>
                  ) : (
                    <p>Cargando mnemonic...</p>
                  )}
                  <button
                    className="btn-primary"
                    onClick={() => {
                      setShowMnemonic(false);
                      loadWallets();
                    }}
                  >
                    Entendido
                  </button>
                </div>
              )}

              {showImportForm && (
                <div className="import-form">
                  <h3>Importar Wallet</h3>
                  <p className="small-text">Ingresa tu frase de 12 palabras:</p>

                  <textarea
                    className="mnemonic-input"
                    value={importMnemonic}
                    onChange={(e) => setImportMnemonic(e.target.value)}
                    placeholder="Escribe las 12 palabras separadas por espacios"
                    rows={3}
                  />

                  <div className="test-mnemonics">
                    <p className="small-text">Mnemonics de prueba:</p>
                    <div className="test-buttons">
                      {TEST_MNEMONICS.map((_, index) => (
                        <button
                          key={index}
                          className="btn-test"
                          onClick={() => useTestMnemonic(index)}
                        >
                          Test {index + 1}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="form-actions">
                    <button
                      className="btn-primary"
                      onClick={importWallet}
                      disabled={isImporting || !importMnemonic.trim()}
                    >
                      {isImporting ? 'Importando...' : 'Importar'}
                    </button>
                    <button
                      className="btn-secondary"
                      onClick={() => {
                        setShowImportForm(false);
                        setImportMnemonic('');
                      }}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="wallets-list">
              <div className="wallets-header">
                <h2>Wallets ({wallets.length})</h2>
                <div className="action-buttons">
                  <button
                    className="btn-create"
                    onClick={createWallet}
                    disabled={isCreating}
                  >
                    +
                  </button>
                  {wallets.length > 0 && (
                    <button
                      className="btn-secondary"
                      onClick={() => setShowResetConfirm(true)}
                      style={{ marginLeft: '8px', fontSize: '11px', padding: '4px 8px' }}
                      title="Resetear todas las wallets"
                    >
                      🔄 Reset
                    </button>
                  )}
                </div>
              </div>
              {validWallets.map((wallet) => {
                const isSelected = isWalletSelected(wallet.address);
                return (
                  <div
                    key={wallet.address}
                    className={`wallet-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => selectWallet(wallet.address)}
                  >
                    <div className="wallet-address">{formatAddress(wallet.address)}</div>
                    <div className="wallet-balance">
                      {loadingBalances.has(wallet.address) ? (
                        <span style={{ opacity: 0.6 }}>Cargando...</span>
                      ) : balances[wallet.address] ? (
                        `${balances[wallet.address]} ETH`
                      ) : (
                        '0.000000 ETH'
                      )}
                    </div>
                    {isSelected && <div className="wallet-badge">✓</div>}
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </>
  );
}

export default App;
