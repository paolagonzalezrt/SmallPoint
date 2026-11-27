# 🗑️ LIMPIEZA COMPLETA - 3 PASOS SIMPLES

## ✅ Paso 1: Ya está listo
- ✅ Base de datos SQLite eliminada
- ✅ Procesos de Electron cerrados

---

## 🌐 Paso 2: Limpiar el navegador

### Opción A: Usar el archivo HTML (MÁS FÁCIL)
1. Abre el archivo `reset-demo.html` en tu navegador
2. Haz clic en el botón "Limpiar LocalStorage"
3. Listo, cierra esa ventana

### Opción B: Desde DevTools de Electron
1. Inicia Electron: `npm run electron:dev`
2. Presiona `F12` para abrir DevTools
3. Ve a la pestaña **Console**
4. Pega este código y presiona Enter:
```javascript
localStorage.clear(); sessionStorage.clear(); location.reload();
```

---

## 🚀 Paso 3: Iniciar la aplicación

```bash
npm run electron:dev
```

**¡Ahora sí verás la configuración inicial limpia!**

---

## 🎯 Verificación

Si ves la **pantalla de configuración inicial** (selección de idioma), ¡lo lograste!

Si todavía ves datos viejos:
1. Presiona `F12`
2. Console → Escribe: `localStorage.clear(); location.reload()`
3. Presiona Enter

---

## 💡 Atajo Rápido

**Para limpiar todo de una vez (desde DevTools de Electron):**

1. Abre DevTools (`F12`)
2. Ve a **Console**
3. Pega y ejecuta:

```javascript
localStorage.clear();
sessionStorage.clear();
if (window.electron?.db?.resetAll) {
  window.electron.db.resetAll().then(() => {
    alert('✅ Todo limpio! Recarga con Ctrl+R');
  });
} else {
  alert('✅ Navegador limpio! Recarga con Ctrl+R');
}
```

4. Presiona `Ctrl+R` para recargar

---

## 🔍 ¿Por qué persisten los datos?

El problema es que la aplicación guarda datos en **DOS lugares**:

1. **LocalStorage** (navegador) ← Necesitas limpiarlo manualmente
2. **SQLite** (disco) ← Ya lo limpié automáticamente

Por eso necesitas hacer ambos pasos.

---

## 📞 Si nada funciona

Cierra TODO y ejecuta esto en PowerShell:

```powershell
# Cerrar todos los procesos
Get-Process | Where-Object { $_.ProcessName -like "*electron*" } | Stop-Process -Force

# Eliminar base de datos
Remove-Item "$env:APPDATA\pos-punto-de-venta\pos-database.db" -Force

# Esperar 2 segundos
Start-Sleep -Seconds 2

# Iniciar de nuevo
npm run electron:dev
```

Luego desde DevTools (`F12`):
```javascript
localStorage.clear();
location.reload();
```

---

**¡Con esto quedarás completamente limpio!** 🎉
