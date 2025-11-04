// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import {Script, console} from "forge-std/Script.sol";

/**
 * @title FundWallets
 * @notice Script para enviar ether a direcciones de wallets locales
 * @dev Usa una cuenta de Anvil (cuenta 0) para enviar ether a otras direcciones
 */
contract FundWallets is Script {
    // Cuenta 0 de Anvil (tiene 10000 ETH por defecto)
    // Private key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
    address constant ANVIL_ACCOUNT_0 = 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266;
    
    function run() external {
        // Cambiar esta dirección por la dirección de tu wallet
        address[] memory recipients = new address[](3);
        
        // Wallets de prueba comunes (puedes cambiarlas)
        recipients[0] = 0x70997970C51812dc3A010C7d01b50e0d17dc79C8; // Anvil account 1
        recipients[1] = 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC; // Anvil account 2
        recipients[2] = 0x90F79bf6EB2c4f870365E785982E1f101E93b906; // Anvil account 3
        
        // O usa direcciones personalizadas pasadas como parámetro
        // Para usar direcciones personalizadas, usa: forge script script/FundWallets.s.sol --sig "run(address[])" [direcciones]
        
        uint256 amountPerWallet = 100 ether; // Cantidad de ether a enviar a cada wallet
        
        // Usar cuenta 0 de Anvil como emisor
        vm.startBroadcast(ANVIL_ACCOUNT_0);
        
        for (uint256 i = 0; i < recipients.length; i++) {
            if (recipients[i] != address(0)) {
                console.log("Sending", amountPerWallet / 1e18, "ETH");
                console.log("Recipient:", uint160(recipients[i]));
                payable(recipients[i]).transfer(amountPerWallet);
                console.log("New balance:", recipients[i].balance / 1e18, "ETH");
            }
        }
        
        vm.stopBroadcast();
        console.log("Funding completed!");
    }
    
    /**
     * @notice Función alternativa que acepta direcciones como parámetro
     * @param recipients Array de direcciones a las que enviar ether
     */
    function fundAddresses(address[] memory recipients) external {
        uint256 amountPerWallet = 100 ether;
        
        vm.startBroadcast(ANVIL_ACCOUNT_0);
        
        for (uint256 i = 0; i < recipients.length; i++) {
            if (recipients[i] != address(0)) {
                console.log("Sending", amountPerWallet / 1e18, "ETH");
                console.log("Recipient:", uint160(recipients[i]));
                payable(recipients[i]).transfer(amountPerWallet);
            }
        }
        
        vm.stopBroadcast();
    }
}

