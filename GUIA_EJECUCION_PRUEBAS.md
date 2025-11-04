# 🧪 Guía de Ejecución de Pruebas Automatizadas

Esta guía te muestra cómo ejecutar el plan completo de pruebas automatizadas.

## 📋 Paso 1: Instalar Dependencias

Primero, instala todas las dependencias necesarias para testing:

```bash
npm install
```

Esto instalará:
- `vitest` - Framework de pruebas unitarias e integración
- `@playwright/test` - Framework de pruebas E2E
- `@testing-library/react` - Utilidades para pruebas de componentes React
- Y todas las demás dependencias listadas en `package.json`

## 🔨 Paso 2: Compilar el Proyecto

Antes de ejecutar las pruebas, compila el proyecto:

```bash
npm run build
```

Esto genera la extensión en la carpeta `dist/` que es necesaria para las pruebas E2E.

## ✅ Paso 3: Ejecutar Pruebas

### Opción A: Ejecutar TODAS las pruebas (Recomendado)

```bash
npm run test:all
```

Esto ejecuta:
1. Pruebas unitarias e integración (Vitest)
2. Pruebas E2E (Playwright)

### Opción B: Ejecutar por separado

#### 3.1. Pruebas Unitarias e Integración (Vitest)

```bash
# Ejecutar todas las pruebas unitarias e integración
npm run test

# Con interfaz visual interactiva (recomendado para desarrollo)
npm run test:ui

# Con reporte de cobertura
npm run test:coverage
```

#### 3.2. Pruebas E2E (Playwright)

**Importante**: Para pruebas E2E necesitas tener:
1. **Anvil corriendo** en `localhost:8545` (el nodo RPC)
2. **Servidor HTTP** en `localhost:3000` para servir `test.html`

```bash
# Iniciar Anvil (en una terminal separada)
anvil

# Iniciar servidor HTTP (en otra terminal separada)
python3 -m http.server 3000

# Luego ejecutar pruebas E2E
npm run test:e2e

# Con interfaz visual interactiva
npm run test:e2e:ui
```

## 📊 Paso 4: Ver Resultados

### Reporte de Vitest

Después de ejecutar `npm run test:coverage`, abre:
```
coverage/index.html
```
en tu navegador para ver el reporte de cobertura de código.

### Reporte de Playwright

Después de ejecutar `npm run test:e2e`, los resultados están en:
```
test-results/
```

Para ver el reporte HTML interactivo:
```bash
npx playwright show-report
```

## 🎯 Comandos Rápidos de Referencia

| Comando | Descripción |
|---------|-------------|
| `npm run test` | Pruebas unitarias e integración |
| `npm run test:ui` | Pruebas con UI interactiva |
| `npm run test:coverage` | Pruebas con reporte de cobertura |
| `npm run test:e2e` | Pruebas end-to-end |
| `npm run test:e2e:ui` | Pruebas E2E con UI interactiva |
| `npm run test:all` | **Todas las pruebas** |

## 🔍 Ejecutar Pruebas Específicas

### Ejecutar un archivo de prueba específico

```bash
# Prueba unitaria específica
npm run test tests/unit/wallet.test.ts

# Prueba E2E específica
npm run test:e2e tests/e2e/01-core-wallet.spec.ts
```

### Ejecutar pruebas que coincidan con un patrón

```bash
# Todas las pruebas relacionadas con "wallet"
npm run test wallet

# Todas las pruebas relacionadas con "balance"
npm run test balance
```

## 🐛 Modo Debug

### Debug de Vitest

```bash
# Ejecutar en modo watch (se re-ejecutan al cambiar archivos)
npm run test -- --watch

# Ejecutar con más información
npm run test -- --reporter=verbose
```

### Debug de Playwright

```bash
# Modo debug (abre Chrome DevTools)
npm run test:e2e -- --debug

# Ejecutar en modo headed (ver el navegador)
npm run test:e2e -- --headed

# Ejecutar en modo headed y lento (para observar mejor)
npm run test:e2e -- --headed --slow-mo=1000
```

## 📝 Checklist de Preparación

Antes de ejecutar las pruebas, verifica:

- [ ] ✅ Dependencias instaladas (`npm install`)
- [ ] ✅ Proyecto compilado (`npm run build`)
- [ ] ✅ Anvil corriendo (para pruebas E2E) - `anvil`
- [ ] ✅ Servidor HTTP en puerto 3000 (para pruebas E2E) - `python3 -m http.server 3000`

## 🚨 Solución de Problemas

### Error: "Cannot find module 'vitest'"

```bash
npm install
```

### Error: "Anvil not found"

Asegúrate de tener Foundry instalado:
```bash
# Instalar Foundry (si no lo tienes)
curl -L https://foundry.paradigm.xyz | bash
foundryup

# Verificar instalación
anvil --version
```

### Error: "Port 3000 already in use"

```bash
# Encontrar y matar proceso en puerto 3000
lsof -ti:3000 | xargs kill -9

# O usar otro puerto
python3 -m http.server 3001
# Luego actualiza playwright.config.ts con el nuevo puerto
```

### Error: "Extension not loaded in Playwright"

Asegúrate de:
1. Haber compilado el proyecto: `npm run build`
2. Que exista la carpeta `dist/` con `manifest.json`

## 📈 Monitoreo Continuo

Para desarrollo activo, usa modo watch:

```bash
# Terminal 1: Watch de pruebas unitarias
npm run test -- --watch

# Terminal 2: Servidor de desarrollo (opcional)
npm run dev
```

## 🎓 Próximos Pasos

1. **Ejecuta la prueba de ejemplo**:
   ```bash
   npm run test tests/unit/wallet.test.ts
   ```

2. **Revisa el plan completo**:
   - Abre `PLAN_PRUEBAS_AUTOMATIZADAS.md`
   - Implementa las pruebas faltantes según el plan

3. **Verifica cobertura**:
   ```bash
   npm run test:coverage
   ```
   Objetivo: >85% de cobertura

¡Listo! Ya puedes ejecutar las pruebas automatizadas 🚀


