import { useState, useEffect } from 'react';

// Helper para verificar si estamos en Electron
export const isElectron = () => {
  return typeof window !== 'undefined' && window.electron?.isElectron;
};

// Helper para obtener el storage apropiado
export const useStorage = () => {
  const isElectronEnv = isElectron();

  // Cargar datos
  const loadData = async <T,>(key: string, defaultValue: T): Promise<T> => {
    if (isElectronEnv && window.electron?.db) {
      try {
        const data = await (window.electron.db as any)[key]();
        return data !== null && data !== undefined ? data : defaultValue;
      } catch (error) {
        console.error(`Error loading ${key} from SQLite:`, error);
        return defaultValue;
      }
    } else {
      // Fallback a localStorage
      try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : defaultValue;
      } catch (error) {
        console.error(`Error loading ${key} from localStorage:`, error);
        return defaultValue;
      }
    }
  };

  // Guardar datos
  const saveData = async (key: string, value: any): Promise<void> => {
    if (isElectronEnv && window.electron?.db) {
      try {
        await (window.electron.db as any)[key](value);
      } catch (error) {
        console.error(`Error saving ${key} to SQLite:`, error);
      }
    } else {
      // Fallback a localStorage
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (error) {
        console.error(`Error saving ${key} to localStorage:`, error);
      }
    }
  };

  return { loadData, saveData, isElectronEnv };
};

// Hook para migrar datos de localStorage a SQLite (solo se ejecuta una vez)
export const useMigration = () => {
  const [migrated, setMigrated] = useState(false);
  const [migrating, setMigrating] = useState(false);

  useEffect(() => {
    const migrate = async () => {
      if (!isElectron() || migrated || migrating) return;
      
      const MIGRATION_KEY = 'pos_migrated_to_sqlite';
      const alreadyMigrated = localStorage.getItem(MIGRATION_KEY);
      
      if (alreadyMigrated) {
        setMigrated(true);
        return;
      }

      setMigrating(true);
      
      try {
        // Obtener datos de localStorage
        const LOCAL_STORAGE_KEY = 'punto_de_venta_pos_state_v7';
        const localData = localStorage.getItem(LOCAL_STORAGE_KEY);
        
        if (localData && window.electron?.db) {
          const parsedData = JSON.parse(localData);
          console.log('Migrando datos de localStorage a SQLite...');
          
          const result = await window.electron.db.migrateFromLocalStorage(parsedData);
          
          if (result.success) {
            console.log('Migración completada exitosamente');
            localStorage.setItem(MIGRATION_KEY, 'true');
            // Opcionalmente, limpiar localStorage viejo
            // localStorage.removeItem(LOCAL_STORAGE_KEY);
          } else {
            console.error('Error en la migración:', result.message);
          }
        }
        
        setMigrated(true);
      } catch (error) {
        console.error('Error durante la migración:', error);
      } finally {
        setMigrating(false);
      }
    };

    migrate();
  }, [migrated, migrating]);

  return { migrated, migrating };
};

// Helper para obtener la ruta de la base de datos
export const getDatabasePath = async (): Promise<string | null> => {
  if (isElectron() && window.electron?.db) {
    try {
      return await window.electron.db.getPath();
    } catch (error) {
      console.error('Error obteniendo ruta de la base de datos:', error);
      return null;
    }
  }
  return null;
};
