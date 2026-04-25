import { ref } from 'vue';
import { useNotifications } from './useNotifications';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { databaseService } from '@/services/database';

const APP_FOLDER = 'NyatetTugas';

export interface Attachment { filePath: string; fileName: string; fileType: string; }
export interface Task { id: number; title: string; description: string; dueDate: string; courseId: number | null; priority: string; completed: boolean; attachments: Attachment[]; }

const tasks = ref<Task[]>([]);
let isLoaded = false;

export function useTasks() {
  const { scheduleTaskNotif, cancelTaskNotif } = useNotifications();

  const loadTasks = async () => {
    if (isLoaded) return;
    try {
      const db = databaseService.getDb();
      if (!db) return; // ANTI-CRASH (Cegah layar hitam)

      const result = await db.query('SELECT * FROM tasks');
      if (result.values) {
        tasks.value = result.values.map((row: any) => ({
          ...row, completed: row.completed === 1, attachments: row.attachments ? JSON.parse(row.attachments) : []
        }));
      }
      isLoaded = true;
    } catch (e) { console.error('Gagal meload tugas', e); }
  };

  const ensureFolder = async () => { /* abaikan/biarkan seperti ini */ };
  const deletePhysicalFile = async (filePath: string) => { /* abaikan/biarkan seperti ini */ };

  const addTask = async (task: Partial<Task>) => {
    const newId = Date.now();
    const newTask: Task = {
      id: newId, title: task.title || 'Tanpa Judul', description: task.description || '', dueDate: task.dueDate || '', courseId: task.courseId || null, priority: task.priority || 'Sedang', completed: false, attachments: task.attachments || []
    };

    try {
      const db = databaseService.getDb();
      if (!db) return; // ANTI-CRASH

      await db.run(
        `INSERT INTO tasks (id, title, description, dueDate, courseId, priority, completed, attachments) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [newTask.id, newTask.title, newTask.description, newTask.dueDate, newTask.courseId, newTask.priority, newTask.completed ? 1 : 0, JSON.stringify(newTask.attachments)]
      );
      tasks.value.push(newTask);
      scheduleTaskNotif(newTask);
    } catch (e) { console.error('Gagal menambah tugas', e); }
  };

  const updateTask = async (id: number, updates: Partial<Task>) => {
    const index = tasks.value.findIndex(t => t.id === id);
    if (index !== -1) {
      const updatedTask = { ...tasks.value[index], ...updates };
      try {
        const db = databaseService.getDb();
        if (!db) return; // ANTI-CRASH

        await db.run(
          `UPDATE tasks SET title = ?, description = ?, dueDate = ?, courseId = ?, priority = ?, completed = ?, attachments = ? WHERE id = ?`,
          [updatedTask.title, updatedTask.description, updatedTask.dueDate, updatedTask.courseId, updatedTask.priority, updatedTask.completed ? 1 : 0, JSON.stringify(updatedTask.attachments), id]
        );
        tasks.value[index] = updatedTask;
        if (updatedTask.completed) cancelTaskNotif(id);
        else scheduleTaskNotif(updatedTask);
      } catch (e) { console.error('Gagal update tugas', e); }
    }
  };

  const deleteTask = async (id: number) => {
    try {
      const db = databaseService.getDb();
      if (!db) return; // ANTI-CRASH
      await db.run('DELETE FROM tasks WHERE id = ?', [id]);
      tasks.value = tasks.value.filter(t => t.id !== id);
      cancelTaskNotif(id);
    } catch (e) { console.error('Gagal hapus tugas', e); }
  };

  const importTasks = async (newTasks: Task[]) => { 
    const db = databaseService.getDb();
    if (!db) return;
    for (const task of newTasks) {
      await db.run(
        `INSERT OR REPLACE INTO tasks (id, title, description, dueDate, courseId, priority, completed, attachments) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [task.id, task.title, task.description, task.dueDate, task.courseId, task.priority, task.completed ? 1 : 0, JSON.stringify(task.attachments)]
      );
    }
    tasks.value = newTasks;
  };
  const cleanupStorage = async () => {};

  return { tasks, loadTasks, addTask, updateTask, deleteTask, importTasks, ensureFolder, cleanupStorage };
}