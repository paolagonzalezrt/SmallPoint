# 🎬 Configuración de la Demostración

## ✅ Pasos completados automáticamente:

1. ✅ Base de datos SQLite eliminada
2. ✅ Archivos de demostración creados

---

## 🎯 Pasos para preparar la demo:

### 1. Limpiar LocalStorage del navegador

Abre el archivo `reset-demo.html` en tu navegador y haz clic en el botón "Limpiar LocalStorage".

**O manualmente:**
- Abre DevTools (F12) en el navegador
- Ve a la pestaña "Application" o "Almacenamiento"
- Click en "Local Storage"
- Click derecho → "Clear"

### 2. Iniciar la aplicación

```bash
npm run electron:dev
```

---

## 🎨 Configuración inicial de la demo

Cuando abras la aplicación por primera vez, verás el asistente de configuración. Sigue estos pasos:

### Paso 1: Seleccionar idioma
- Español o English

### Paso 2: Seleccionar tipo de negocio

Elige uno de los siguientes arquetipos (cada uno tiene productos específicos):

#### 🏪 Minimarket & Abarrotes (Retail)
- **Categorías**: Abarrotes, Bebidas, Snacks, Lácteos, Limpieza
- **Productos**: ~30 productos de supermercado
- **IVA**: 16%

#### 🍽️ Café & Restaurante (Food)
- **Categorías**: Cafetería, Bebidas, Platos Fuertes, Postres, Panadería
- **Productos**: ~25 productos de comida (muchos sin stock, preparados al momento)
- **IVA**: 16%

#### 💊 Farmacia & Salud (Pharma)
- **Categorías**: Medicamentos, Cuidado Personal, Higiene, Primeros Auxilios, Vitaminas
- **Productos**: ~30 productos farmacéuticos
- **IVA**: 0%

#### 👗 Boutique & Moda (Boutique)
- **Categorías**: Ropa Dama, Ropa Caballero, Calzado, Accesorios, Temporada
- **Productos**: ~30 productos de ropa (con tallas)
- **IVA**: 16%

### Paso 3: Datos del negocio
- Nombre del negocio (se autocomple según el arquetipo)
- Dirección
- Teléfono
- RFC/Tax ID
- IVA
- Mensaje de ticket

### Paso 4: Categorías
- Las categorías ya vienen precargadas según el arquetipo
- Puedes agregar más si lo deseas

### Paso 5: Crear cuenta de administrador
- Nombre
- Email
- Contraseña

---

## 📊 Datos de demostración incluidos

Una vez completada la configuración inicial, la aplicación incluirá automáticamente:

### 👥 Usuarios (3)
1. **Administrador** (el que creaste)
2. **Sofía Cajera** - Cajera de demostración
   - Email: cajera@comercio.com
   - Password: password
3. **Carlos Supervisor** - Cajero adicional
   - Email: carlos@comercio.com
   - Password: password

### 📦 Productos
- **Retail**: 30 productos de supermercado
- **Food**: 25 productos de restaurante
- **Pharma**: 30 productos farmacéuticos
- **Boutique**: 30 productos de moda

### 👨‍👩‍👧‍👦 Clientes (10)
- Clientes con nombres realistas
- Con RFC, email y teléfono
- Creados hace ~3 meses

### 🎟️ Cupones (4)
- BIENVENIDA10: 10% descuento (compra mínima $20)
- AHORRO5: $5 descuento fijo
- CLIENTE15: 15% descuento (compra mínima $50)
- ESPECIAL20: 20% descuento (inactivo, compra mínima $100)

### 💰 Historial de ventas (3 meses)
- Se generarán automáticamente 150-200 ventas
- Distribuidas en los últimos 90 días
- Con diferentes métodos de pago
- Algunos con clientes registrados
- Variedad de productos vendidos

### 📈 Movimientos de inventario (Kardex)
- Entradas iniciales de inventario
- Salidas por ventas
- Ajustes de stock

### 💵 Turnos de caja cerrados
- ~45 turnos en los últimos 3 meses
- Con diferentes usuarios
- Algunos con diferencias de caja
- Transacciones de entrada/salida de efectivo

---

## 🎬 Flujo de la demostración

### 1. Mostrar el onboarding limpio
```bash
# Inicia la app después de limpiar
npm run electron:dev
```

### 2. Completar la configuración inicial
- Selecciona el tipo de negocio que quieras demostrar
- Completa los datos básicos
- Crea el usuario administrador

### 3. Explorar las funcionalidades
La app ya tendrá:
- ✅ Productos cargados
- ✅ Clientes registrados
- ✅ Ventas históricas (3 meses)
- ✅ Reportes con datos reales
- ✅ Movimientos de inventario
- ✅ Turnos cerrados
- ✅ Cupones activos

### 4. Probar el flujo de venta
- Abre un turno de caja
- Busca productos
- Agrega al carrito
- Aplica cupones
- Cobra con diferentes métodos de pago

### 5. Mostrar reportes
- Ventas por período
- Productos más vendidos
- Gráficas de ingresos
- Historial de turnos

---

## 🔄 Para resetear y volver a empezar

### Opción 1: Script automático
```bash
# Cerrar Electron primero, luego:
npm run reset-demo
```

### Opción 2: Manual
1. Cerrar la aplicación Electron
2. Eliminar: `%APPDATA%\pos-punto-de-venta\pos-database.db`
3. Abrir `reset-demo.html` en el navegador
4. Click en "Limpiar LocalStorage"
5. Volver a iniciar la app

---

## 💡 Tips para la demostración

1. **Elige el arquetipo según la audiencia**:
   - Retail: Tiendas de conveniencia, abarrotes
   - Food: Cafeterías, restaurantes pequeños
   - Pharma: Farmacias, consultorios
   - Boutique: Tiendas de ropa, moda

2. **Muestra diferentes vistas**:
   - Punto de Venta (cotización)
   - Productos (inventario)
   - Clientes (CRM básico)
   - Cupones (promociones)
   - Reportes (analíticas)
   - Configuración

3. **Demuestra la velocidad**:
   - Búsqueda rápida de productos
   - Código de barras (escribe el barcode)
   - Atajos de teclado

4. **Destaca SQLite**:
   - Muestra la ruta de la base de datos
   - Explica que los datos persisten
   - No se pierden al actualizar la app

---

## 📝 Notas importantes

- La demo tiene **3 meses de datos históricos** (90 días)
- Las fechas de ventas son aleatorias en ese rango
- Los stocks se ajustan automáticamente según las ventas generadas
- Cada tipo de negocio tiene productos específicos y realistas
- Los precios son ejemplos (pueden ajustarse)

---

## 🚀 ¡Listo para la demo!

Ahora tienes una aplicación completamente funcional con datos realistas de 3 meses de operación, perfecta para demostrar todas las capacidades del sistema.
