# Guía de Pruebas Automatizadas

Este directorio contiene todas las pruebas automatizadas para validar los 36 requisitos funcionales.

## 📁 Estructura

```
tests/
├── unit/              # Pruebas unitarias (funciones puras)
├── integration/       # Pruebas de integración (hooks, componentes, Chrome APIs)
├── e2e/              # Pruebas end-to-end (flujos completos)
├── fixtures/         # Datos de prueba (wallets, redes, etc.)
├── helpers/          # Utilidades y helpers de prueba
└── setup/           # Configuración inicial de pruebas
```

## 🚀 Inicio Rápido

### 1. Instalar dependencias

```bash
npm install
```

### 2. Compilar el proyecto

```bash
npm run build
```

### 3. Ejecutar pruebas

```bash
# Todas las pruebas (unit + integration)
npm run test

# Con UI interactiva
npm run test:ui

# Con cobertura
npm run test:coverage

# Solo E2E
npm run test:e2e

# E2E con UI
npm run test:e2e:ui

# Todas (unit + integration + E2E)
npm run test:all
```

## 📝 Escribir Nuevas Pruebas

### Prueba Unitaria (Ejemplo)

```typescript
// tests/unit/mi-funcion.test.ts
import { describe, test, expect } from 'vitest';
import { miFuncion } from '../../src/mi-funcion';

describe('miFuncion', () => {
  test('debe retornar resultado esperado', () => {
    const resultado = miFuncion('input');
    expect(resultado).toBe('output esperado');
  });
});
```

### Prueba de Integración (Ejemplo)

```typescript
// tests/integration/components/MiComponente.test.tsx
import { render, screen } from '@testing-library/react';
import { describe, test, expect } from 'vitest';
import MiComponente from '../../src/MiComponente';

describe('MiComponente', () => {
  test('se renderiza correctamente', () => {
    render(<MiComponente />);
    expect(screen.getByText('Texto esperado')).toBeInTheDocument();
  });
});
```

### Prueba E2E (Ejemplo)

```typescript
// tests/e2e/mi-flujo.spec.ts
import { test, expect } from '@playwright/test';

test('flujo completo de funcionalidad', async ({ page }) => {
  await page.goto('http://localhost:3000/test.html');
  
  // Interactuar con la página
  await page.click('#boton');
  
  // Verificar resultado
  await expect(page.locator('.resultado')).toBeVisible();
});
```

## 🎯 Cobertura de Requisitos

Ver `PLAN_PRUEBAS_AUTOMATIZADAS.md` para la matriz completa de cobertura de los 36 requisitos.

## 📊 Ver Reportes

### Cobertura de Código

```bash
npm run test:coverage
# Abrir coverage/index.html en el navegador
```

### Reportes de Playwright

```bash
npm run test:e2e
# Ver reporte en test-results/
```

## 🔧 Configuración

- `vitest.config.ts` - Configuración de Vitest
- `playwright.config.ts` - Configuración de Playwright
- `tests/setup/vitest.setup.ts` - Setup inicial para Vitest

## 💡 Tips

1. **Usa fixtures** para datos de prueba reutilizables
2. **Mockea Chrome APIs** usando los helpers en `tests/helpers/chrome-api-mock.ts`
3. **Para E2E**, asegúrate de tener Anvil corriendo en localhost:8545
4. **Usa describe/test** para organizar pruebas lógicamente
5. **Sigue el naming**: `descripcion.test.ts` o `descripcion.spec.ts`

## 🐛 Debugging

### Vitest

```bash
# Modo watch con UI
npm run test:ui

# Ejecutar prueba específica
npm run test tests/unit/mi-test.test.ts
```

### Playwright

```bash
# Modo debug
npm run test:e2e -- --debug

# Modo headed (ver navegador)
npm run test:e2e -- --headed
```

## ✅ Checklist antes de hacer commit

- [ ] Todas las pruebas pasan: `npm run test:all`
- [ ] Cobertura > 85%: `npm run test:coverage`
- [ ] No hay warnings de linting: `npm run lint`
- [ ] Las pruebas nuevas validan requisitos específicos
- [ ] Documentación actualizada si es necesario


