#!/bin/bash

# Script para enviar ether a wallets locales usando Foundry
# Requiere que Anvil esté corriendo en localhost:8545

set -e

# Colores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}💰 Script para cargar ether a wallets locales${NC}"
echo ""

# Verificar que Anvil esté corriendo
if ! curl -s http://localhost:8545 > /dev/null 2>&1; then
    echo "❌ Error: Anvil no está corriendo en localhost:8545"
    echo "   Ejecuta: anvil"
    exit 1
fi

echo -e "${GREEN}✅ Anvil está corriendo${NC}"
echo ""

# Verificar si se pasaron direcciones como argumentos
if [ $# -eq 0 ]; then
    echo "📋 Uso:"
    echo "   ./scripts/fund-wallets.sh 0xAddress1 0xAddress2 ..."
    echo ""
    echo "   O para usar direcciones predefinidas de Anvil:"
    echo "   ./scripts/fund-wallets.sh default"
    echo ""
    echo "📝 Ejemplo:"
    echo "   ./scripts/fund-wallets.sh 0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
    echo ""
    
    # Usar direcciones predefinidas de Anvil
    ADDRESSES=(
        "0x70997970C51812dc3A010C7d01b50e0d17dc79C8" # Account 1
        "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC" # Account 2
        "0x90F79bf6EB2c4f870365E785982E1f101E93b906" # Account 3
    )
    
    echo "🔧 Usando direcciones predefinidas de Anvil..."
else
    if [ "$1" == "default" ]; then
        ADDRESSES=(
            "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
            "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"
            "0x90F79bf6EB2c4f870365E785982E1f101E93b906"
        )
    else
        ADDRESSES=("$@")
    fi
fi

# Crear string de direcciones para el script de Foundry
ADDRESSES_STR="["
for i in "${!ADDRESSES[@]}"; do
    if [ $i -gt 0 ]; then
        ADDRESSES_STR+=","
    fi
    ADDRESSES_STR+="${ADDRESSES[$i]}"
done
ADDRESSES_STR+="]"

echo "📤 Enviando 100 ETH a cada dirección..."
echo ""

# Ejecutar script de Foundry
forge script script/FundWallets.s.sol:FundWallets \
    --sig "fundAddresses(address[])" "$ADDRESSES_STR" \
    --rpc-url http://localhost:8545 \
    --broadcast \
    --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

echo ""
echo -e "${GREEN}✅ Ether enviado exitosamente!${NC}"
echo ""
echo "💡 Para verificar balances:"
echo "   cast balance <address> --rpc-url http://localhost:8545"


