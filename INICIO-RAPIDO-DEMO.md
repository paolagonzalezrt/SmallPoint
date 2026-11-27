# 🚀 Inicio Rápido - Demostración

## ✅ Estado Actual

- ✅ Base de datos SQLite limpia y creada
- ✅ LocalStorage pendiente de limpiar (solo en navegador)
- ✅ Aplicación Electron corriendo en `http://localhost:3000`
- ✅ Ventana de Electron abierta

---

## 🎬 PASO 1: Limpiar LocalStorage (SOLO UNA VEZ)

### Opción A: Usar el archivo HTML
1. Abre en tu navegador: `reset-demo.html`
2. Haz clic en el botón "Limpiar LocalStorage"
3. Cierra esa ventana

### Opción B: Desde DevTools de Electron
1. En la ventana de Electron presiona `F12`
2. Ve a la pestaña "Application"
3. Click en "Local Storage" → `http://localhost:3000`
4. Click derecho → "Clear"
5. Cierra DevTools (`F12` de nuevo)

---

## 🎯 PASO 2: Recargar la aplicación

1. En la ventana de Electron presiona `Ctrl+R` o `F5`
2. Verás el asistente de configuración inicial

---

## 📋 PASO 3: Completar la configuración inicial

### Pantalla 1: Idioma
- Selecciona **Español** o **English**

### Pantalla 2: Tipo de Negocio

Elige según lo que quieras demostrar:

| Tipo | Descripción | Productos | IVA |
|------|-------------|-----------|-----|
| 🏪 **Minimarket** | Abarrotes, Bebidas, Snacks, Lácteos, Limpieza | ~30 productos | 16% |
| 🍽️ **Café/Restaurante** | Cafetería, Bebidas, Platos, Postres, Panadería | ~25 productos | 16% |
| 💊 **Farmacia** | Medicamentos, Cuidado Personal, Higiene, Vitaminas | ~30 productos | 0% |
| 👗 **Boutique** | Ropa Dama/Caballero, Calzado, Accesorios | ~30 productos | 16% |

### Pantalla 3: Datos del Negocio
```
Nombre: [Se autocomple según el tipo]
Dirección: Av. Reforma 123, Ciudad de México
Teléfono: (55) 1234-5678
RFC: ABC123456XYZ
IVA: 16% (o 0% para farmacia)
Mensaje Ticket: ¡Gracias por su compra!
```

### Pantalla 4: Categorías
- Ya vienen precargadas según el tipo de negocio
- Puedes dejarlas así o agregar más

### Pantalla 5: Crear Administrador
```
Nombre: Tu Nombre
Email: admin@negocio.com
Contraseña: admin123
```

---

## 🎉 PASO 4: ¡Explorar la demo!

Después de completar la configuración, tendrás:

### Usuarios disponibles
1. **Tu cuenta de administrador** (la que acabas de crear)
2. **Sofía Cajera**
   - Email: `cajera@comercio.com`
   - Password: `password`

### Datos incluidos automáticamente
- ✅ **Productos**: 25-30 según el tipo de negocio
- ✅ **Clientes**: 10 clientes con datos realistas
- ✅ **Cupones**: 4 cupones de descuento
- ✅ **Categorías**: 5 categorías específicas del negocio

### Datos que se generarán (próxima actualización)
- 🔄 **Ventas históricas**: 150-200 ventas en 3 meses
- 🔄 **Turnos cerrados**: ~45 turnos
- 🔄 **Movimientos de inventario**: Entradas y salidas
- 🔄 **Reportes**: Gráficas con datos reales

---

## 🎬 Funcionalidades para demostrar

### 1. Punto de Venta
- Buscar productos por nombre o código de barras
- Agregar al carrito
- Aplicar cupones de descuento
- Cobrar con efectivo, tarjeta o transferencia
- Ver el cambio automáticamente

### 2. Gestión de Turnos
- Abrir turno con efectivo inicial
- Entrada/salida de efectivo
- Ventas pausadas
- Cerrar turno con cuadre de caja

### 3. Productos e Inventario
- Ver catálogo completo
- Editar productos
- Ajustes de stock (Kardex)
- Productos con stock bajo
- Importar desde CSV

### 4. Clientes
- Ver lista de clientes
- Agregar nuevo cliente
- Asociar cliente a venta
- Historial de compras

### 5. Cupones
- Crear cupones
- Descuentos porcentuales o fijos
- Compra mínima requerida
- Activar/desactivar

### 6. Reportes
- Ventas por período
- Productos más vendidos
- Gráficas de ingresos
- Historial de turnos

### 7. Configuración
- **Datos del Negocio**: Nombre, dirección, teléfono, RFC
- **Configuración del Sistema**: IVA, idioma, mensaje de ticket
- Gestión de usuarios
- Gestión de categorías

---

## 🔑 Atajos de teclado

- `Ctrl+R` o `F5`: Recargar
- `F12`: Abrir DevTools
- `ESC`: Cerrar modales
- En búsqueda de productos: Escribe y presiona `Enter`

---

## 💡 Tips para la demostración

1. **Muestra la configuración inicial primero** - Es rápida y profesional
2. **Elige el tipo de negocio según tu audiencia**
3. **Demuestra una venta completa** - Desde buscar producto hasta cobrar
4. **Muestra los reportes** - Aunque no haya muchos datos aún
5. **Destaca SQLite** - Los datos persisten, no se pierden
6. **Muestra las dos tarjetas de configuración** - Datos del Negocio y Config del Sistema

---

## 🔄 Para resetear y volver a empezar

### Método rápido:
1. Cierra Electron (Alt+F4)
2. Ejecuta:
```bash
# Cerrar procesos de Electron
Get-Process | Where-Object { $_.ProcessName -like "*electron*" } | Stop-Process -Force

# Eliminar base de datos
Remove-Item "$env:APPDATA\pos-punto-de-venta\pos-database.db" -Force

# Limpiar localStorage con reset-demo.html

# Reiniciar app
npm run electron:dev
```

---

## 📞 Soporte

Si algo no funciona:
1. Verifica que Electron esté corriendo
2. Revisa la consola de DevTools (F12)
3. Asegúrate de haber limpiado localStorage
4. Intenta recargar con `Ctrl+R`

---

## 🎉 ¡Tu demo está lista!

La aplicación ahora muestra:
- ✅ Onboarding profesional
- ✅ Productos según tipo de negocio
- ✅ Configuración separada (Datos del Negocio + Sistema)
- ✅ Base de datos SQLite funcionando
- ✅ Interfaz limpia y moderna

**¡Disfruta de tu demostración!** 🚀
