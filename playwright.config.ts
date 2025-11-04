import { defineConfig, devices } from '@playwright/test';

/**
 * Configuración de Playwright para pruebas E2E de la extensión Chrome
 */
export default defineConfig({
  testDir: './tests/e2e',
  
  /* Ejecutar pruebas en paralelo */
  fullyParallel: true,
  
  /* Fallar el build en CI si dejas los navegadores abiertos */
  forbidOnly: !!process.env.CI,
  
  /* Reintentar en CI */
  retries: process.env.CI ? 2 : 0,
  
  /* Omitir pruebas en CI */
  workers: process.env.CI ? 1 : undefined,
  
  /* Reporter a usar */
  reporter: [
    ['html'],
    ['json', { outputFile: 'test-results/results.json' }],
    ['list']
  ],
  
  /* Configuración compartida para todos los proyectos */
  use: {
    /* URL base para usar en acciones como `await page.goto('/')`. */
    baseURL: 'http://localhost:3000',
    
    /* Recopilar rastro cuando se reintenta la prueba fallida */
    trace: 'on-first-retry',
    
    /* Screenshots solo en fallos */
    screenshot: 'only-on-failure',
    
    /* Videos solo en fallos */
    video: 'only-on-failure'
  },

  /* Configurar proyectos para múltiples navegadores */
  projects: [
    {
      name: 'chromium',
      use: { 
        ...devices['Desktop Chrome'],
        // Cargar extensión en Chrome
        launchOptions: {
          args: [
            `--disable-extensions-except=${process.cwd()}/dist`,
            `--load-extension=${process.cwd()}/dist`
          ]
        }
      },
    },
  ],

  /* Ejecutar servidor de desarrollo antes de comenzar las pruebas */
  webServer: {
    command: 'python3 -m http.server 3000',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
});


