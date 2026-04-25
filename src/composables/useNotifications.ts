// src/composables/useNotifications.ts
import { LocalNotifications } from '@capacitor/local-notifications';
import { useSettings } from './useSettings';

export function useNotifications() {
  const { settings } = useSettings();

  const requestPermissions = async () => {
    try {
      await LocalNotifications.createChannel({
        id: 'tugas_brutal_channel',
        name: 'Teror Tugas',
        description: 'Notifikasi spam untuk deadline tugas',
        importance: 5,
        vibration: true,
        visibility: 1, 
      });
      // Bisa tambah channel matkul di sini jika ingin dibedakan setting suara/getarnya
      await LocalNotifications.requestPermissions();
    } catch (e) {
      console.log('Browser tidak support notifikasi native', e);
    }
  };

  // ==========================================
  // 1. BAGIAN TUGAS (TEROR DEADLINE)
  // ==========================================
  const scheduleTaskNotif = async (task: { id: number; title: string; dueDate: string }) => {
    if (!task.dueDate) return;
    if (!settings.tugas.enabled) return;

    const safeId = Number(task.id.toString().slice(-9));
    const date = new Date(task.dueDate);
    date.setMinutes(date.getMinutes() - settings.tugas.remindBeforeMinutes);

    if (date.getTime() < Date.now()) date.setTime(Date.now() + 10000); 

    const bacotanTitelTugas = [
      "🚨 DEADLINE DEPAN MATA! 🚨",
      "💀 MAU NGULANG SEMESTER DEPAN?",
      "⚠️ WOI TUGAS BELOM KELAR!",
      "🔥 GAUSAH SOK SIBUK, NUGAS DULU!"
    ];

    const bacotanBodyTugas = [
      `Tugas "${task.title}" belum lu sentuh kan? Kerjain sekarang sebelum mampus diomelin dosen!`,
      `Sok-sokan nyantai lu, tugas "${task.title}" udah mau deadline noh. Buka laptop sekarang!`,
      `Lu mau dapet nilai E? Kalo engga, kerjain "${task.title}" SEKARANG JUGA!`,
      `Gausah scroll sosmed terus! Tugas "${task.title}" nungguin tuh, keburu ditutup linknya nangis darah lu.`
    ];

    const randomIdx = Math.floor(Math.random() * bacotanTitelTugas.length);
    const isTestNotification = task.id === 99999999;
    try {
      await LocalNotifications.schedule({
        notifications: [{
          title: bacotanTitelTugas[randomIdx],
          body: bacotanBodyTugas[randomIdx],
          id: safeId, 
          channelId: 'tugas_brutal_channel', 
          ongoing: !isTestNotification,   
          autoCancel: isTestNotification,
          iconColor: '#FF0000', 
          schedule: { 
            at: date, 
            repeats: !isTestNotification,
            every: isTestNotification ? undefined : settings.tugas.repeatInterval as any
          }
        }]
      });
    } catch (e) { console.error("Gagal set notifikasi tugas", e); }
  };

  const cancelTaskNotif = async (id: number) => {
    try {
      const safeId = Number(id.toString().slice(-9));
      await LocalNotifications.cancel({ notifications: [{ id: safeId }] });
    } catch (e) { console.error("Gagal batalkan notif tugas", e); }
  };

  // ==========================================
  // 2. BAGIAN MATA KULIAH (ALARM KELAS)
  // ==========================================
  const scheduleMatkulNotif = async (course: { id: number; name: string; lecturer: string; day: string; time: string; room: string }) => {
    if (!course.day || !course.time) return;
    if (!settings.matkul.enabled) return;

    const dayMap: Record<string, number> = {
      'Minggu': 1, 'Senin': 2, 'Selasa': 3, 'Rabu': 4, 'Kamis': 5, 'Jumat': 6, 'Sabtu': 7
    };
    let weekday = dayMap[course.day];
    if (!weekday) return;

    const [hours, minutes] = course.time.split(':').map(Number);
    const dateObj = new Date();
    
    dateObj.setHours(hours, minutes - settings.matkul.remindBeforeMinutes, 0, 0);

    if (dateObj.getHours() > hours) weekday = weekday === 1 ? 7 : weekday - 1;

    const safeId = Number(course.id.toString().slice(-9));

    const bacotanTitelMatkul = [
      "🚨 WOI BANGUN MATKUL! 🚨",
      "💀 DOSEN UDAH OTW!",
      "🏃‍♂️ GASS KAMPUS SEKARANG!",
      "⚠️ JATAH ABSEN UDAH NIPIS! ⚠️"
    ];
    
    const bacotanBodyMatkul = [
      `Buruan ke ruang ${course.room}! Matkul ${course.name} mulai jam ${course.time}. Jangan nitip absen mulu lu!`,
      `Bentar lagi ${course.name} jam ${course.time}. Kalo lu telat mending gausah masuk sekalian! Gas ruang ${course.room} cepet!`,
      `Woi! ${course.name} ${settings.matkul.remindBeforeMinutes} menit lagi! Cuci muka pake air es terus lari ke ${course.room} sekarang!`,
      `Jangan mager! Dosen ${course.lecturer ? course.lecturer : 'lu'} bentar lagi masuk ruang ${course.room} jam ${course.time}. Cepet!!`
    ];

    const randomIdx = Math.floor(Math.random() * bacotanTitelMatkul.length);

    try {
      await LocalNotifications.schedule({
        notifications: [{
          id: safeId, 
          title: bacotanTitelMatkul[randomIdx],
          body: bacotanBodyMatkul[randomIdx],
          channelId: 'tugas_brutal_channel', // Bisa pakai channel yang sama biar tetep keras
          autoCancel: false,
          iconColor: '#FF4500', 
          schedule: {
            on: { weekday: weekday, hour: dateObj.getHours(), minute: dateObj.getMinutes() }
          }
        }]
      });
    } catch (e) { console.error("Gagal set notifikasi matkul", e); }
  };

  const cancelMatkulNotif = async (id: number) => {
    try {
      const safeId = Number(id.toString().slice(-9));
      await LocalNotifications.cancel({ notifications: [{ id: safeId }] });
    } catch (e) { console.error("Gagal batalkan notif matkul", e); }
  };

  return { requestPermissions, scheduleTaskNotif, cancelTaskNotif, scheduleMatkulNotif, cancelMatkulNotif };
}