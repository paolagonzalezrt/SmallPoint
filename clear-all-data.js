// Script para limpiar TODOS los datos (localStorage + SQLite)
// Ejecutar desde la consola de DevTools (F12) cuando Electron esté abierto

console.log('%c🗑️ LIMPIANDO TODOS LOS DATOS...', 'color: red; font-size: 20px; font-weight: bold;');

// 1. Limpiar localStorage
localStorage.clear();
console.log('%c✅ LocalStorage limpiado', 'color: green; font-size: 14px;');

// 2. Limpiar sessionStorage
sessionStorage.clear();
console.log('%c✅ SessionStorage limpiado', 'color: green; font-size: 14px;');

// 3. Si estamos en Electron, limpiar la base de datos SQLite
if (window.electron?.db?.resetAll) {
  window.electron.db.resetAll().then(() => {
    console.log('%c✅ Base de datos SQLite limpiada', 'color: green; font-size: 14px;');
    console.log('%c🎉 TODOS LOS DATOS ELIMINADOS', 'color: blue; font-size: 20px; font-weight: bold;');
    console.log('%c⚠️ RECARGA LA PÁGINA (Ctrl+R) para empezar desde cero', 'color: orange; font-size: 16px; font-weight: bold;');
  });
} else {
  console.log('%c✅ Base de datos SQLite no disponible (modo web)', 'color: yellow; font-size: 14px;');
  console.log('%c🎉 DATOS DEL NAVEGADOR ELIMINADOS', 'color: blue; font-size: 20px; font-weight: bold;');
  console.log('%c⚠️ RECARGA LA PÁGINA (Ctrl+R) para empezar desde cero', 'color: orange; font-size: 16px; font-weight: bold;');
}
