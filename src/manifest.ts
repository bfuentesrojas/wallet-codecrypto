import { defineManifest } from '@crxjs/vite-plugin'

export default defineManifest({
  manifest_version: 3,
  name: 'Codecrypto Wallet',
  version: '1.0.0',
  description: 'Wallet de Ethereum con BIP-39 y ethers.js v6',
  permissions: ['storage', 'tabs', 'alarms', 'windows', 'notifications'],
  host_permissions: ['<all_urls>'],
  
  icons: {
    16: 'public/vite.svg',
    48: 'public/vite.svg',
    128: 'public/vite.svg',
  },
  
  action: {
    default_popup: 'index.html',
    default_title: 'Codecrypto Wallet',
  },
  
  background: {
    service_worker: 'src/background.ts',
    type: 'module',
  },
  
  content_scripts: [
    {
      matches: ['<all_urls>'],
      js: ['src/content-script.ts'],
      run_at: 'document_start',
    },
  ],
  
  web_accessible_resources: [
    {
      resources: ['src/inject.ts'],
      matches: ['<all_urls>'],
    },
  ],
})
