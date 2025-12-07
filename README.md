# RecorrHook Frontend

Dashboard frontend para el protocolo RecorrHook - Async Corridor Protocol para Uniswap v4

## 🎨 Stack Tecnológico

- **React 19** + **TypeScript**
- **Vite** - Build tool
- **HeroUI v3** - Componentes UI
- **Tailwind CSS v4** - Estilos
- **React Router** - Navegación
- **Reown (WalletConnect)** - Conexión de wallets
- **Wagmi** - Hooks de Ethereum
- **Viem** - Cliente de Ethereum

## 🚀 Características

### 3 Páginas Principales

1. **`/` - Corridor Swap**
   - Modo Instant vs Async
   - Input de amount con balance real
   - Estimación de rate y fees
   - Selector de deadline
   - Sidebar con métricas del corredor

2. **`/intents` - My Intents & History**
   - Historial de intents del usuario
   - Filtros: All, Pending, Settled, Expired
   - Información de batch y CoW savings
   - Time remaining dinámico

3. **`/operator` - Batch Settlement**
   - Vista de todos los pending intents (global)
   - Selección múltiple para batch
   - Simulación de CoW matching
   - Ejecución de batch settlement
   - Métricas del corredor (net flow, dynamic fee, LP APY)

### Funcionalidades Web3

- ✅ **Conexión real de wallets** via Reown AppKit
- ✅ **Lectura de balance USDC** del usuario
- ✅ **Aprobación de tokens** (approve flow)
- ✅ **Creación de intents onchain** (si contrato deployado)
- ✅ **Fallback a modo mock** si contrato no está deployado
- ✅ **Multi-chain support**: Mainnet, Arbitrum, Polygon, Base, Sepolia

## 📦 Instalación

\`\`\`bash
npm install
\`\`\`

## ⚙️ Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto:

\`\`\`bash
cp .env.example .env
\`\`\`

El archivo `.env` ya contiene tu Project ID de Reown:

\`\`\`env
VITE_REOWN_PROJECT_ID=d5eedc7048c5cf81e76dc446bfbb0928
\`\`\`

## 🏃‍♂️ Desarrollo

\`\`\`bash
npm run dev
\`\`\`

Abre [http://localhost:5173](http://localhost:5173)

## 🔧 Configuración

### Reown AppKit

El Project ID se carga desde las variables de entorno en `src/config/reown.ts`:

\`\`\`typescript
export const projectId = import.meta.env.VITE_REOWN_PROJECT_ID
\`\`\`

### Contratos

Actualiza las direcciones de los contratos en `src/config/contracts.ts`:

\`\`\`typescript
export const RECORR_HOOK_ADDRESS = '0x...' // Tu contrato RecorrHook
export const USDC_ADDRESS = '0x...' // USDC en tu red
\`\`\`

Actualmente usa:
- `RECORR_HOOK_ADDRESS`: `0x0000...` (placeholder - modo mock)
- `USDC_ADDRESS`: Sepolia testnet USDC

## 🎨 Tema

Dark mode DeFi con colores personalizados:

- **Background**: `#020617` (slate-950)
- **Accent**: `#ec4899` (pink-500) - Magenta Uniswap
- **Cyan**: `#22d3ee` (cyan-400)
- **Success**: `#22c55e` (green-500)

Configurado en `src/index.css` con CSS variables para HeroUI v3.

## 📁 Estructura

\`\`\`
src/
├── components/
│   ├── Navbar.tsx           # Nav con wallet connection
│   ├── CorridorStatus.tsx   # Sidebar de métricas
│   └── WalletSync.tsx       # Sincroniza Reown con context
├── pages/
│   ├── SwapPage.tsx         # Página de swap principal
│   ├── IntentsPage.tsx      # Historial de intents
│   └── OperatorPage.tsx     # Batch settlement
├── context/
│   └── RecorrContext.tsx    # Estado global
├── config/
│   ├── reown.ts            # Configuración Reown AppKit
│   └── contracts.ts        # ABIs y direcciones
├── types/
│   └── index.ts            # TypeScript types
└── App.tsx                 # Router principal
\`\`\`

## 🔗 Flujo de Usuario

### Usuario (Swap)

1. Conecta wallet con Reown
2. Ingresa amount de USDC
3. Selecciona modo (Async/Instant)
4. Aprueba USDC (si es necesario)
5. Crea intent
6. Ve su intent en `/intents`

### Operador (Batch Settlement)

1. Va a `/operator`
2. Ve todos los pending intents
3. Selecciona intents para batch
4. Simula CoW matching
5. Ejecuta settlement
6. Ve savings y resultados

## 🧪 Testing

### Mock Mode

Si `RECORR_HOOK_ADDRESS` es `0x0000...`, la app usa modo mock:
- Conexión de wallet real
- UI totalmente funcional
- Datos simulados (no escribe onchain)

### Testnet Mode

1. Deploya RecorrHook en Sepolia
2. Actualiza `RECORR_HOOK_ADDRESS` en `contracts.ts`
3. Conecta con wallet de Sepolia
4. Usa USDC de Sepolia testnet
5. Crea intents reales onchain

## 🌐 Redes Soportadas

- Ethereum Mainnet
- Arbitrum
- Polygon
- Base
- Sepolia (testnet)

Configurado en `src/config/reown.ts`

## 📝 Próximos Pasos

- [ ] Desplegar contrato RecorrHook
- [ ] Actualizar direcciones de contratos
- [ ] Agregar más redes
- [ ] Implementar swap+bridge feature
- [ ] Agregar analytics dashboard
- [ ] Integrar con The Graph para historial

## 📄 Licencia

MIT

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is currently not compatible with SWC. See [this issue](https://github.com/vitejs/vite-plugin-react/issues/428) for tracking the progress.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
