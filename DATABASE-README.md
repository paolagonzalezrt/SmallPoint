# 🗄️ Sistema de Base de Datos - Punto de Venta

## 📌 Resumen de lo implementado

Tu aplicación ahora tiene **dos modos de funcionamiento**:

### 🌐 Modo Web (Navegador)
- **Base de datos**: localStorage
- **Límite**: ~5-10 MB
- **Persistencia**: Solo en ese navegador
- **Ideal para**: Demos, pruebas rápidas

### 💻 Modo Electron (Aplicación de escritorio)
- **Base de datos**: SQLite
- **Límite**: Prácticamente ilimitado
- **Persistencia**: Archivo en disco
- **Ideal para**: Producción, uso real

---

## 🎯 Estado actual de la migración

### ✅ COMPLETADO (Infraestructura SQLite)

#### 1. Base de datos SQLite configurada
```
📁 electron/
  ├── database.js       ✅ Sistema completo de SQLite
  ├── ipc-handlers.js   ✅ 30+ operaciones CRUD
  ├── main.js           ✅ Integración con Electron
  └── preload.js        ✅ APIs expuestas al frontend
```

#### 2. Esquema de base de datos
- ✅ 12 tablas creadas
- ✅ Índices para rendimiento
- ✅ Relaciones foráneas
- ✅ Constraints de integridad
- ✅ Transacciones ACID

#### 3. APIs disponibles en el frontend
```typescript
window.electron.db.getProducts()      // Obtener productos
window.electron.db.addProduct()       // Agregar producto
window.electron.db.updateProduct()    // Actualizar producto
window.electron.db.deleteProduct()    // Eliminar producto
// ... y 25+ operaciones más
```

#### 4. Migración automática
- ✅ Detecta datos en localStorage
- ✅ Migra automáticamente a SQLite
- ✅ Solo se ejecuta una vez
- ✅ Mantiene localStorage como respaldo

### 🔄 PENDIENTE (Integración con React)

El contexto de React (`src/context/PosContext.tsx`) todavía usa localStorage. 

**Necesita adaptarse para:**
- Usar SQLite cuando esté en Electron
- Usar localStorage cuando esté en navegador
- Mantener la misma API para los componentes

---

## 📊 Estructura de la base de datos

### Tablas principales:

```sql
business_config          → Configuración del negocio
├── users                → Usuarios (admin, cajeros)
├── categories           → Categorías de productos
├── products             → Inventario
│   └── kardex_movements → Historial de movimientos
├── customers            → Clientes
├── coupons              → Cupones de descuento
└── shifts               → Turnos de caja
    ├── sales            → Ventas
    │   └── sale_items   → Items de cada venta
    ├── cash_transactions → Entradas/salidas de efectivo
    └── paused_sales     → Ventas pausadas
```

---

## 🔧 Ubicación del archivo de base de datos

Cuando ejecutas la app en Electron, la base de datos se guarda en:

### Windows
```
C:\Users\[tu-usuario]\AppData\Roaming\pos-punto-de-venta\pos-database.db
```

### macOS
```
/Users/[tu-usuario]/Library/Application Support/pos-punto-de-venta/pos-database.db
```

### Linux
```
/home/[tu-usuario]/.config/pos-punto-de-venta/pos-database.db
```

---

## 🚀 Cómo probarlo ahora

### 1. Ejecutar la aplicación Electron:
```bash
npm run electron:dev
```

### 2. Verificar en DevTools (F12):
```javascript
// Verificar que SQLite está disponible
console.log(window.electron?.isElectron); // true

// Ver la ruta de la base de datos
window.electron.db.getPath().then(console.log);

// Probar una operación
window.electron.db.getProducts().then(console.log);
```

### 3. La migración automática:
- Si tienes datos en localStorage, se migrarán automáticamente
- Aparecerá un mensaje en la consola confirmando la migración
- Los datos originales se mantienen en localStorage

---

## 📈 Ventajas de SQLite vs localStorage

| Característica | localStorage | SQLite |
|---------------|--------------|---------|
| **Capacidad** | 5-10 MB | Ilimitado |
| **Velocidad (100 productos)** | Rápido | Rápido |
| **Velocidad (10,000 productos)** | Muy lento | Muy rápido |
| **Búsquedas complejas** | ❌ Manual | ✅ SQL nativo |
| **Transacciones** | ❌ No | ✅ ACID |
| **Respaldos** | ❌ Difícil | ✅ Copiar archivo |
| **Integridad de datos** | ⚠️ Básica | ✅ Completa |
| **Reportes avanzados** | ❌ No | ✅ Queries SQL |

---

## 🎯 Próximos pasos recomendados

### Prioridad ALTA (Para que funcione completamente):
1. ⏳ **Adaptar PosContext para usar SQLite**
   - Modificar `src/context/PosContext.tsx`
   - Usar `window.electron.db` cuando esté disponible
   - Mantener localStorage como fallback

### Prioridad MEDIA (Mejoras):
2. 📋 **Respaldos automáticos**
   - Copiar `.db` a una carpeta de respaldos
   - Respaldos diarios/semanales
   - Restauración con un clic

3. 📊 **Reportes avanzados**
   - Ventas por período
   - Productos más vendidos
   - Análisis de rentabilidad
   - Exportar a Excel/PDF

### Prioridad BAJA (Opcional):
4. ☁️ **Sincronización en la nube** (opcional)
   - Subir respaldos a Google Drive/Dropbox
   - Sincronizar entre múltiples sucursales

---

## ⚡ Ejemplo de uso (cuando esté integrado)

```typescript
// El código de React seguirá igual:
const { products, addProduct } = usePos();

// Pero internamente:
// - En navegador → localStorage
// - En Electron → SQLite
// 
// Todo transparente para el desarrollador! 🎉
```

---

## 📝 Comandos útiles

```bash
# Ejecutar en modo desarrollo
npm run electron:dev

# Compilar TypeScript
npm run lint

# Construir ejecutable de Windows
npm run electron:build:win

# Ver logs de Electron
# (Los mensajes de la base de datos aparecen en la consola)
```

---

## 🐛 Solución de problemas comunes

### "No se pueden guardar los datos"
- Verificar que `window.electron.db` esté disponible
- Revisar la consola de DevTools para errores
- Verificar permisos de escritura

### "La base de datos está bloqueada"
- No abrir el archivo `.db` mientras la app está corriendo
- Cerrar la aplicación correctamente (no matar el proceso)

### "Datos no migran automáticamente"
```javascript
// Migración manual desde DevTools:
const data = JSON.parse(localStorage.getItem('punto_de_venta_pos_state_v7'));
window.electron.db.migrateFromLocalStorage(data);
```

---

## 🎉 Resultado final

Cuando termines la integración con React, tendrás:

✅ Base de datos profesional SQLite
✅ Migración automática desde localStorage
✅ Respaldos fáciles (copiar archivo .db)
✅ Rendimiento excelente con miles de ventas
✅ Integridad de datos garantizada
✅ Mismo código funciona en web y escritorio
✅ Preparado para crecer sin límites

---

¿Quieres que complete la integración con React ahora? Puedo adaptar el `PosContext.tsx` para que use SQLite automáticamente cuando esté en Electron. 🚀
