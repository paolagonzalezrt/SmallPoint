# Sistema de Punto de Venta - Versión Electron

## 🚀 Comandos disponibles

### Modo desarrollo
```bash
npm run electron:dev
```
Este comando inicia el servidor de desarrollo de Vite y abre la aplicación en Electron automáticamente.

### Solo Electron (si Vite ya está corriendo)
```bash
npm run electron
```

### Construir aplicación de escritorio

#### Para Windows
```bash
npm run electron:build:win
```
Esto creará:
- Un instalador `.exe` en la carpeta `release/`
- Una versión portable también

#### Para macOS
```bash
npm run electron:build:mac
```

#### Para Linux
```bash
npm run electron:build:linux
```

#### Para todas las plataformas
```bash
npm run electron:build
```

## 📁 Estructura de archivos

```
remix-punto-de-venta-v10/
├── electron/
│   ├── main.js          # Proceso principal de Electron
│   └── preload.js       # Script de preload (seguridad)
├── src/                 # Tu aplicación React
├── dist/                # Build de producción (generado)
└── release/             # Aplicaciones empaquetadas (generado)
```

## 🔧 Funcionalidades nativas disponibles

En tu código React puedes acceder a:

```typescript
// Verificar si estamos en Electron
if (window.electron?.isElectron) {
  // Obtener versión de la app
  const version = await window.electron.getAppVersion();
  
  // Imprimir recibo
  const result = await window.electron.printReceipt(data);
  
  // Detectar plataforma
  const platform = window.electron.platform; // 'win32', 'darwin', 'linux'
}
```

## 📦 Distribución

Los archivos generados en `release/` son standalone y pueden ser distribuidos directamente:

- **Windows**: `Punto de Venta Setup X.X.X.exe` (instalador) o versión portable
- **macOS**: `Punto de Venta-X.X.X.dmg`
- **Linux**: `Punto de Venta-X.X.X.AppImage` o `.deb`

## 🔐 Seguridad

- `nodeIntegration` está deshabilitado
- `contextIsolation` está habilitado
- Se usa preload script para exponer APIs de forma segura

## 💡 Próximos pasos

Puedes agregar más funcionalidades nativas en `electron/main.js`:

- Integración con impresoras térmicas
- Lectores de código de barras
- Acceso a puertos seriales (cajones de dinero)
- Persistencia de datos local
- Actualizaciones automáticas
- Y mucho más...

## 🐛 Solución de problemas

### La aplicación no inicia
```bash
# Reinstalar dependencias
npm install
```

### Error en el build
```bash
# Limpiar y reconstruir
npm run clean
npm run build
npm run electron:build:win
```
