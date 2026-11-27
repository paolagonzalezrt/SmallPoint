# 🗄️ Migración a SQLite - Sistema de Punto de Venta

## ✅ Lo que se ha implementado

### 1. Base de datos SQLite
- **Archivo**: `electron/database.js`
- **Ubicación**: La base de datos se guarda automáticamente en:
  - Windows: `C:\Users\[usuario]\AppData\Roaming\pos-punto-de-venta\pos-database.db`
  - macOS: `~/Library/Application Support/pos-punto-de-venta/pos-database.db`
  - Linux: `~/.config/pos-punto-de-venta/pos-database.db`

### 2. Esquema de base de datos completo
Se crearon 12 tablas:
- `business_config` - Configuración del negocio
- `users` - Usuarios del sistema
- `categories` - Categorías de productos
- `products` - Inventario de productos
- `kardex_movements` - Movimientos de inventario
- `customers` - Clientes
- `coupons` - Cupones de descuento
- `shifts` - Turnos de caja
- `sales` - Ventas realizadas
- `sale_items` - Ítems de cada venta
- `cash_transactions` - Entradas/salidas de efectivo
- `paused_sales` - Ventas pausadas

### 3. Handlers IPC (Comunicación Electron ↔ React)
- **Archivo**: `electron/ipc-handlers.js`
- Más de 30 funciones para CRUD completo de todas las entidades
- Transacciones atómicas para operaciones complejas

### 4. Migración automática
- **Función**: `migrateFromLocalStorage()`
- Migra automáticamente todos los datos existentes de localStorage a SQLite
- Se ejecuta solo una vez, la primera vez que abres la app en Electron
- Los datos originales en localStorage se mantienen como respaldo

### 5. APIs expuestas al frontend
- **Archivo**: `electron/preload.js`
- Todas las operaciones de base de datos disponibles en `window.electron.db`
- Seguras con `contextIsolation` habilitado

## 🔄 Estado actual

### ✅ Completado:
- [x] Instalación de `better-sqlite3`
- [x] Esquema completo de base de datos
- [x] Handlers IPC para todas las operaciones
- [x] Migración automática desde localStorage
- [x] APIs expuestas al frontend
- [x] Tipos TypeScript actualizados

### 🚧 Pendiente:
- [ ] Adaptar `PosContext.tsx` para usar SQLite en lugar de localStorage
- [ ] Probar todas las operaciones CRUD
- [ ] Implementar respaldos automáticos
- [ ] Agregar exportación de datos

## 🎯 Próximos pasos

### Opción 1: Migración completa del contexto (Recomendado)
Adaptar `src/context/PosContext.tsx` para usar las APIs de SQLite cuando esté en Electron:

```typescript
// En lugar de:
localStorage.setItem(KEY, JSON.stringify(data));

// Usar:
if (window.electron?.db) {
  await window.electron.db.saveProducts(products);
} else {
  localStorage.setItem(KEY, JSON.stringify(data));
}
```

### Opción 2: Wrapper transparente (Más fácil)
Crear un wrapper que automáticamente use SQLite o localStorage según el entorno:

```typescript
// Ejemplo de uso
const storage = useStorage();
await storage.save('products', productsArray);
const products = await storage.load('products', []);
```

## 📊 Comparación

| Característica | localStorage | SQLite |
|---------------|--------------|---------|
| Tamaño máximo | ~5-10 MB | Ilimitado |
| Velocidad consultas | Lenta con muchos datos | Muy rápida |
| Transacciones | No | Sí |
| Integridad | Básica | Completa |
| Respaldos | Manual | Fácil (copiar .db) |
| Relaciones | No | Sí |
| Índices | No | Sí |

## 🔧 Funcionalidades disponibles

### En el frontend (React):
```javascript
// Obtener todos los productos
const products = await window.electron.db.getProducts();

// Agregar un producto
await window.electron.db.addProduct({
  id: 'prod_123',
  name: 'Coca Cola',
  salePrice: 2.50,
  // ... más campos
});

// Actualizar producto
await window.electron.db.updateProduct(product);

// Eliminar producto
await window.electron.db.deleteProduct('prod_123');

// Lo mismo para: users, customers, coupons, shifts, sales, etc.
```

### Migración manual (si es necesario):
```javascript
// Obtener datos de localStorage
const localData = JSON.parse(localStorage.getItem('punto_de_venta_pos_state_v7'));

// Migrar a SQLite
await window.electron.db.migrateFromLocalStorage(localData);
```

## 🐛 Solución de problemas

### La base de datos no se crea
1. Verificar que Electron esté ejecutándose correctamente
2. Revisar la consola de DevTools para errores
3. Verificar permisos de escritura en la carpeta de datos

### Los datos no se migran
1. Verificar que existan datos en localStorage
2. Abrir DevTools y ejecutar: `localStorage.getItem('punto_de_venta_pos_state_v7')`
3. Llamar manualmente a la migración si es necesario

### Errores de SQLite
1. Reinstalar dependencias: `npm install`
2. Si es Windows, puede requerir herramientas de compilación de C++

## 💡 Ventajas de SQLite

1. **Rendimiento**: Consultas 10-100x más rápidas con miles de registros
2. **Confiabilidad**: Transacciones ACID, no se pierden datos
3. **Escalabilidad**: Soporta millones de registros sin problema
4. **Respaldos**: Solo copiar el archivo `.db`
5. **Reportes**: Queries SQL complejas para análisis
6. **Integridad**: Relaciones foráneas, constraints, validaciones
7. **Multiplataforma**: Funciona en Windows, macOS, Linux

## 📝 Notas importantes

- La aplicación seguirá funcionando en navegador con localStorage
- En Electron, usará automáticamente SQLite (cuando se complete la adaptación)
- Los datos son completamente locales, nada se envía a internet
- La base de datos se cierra automáticamente al cerrar la app

## 🎬 ¿Quieres completar la migración?

Dime y adaptaré el `PosContext.tsx` para usar SQLite completamente. También puedo:
- Agregar respaldos automáticos diarios
- Implementar exportación a CSV/Excel
- Agregar sincronización con la nube (opcional)
- Crear reportes avanzados con SQL
