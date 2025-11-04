// Content Script - Se ejecuta en el contexto de las páginas web

import { Logger } from './utils/logger'

// Función para verificar si el runtime es válido
function isRuntimeValid(): boolean {
  try {
    if (!chrome || !chrome.runtime) {
      return false;
    }
    // Intentar acceder a chrome.runtime.id puede lanzar un error si el contexto está invalidado
    const id = chrome.runtime.id;
    return id !== undefined && id !== null;
  } catch (error: any) {
    // Si hay un error al acceder a chrome.runtime, el contexto está invalidado
    if (error?.message?.includes('Extension context invalidated') || 
        error?.message?.includes('message port closed')) {
      return false;
    }
    return false;
  }
}

// Inyectar el inject script en la página
function injectInpageScript() {
  // Verificar si ya está inyectado
  try {
    if ((window as any).codecrypto) {
      return;
    }
  } catch (e) {
    // Silenciar error
  }

  try {
    const script = document.createElement('script');
    script.src = chrome.runtime.getURL('src/inject.ts');
    script.type = 'text/javascript';
    
    script.onload = function () {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
    
    script.onerror = function(error) {
      console.error('[Codecrypto] Error cargando script:', error);
    };
    
    (document.head || document.documentElement).appendChild(script);
  } catch (error) {
    console.error('[Codecrypto] Error injecting inpage script:', error);
  }
}

// Inyectar el script al cargar
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', injectInpageScript);
} else {
  injectInpageScript();
}

// Escuchar mensajes desde la página (inject script)
window.addEventListener('message', (event: any) => {
  // Solo aceptar mensajes de la misma ventana
  if (event.source !== window) {
    return;
  }

  // Solo procesar mensajes que tengan el formato de nuestra extensión
  if (event.data && event.data.source === 'codecrypto-extension') {
    const requestId = event.data.requestId;

    // Verificar si el runtime es válido antes de enviar mensaje
    if (!isRuntimeValid()) {
      // Silenciar el warning para no spammear la consola
      // El error ya se maneja enviando un mensaje de error a la página
      
      // Enviar error de vuelta a la página de forma más amigable
      window.postMessage(
        {
          source: 'codecrypto-content',
          requestId,
          success: false,
          error: 'Extension context invalidated. Please reload the page to reconnect.',
        },
        '*'
      );
      return;
    }

    // Reenviar el mensaje al background script
    try {
      // Verificar runtime nuevamente antes de enviar (por si cambió entre verificaciones)
      if (!isRuntimeValid()) {
        window.postMessage(
          {
            source: 'codecrypto-content',
            requestId,
            success: false,
            error: 'Extension context invalidated. Please reload the page.',
          },
          '*'
        );
        return;
      }

      chrome.runtime.sendMessage(
        {
          method: event.data.method,
          params: event.data.params,
          injectRequestId: requestId, // Incluir el requestId del inject script
        },
        (response: any) => {
          // Verificar si hubo un error de runtime
          if (chrome.runtime.lastError) {
            // Ignorar errores específicos que son normales para mensajes asíncronos
            const errorMsg = chrome.runtime.lastError.message;
            
            // Si el contexto está invalidado, enviar mensaje más claro
            if (errorMsg && (errorMsg.includes('Extension context invalidated') || 
                             errorMsg.includes('message port closed') ||
                             errorMsg.includes('Receiving end does not exist'))) {
              // Solo loggear si no es un error esperado (canal cerrado es normal para async)
              if (!errorMsg.includes('message channel closed')) {
                // No loggear para evitar spam - el usuario puede recargar la página
              }
              
              // Solo enviar error si no es un canal cerrado (mensajes asíncronos son normales)
              if (errorMsg && !errorMsg.includes('message channel closed')) {
                window.postMessage(
                  {
                    source: 'codecrypto-content',
                    requestId,
                    success: false,
                    error: 'Extension context invalidated. Please reload the page.',
                  },
                  '*'
                );
              }
              return;
            }
            
            // Otros errores
            if (errorMsg && !errorMsg.includes('message channel closed')) {
              console.error('[Codecrypto] Runtime error:', errorMsg);
              window.postMessage(
                {
                  source: 'codecrypto-content',
                  requestId,
                  success: false,
                  error: errorMsg,
                },
                '*'
              );
            }
            return;
          }

          // Solo procesar respuesta si existe
          if (response) {
            // Reenviar la respuesta de vuelta a la página
            window.postMessage(
              {
                source: 'codecrypto-content',
                requestId,
                ...response,
              },
              '*'
            );
          }
          // Si no hay respuesta, puede ser un método asíncrono que se resolverá más tarde
        }
      );
    } catch (error: any) {
      // Si el error es de contexto invalidado, dar mensaje más claro
      const errorMessage = error.message || 'Failed to send message to background';
      if (errorMessage.includes('Extension context invalidated') || 
          errorMessage.includes('Receiving end does not exist')) {
        window.postMessage(
          {
            source: 'codecrypto-content',
            requestId,
            success: false,
            error: 'Extension context invalidated. Please reload the page to reconnect.',
          },
          '*'
        );
      } else {
        console.error('[Codecrypto] Error sending message to background:', error);
        window.postMessage(
          {
            source: 'codecrypto-content',
            requestId,
            success: false,
            error: errorMessage,
          },
          '*'
        );
      }
    }
  }
});

// Escuchar mensajes del background (para confirmación de conexión)
chrome.runtime.onMessage.addListener((message: any) => {
  // Si es un mensaje de confirmación de conexión desde el background
  if (message.type === 'CONNECT_CONFIRMED') {
    // Enviar el mensaje a la página para que las promises en el inject script se resuelvan
    window.postMessage(
      {
        source: 'codecrypto-content',
        requestId: message.requestId, // Incluir el requestId original del inject script
        ...message
      },
      '*'
    );
  }
  
  // Si es un mensaje de confirmación de transacción desde el background
  if (message.type === 'TX_CONFIRMED') {
    // Enviar el mensaje a la página para que las promises en el inject script se resuelvan
    window.postMessage(
      {
        source: 'codecrypto-content',
        requestId: message.requestId, // Incluir el requestId original del inject script
        ...message
      },
      '*'
    );
  }
  
  // Si es un mensaje de confirmación de firma desde el background
  if (message.type === 'SIGN_CONFIRMED') {
    // Enviar el mensaje a la página para que las promises en el inject script se resuelvan
    window.postMessage(
      {
        source: 'codecrypto-content',
        requestId: message.requestId, // Incluir el requestId original del inject script
        ...message
      },
      '*'
    );
  }
  
  // Si es un mensaje de accountsChanged desde el background
  if (message.type === 'accountsChanged') {
    // Log de evento reenviado (protegido contra errores)
    try {
      Logger.logEvent('accountsChanged', { accounts: message.accounts || [] });
    } catch (error) {
      // Silenciar errores de logging en content script
      console.warn('[Codecrypto] Error logging event:', error);
    }
    
    // Enviar el evento accountsChanged al inject script
    window.postMessage(
      {
        source: 'codecrypto-content',
        type: 'accountsChanged',
        accounts: message.accounts || []
      },
      '*'
    );
  }
  
  // Si es un mensaje de chainChanged desde el background
  if (message.type === 'chainChanged') {
    // Log de evento reenviado (protegido contra errores)
    try {
      Logger.logEvent('chainChanged', { chainId: message.chainId });
    } catch (error) {
      // Silenciar errores de logging en content script
      console.warn('[Codecrypto] Error logging event:', error);
    }
    
    // Enviar el evento chainChanged al inject script
    window.postMessage(
      {
        source: 'codecrypto-content',
        type: 'chainChanged',
        chainId: message.chainId
      },
      '*'
    );
  }
  
  return false;
});
