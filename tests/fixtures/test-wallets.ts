import type { WalletData } from '../../src/types';

/**
 * Fixtures de wallets para pruebas
 */

export const mockWallet1: WalletData = {
  address: '0x9858EfFD232B4033E47d90003D41EC34EcaEda94',
  mnemonic: 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
  privateKey: '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
  publicKey: '0x...'
};

export const mockWallet2: WalletData = {
  address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
  mnemonic: 'zoo zoo zoo zoo zoo zoo zoo zoo zoo zoo zoo wrong',
  privateKey: '0x...',
  publicKey: '0x...'
};

export const mockWallet3: WalletData = {
  address: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
  mnemonic: 'legal winner thank year wave sausage worth useful legal winner thank yellow',
  privateKey: '0x...',
  publicKey: '0x...'
};

export const TEST_MNEMONICS = [
  mockWallet1.mnemonic,
  mockWallet2.mnemonic,
  mockWallet3.mnemonic
];

/**
 * Red de prueba (localhost)
 */
export const mockNetwork = {
  chainId: '0x7a69',
  chainName: 'Localhost',
  nativeCurrency: {
    name: 'Ether',
    symbol: 'ETH',
    decimals: 18,
  },
  rpcUrls: ['http://localhost:8545'],
  blockExplorerUrls: [],
};


