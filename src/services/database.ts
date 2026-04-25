import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';
import { Capacitor } from '@capacitor/core';

const sqlite = new SQLiteConnection(CapacitorSQLite);
let db: SQLiteDBConnection | null = null; // Set default null

export const databaseService = {
  async initializeDatabase() {
    try {
      const platform = Capacitor.getPlatform();
      
      if (platform === 'web') {
        await sqlite.initWebStore();
      }

      const hasConn = await sqlite.isConnection('nyatettugas_db', false);
      if (hasConn.result) {
        db = await sqlite.retrieveConnection('nyatettugas_db', false);
      } else {
        db = await sqlite.createConnection('nyatettugas_db', false, 'no-encryption', 1, false);
      }

      await db.open();

      await db.execute(`
        CREATE TABLE IF NOT EXISTS courses (
          id INTEGER PRIMARY KEY NOT NULL, name TEXT NOT NULL, lecturer TEXT,
          day TEXT, time TEXT, endTime TEXT, room TEXT
        );
      `);

      await db.execute(`
        CREATE TABLE IF NOT EXISTS tasks (
          id INTEGER PRIMARY KEY NOT NULL, title TEXT NOT NULL, description TEXT,
          dueDate TEXT, courseId INTEGER, priority TEXT, completed INTEGER DEFAULT 0, attachments TEXT
        );
      `);
      
      if (platform === 'web') {
        await sqlite.saveToStore('nyatettugas_db');
      }
      console.log('Database SQLite berhasil diinisialisasi.');
    } catch (error) {
      console.error('Gagal inisialisasi database SQLite', error);
    }
  },

  getDb() {
    return db; // Akan return null jika gagal/belum siap, bukan menyebabkan crash
  }
};