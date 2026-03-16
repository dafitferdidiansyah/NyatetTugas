import { ref, onMounted } from 'vue';
import { storageService } from '@/services/storage';
import { LocalNotifications } from '@capacitor/local-notifications';
import { sendMatkulToGAS } from '@/services/telegramService';

const STORAGE_KEY = 'my_courses_app';

export interface Course {
  id: number;
  name: string;
  lecturer: string;
  day: string;
  time: string; // Waktu Mulai (Patokan Alarm)
  endTime?: string;
  room: string;
}

const courses = ref<Course[]>([]);

export function useCourses() {
  const loadCourses = () => {
    courses.value = storageService.get<Course[]>(STORAGE_KEY, []);
  };

  const saveCourses = () => {
    storageService.set(STORAGE_KEY, courses.value);
  };

  // --- ALGORITMA PENJADWALAN MATKUL ---
  const scheduleMatkulNotification = async (course: Course) => {
    if (!course.day || !course.time) return;

    // Catatan: Pembuatan channel dan request permission dihapus dari sini
    // karena sudah di-handle sepenuhnya oleh useNotifications.ts

    const dayMap: Record<string, number> = {
      'Minggu': 1, 'Senin': 2, 'Selasa': 3, 'Rabu': 4, 'Kamis': 5, 'Jumat': 6, 'Sabtu': 7
    };
    let weekday = dayMap[course.day];
    if (!weekday) return;

    const [hours, minutes] = course.time.split(':').map(Number);
    const dateObj = new Date();
    dateObj.setHours(hours, minutes - 15, 0, 0);

    if (dateObj.getHours() > hours) {
      weekday = weekday === 1 ? 7 : weekday - 1;
    }

    const safeId = Number(course.id.toString().slice(-9));

    await LocalNotifications.schedule({
      notifications: [
        {
          id: safeId, 
          title: `🚨 MATKUL SEBENTAR LAGI!`,
          body: `${course.name} di ruang ${course.room} mulai jam ${course.time}. Jangan telat!`,
          channelId: 'channel_matkul_brutal', 
          schedule: {
            on: {
              weekday: weekday,
              hour: dateObj.getHours(),
              minute: dateObj.getMinutes()
            }
          }
        }
      ]
    });
    console.log(`Pengingat matkul ${course.name} disetel mingguan pada hari ke-${weekday} jam ${dateObj.getHours()}:${dateObj.getMinutes()}`);
  };

  const cancelMatkulNotification = async (id: number) => {
    const safeId = Number(id.toString().slice(-9));
    await LocalNotifications.cancel({ notifications: [{ id: safeId }] });
  };
  // ------------------------------------
  
  const addCourse = (course: Omit<Course, 'id'>) => {
    const newCourse = { id: Date.now(), ...course }; 
    courses.value.push(newCourse);
    saveCourses();
    scheduleMatkulNotification(newCourse); 
    sendMatkulToGAS(newCourse, 'save');
  };

  const updateCourse = (id: number, updatedCourse: Partial<Course>) => {
    const index = courses.value.findIndex(c => c.id === id);
    if (index !== -1) {
      courses.value[index] = { ...courses.value[index], ...updatedCourse };
      saveCourses();
      scheduleMatkulNotification(courses.value[index]); 
      sendMatkulToGAS(courses.value[index], 'save');
    }
  };

  const deleteCourse = (id: number) => {
    courses.value = courses.value.filter(c => c.id !== id);
    saveCourses();
    cancelMatkulNotification(id); 
    sendMatkulToGAS({ id: id }, 'delete');
  };

  const importCourses = (newCourses: Course[]) => {
    courses.value = newCourses;
    saveCourses();
    newCourses.forEach(c => scheduleMatkulNotification(c));
  };

  onMounted(loadCourses);

  return { courses, addCourse, updateCourse, deleteCourse, importCourses };
}