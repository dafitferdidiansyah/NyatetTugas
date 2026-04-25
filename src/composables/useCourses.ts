import { ref } from 'vue';
import { useNotifications } from './useNotifications';
import { databaseService } from '@/services/database';

export interface Course { id: number; name: string; lecturer: string; day: string; time: string; endTime?: string; room: string; }

const courses = ref<Course[]>([]);
let isLoaded = false;

export function useCourses() {
  const { scheduleMatkulNotif, cancelMatkulNotif } = useNotifications();

  const loadCourses = async () => {
    if (isLoaded) return;
    try {
      const db = databaseService.getDb();
      if (!db) return; // ANTI-CRASH (Cegah layar hitam)
      const result = await db.query('SELECT * FROM courses');
      if (result.values) { courses.value = result.values as Course[]; }
      isLoaded = true;
    } catch (e) { console.error('Gagal meload matkul', e); }
  };

  const addCourse = async (course: Omit<Course, 'id'>) => {
    const newId = Date.now();
    const newCourse = { id: newId, ...course };
    try {
      const db = databaseService.getDb();
      if (!db) return; // ANTI-CRASH
      await db.run(`INSERT INTO courses (id, name, lecturer, day, time, endTime, room) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [newId, newCourse.name, newCourse.lecturer, newCourse.day, newCourse.time, newCourse.endTime || '', newCourse.room]);
      courses.value.push(newCourse);
      scheduleMatkulNotif(newCourse);
    } catch (e) { console.error('Gagal insert matkul', e); }
  };

  const updateCourse = async (id: number, updatedCourse: Partial<Course>) => {
    const index = courses.value.findIndex(c => c.id === id);
    if (index !== -1) {
      const merged = { ...courses.value[index], ...updatedCourse };
      try {
        const db = databaseService.getDb();
        if (!db) return; // ANTI-CRASH
        await db.run(`UPDATE courses SET name=?, lecturer=?, day=?, time=?, endTime=?, room=? WHERE id=?`,
          [merged.name, merged.lecturer, merged.day, merged.time, merged.endTime || '', merged.room, id]);
        courses.value[index] = merged;
        scheduleMatkulNotif(merged);
      } catch(e) { console.error('Gagal update matkul', e); }
    }
  };

  const deleteCourse = async (id: number) => {
    try {
      const db = databaseService.getDb();
      if (!db) return; // ANTI-CRASH
      await db.run('DELETE FROM courses WHERE id=?', [id]);
      courses.value = courses.value.filter(c => c.id !== id);
      cancelMatkulNotif(id);
    } catch(e) { console.error('Gagal hapus matkul', e); }
  };

  const importCourses = async (newCourses: Course[]) => {
    const db = databaseService.getDb();
    if (!db) return;
    for (const course of newCourses) {
      await db.run(`INSERT OR REPLACE INTO courses (id, name, lecturer, day, time, endTime, room) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [course.id, course.name, course.lecturer, course.day, course.time, course.endTime || '', course.room]);
    }
    courses.value = newCourses;
    newCourses.forEach(c => scheduleMatkulNotif(c));
  };

  return { courses, loadCourses, addCourse, updateCourse, deleteCourse, importCourses };
}