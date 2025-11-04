# 💰 Guía para Cargar Ether a Wallets Locales

Esta guía te ayudará a cargar ether a las cuentas de tu wallet local para hacer pruebas.

## 📋 Requisitos

1. **Anvil corriendo**: Tu nodo local de Foundry debe estar activo en `localhost:8545`
   ```bash
   anvil
   ```

2. **Direcciones de tus wallets**: Necesitas las direcciones de las wallets que creaste en la extensión

## 🚀 Método 1: Usando el Script de Foundry (Recomendado)

### Paso 1: Obtener direcciones de tus wallets

1. Abre la extensión Codecrypto Wallet
2. Ve a la lista de wallets
3. Copia las direcciones de las wallets que quieres cargar

### Paso 2: Ejecutar el script

**Opción A: Usar direcciones predefinidas de Anvil**
```bash
./scripts/fund-wallets.sh default
```

**Opción B: Especificar tus direcciones**
```bash
./scripts/fund-wallets.sh 0xTuDireccion1 0xTuDireccion2 0xTuDireccion3
```

Esto enviará **100 ETH** a cada dirección desde la cuenta 0 de Anvil (que tiene 10000 ETH por defecto).

## 🔧 Método 2: Usando `cast send` directamente

Si prefieres usar `cast` directamente:

```bash
# Enviar 100 ETH a una dirección específica
cast send 0xTuDireccion \
  --value 100ether \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

## 📊 Verificar Balances

Para verificar que el ether fue enviado correctamente:

```bash
# Verificar balance de una dirección
cast balance 0xTuDireccion --rpc-url http://localhost:8545

# Convertir a ETH (dividir por 1e18)
cast balance 0xTuDireccion --rpc-url http://localhost:8545 --ether
```

## 🎯 Cuentas Predefinidas de Anvil

Anvil crea 10 cuentas con fondos por defecto. Estas son las primeras 5:

| Índice | Dirección | Private Key |
|--------|-----------|-------------|
| 0 | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| 1 | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` |
| 2 | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a` |
| 3 | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | `0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6` |
| 4 | `0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65` | `0x47e179ec197488593b187F8056C5973A8e3aD187c6d2542Bca0a9D1d5F8778B1` |

**Todas tienen 10000 ETH cada una por defecto.**

## 🐛 Troubleshooting

### Error: "Anvil no está corriendo"
```bash
# Inicia Anvil en una terminal separada
anvil
```

### Error: "insufficient funds"
La cuenta 0 de Anvil tiene 10000 ETH. Si necesitas más, puedes:
1. Reiniciar Anvil (las cuentas se recargan)
2. Usar otra cuenta de Anvil como emisor
3. Modificar el script para usar una cantidad menor

### Error: "nonce too high"
Esto puede pasar si Anvil se reinició. Simplemente reinicia Anvil:
```bash
# Detener Anvil (Ctrl+C) y volver a iniciarlo
anvil
```

## 💡 Tips

- **Usa direcciones de Anvil para desarrollo**: Las cuentas 1-9 de Anvil tienen fondos y son útiles para pruebas
- **Importa wallets de Anvil a tu extensión**: Puedes importar wallets usando los mnemonics correspondientes (si los conoces) o las private keys
- **Balance constante**: Los balances persisten mientras Anvil esté corriendo. Si reinicias Anvil, las cuentas se recargan a 10000 ETH

## 📝 Ejemplo Completo

```bash
# 1. Iniciar Anvil
anvil

# 2. En otra terminal, cargar ether a tus wallets
./scripts/fund-wallets.sh 0xTuDireccionWallet1 0xTuDireccionWallet2

# 3. Verificar balances
cast balance 0xTuDireccionWallet1 --rpc-url http://localhost:8545 --ether
```


