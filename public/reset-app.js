// SCRIPT DE RESETEO COMPLETO
// Ejecuta esto en la consola de DevTools (F12) para limpiar TODO

console.log('%c🗑️ INICIANDO LIMPIEZA COMPLETA...', 'color: red; font-size: 20px; font-weight: bold; padding: 10px;');

// Función para resetear
async function resetearTodo() {
  try {
    console.log('%c📋 Paso 1: Limpiando localStorage...', 'color: blue; font-size: 14px;');
    localStorage.clear();
    console.log('%c   ✅ LocalStorage limpiado', 'color: green; font-size: 12px;');
    
    console.log('%c📋 Paso 2: Limpiando sessionStorage...', 'color: blue; font-size: 14px;');
    sessionStorage.clear();
    console.log('%c   ✅ SessionStorage limpiado', 'color: green; font-size: 12px;');
    
    console.log('%c📋 Paso 3: Limpiando IndexedDB...', 'color: blue; font-size: 14px;');
    if (window.indexedDB) {
      const dbs = await indexedDB.databases();
      for (const db of dbs) {
        if (db.name) {
          indexedDB.deleteDatabase(db.name);
          console.log('%c   ✅ Base de datos eliminada: ' + db.name, 'color: green; font-size: 12px;');
        }
      }
    }
    
    console.log('%c📋 Paso 4: Limpiando base de datos SQLite...', 'color: blue; font-size: 14px;');
    if (window.electron?.db?.resetAll) {
      await window.electron.db.resetAll();
      console.log('%c   ✅ Base de datos SQLite limpiada', 'color: green; font-size: 12px;');
    } else {
      console.log('%c   ⚠️ SQLite no disponible (modo web)', 'color: orange; font-size: 12px;');
    }
    
    console.log('%c🎉 ¡LIMPIEZA COMPLETA!', 'color: green; font-size: 24px; font-weight: bold; padding: 10px;');
    console.log('%c⚡ Recargando en 2 segundos...', 'color: blue; font-size: 16px;');
    
    setTimeout(() => {
      location.reload();
    }, 2000);
    
  } catch (error) {
    console.error('%c❌ Error durante la limpieza:', 'color: red; font-size: 14px;', error);
    console.log('%c⚠️ Intenta recargar manualmente con Ctrl+R', 'color: orange; font-size: 14px;');
  }
}

// Ejecutar
resetearTodo();
