import { LocalNotifications } from '@capacitor/local-notifications';

export function useNotifications() {
  
  // Minta izin dan Buat Channel
  const requestPermissions = async () => {
    try {
      // Channel Brutal untuk Tugas
      await LocalNotifications.createChannel({
        id: 'tugas_brutal_channel',
        name: 'Teror Tugas',
        description: 'Notifikasi spam untuk deadline tugas',
        importance: 5, // MAX - Akan selalu muncul di atas dan bunyi keras
        vibration: true,
        visibility: 1, 
      });

      await LocalNotifications.requestPermissions();
    } catch (e) {
      console.log('Browser tidak support notifikasi native', e);
    }
  };

  // Jadwalkan Notifikasi Tugas (Mode Teror & Random)
  const scheduleNotification = async (task: { id: number; title: string; dueDate: string }) => {
    if (!task.dueDate) return;

    const safeId = Number(task.id.toString().slice(-9));
    const date = new Date(task.dueDate);
    date.setDate(date.getDate() - 1); // Set H-1
    date.setHours(7, 0, 0, 0); // Jam 7 pagi

    if (date.getTime() < Date.now()) {
      console.log("Waktu H-1 sudah lewat, set notifikasi 10 detik dari sekarang untuk testing");
      date.setTime(Date.now() + 10000); 
    }

    // Kumpulan bacotan random buat Tugas
    const bacotanTitelTugas = [
      "🚨 DEADLINE DEPAN MATA! 🚨",
      "💀 MAU NGULANG SEMESTER DEPAN? 💀",
      "⚠️ WOI TUGAS BELOM KELAR! ⚠️",
      "🔥 GAUSAH SOK SIBUK, NUGAS DULU! 🔥"
    ];

    const bacotanBodyTugas = [
      `Tugas "${task.title}" belum lu sentuh kan? Kerjain sekarang sebelum mampus diomelin dosen!`,
      `Sok-sokan nyantai lu, tugas "${task.title}" udah mau deadline noh. Buka laptop sekarang!`,
      `Lu mau dapet nilai E? Kalo engga, kerjain "${task.title}" SEKARANG JUGA!`,
      `Gausah scroll sosmed terus! Tugas "${task.title}" nungguin tuh, keburu ditutup linknya nangis darah lu.`
    ];

    // Pilih bacotan secara acak
    const randomIdx = Math.floor(Math.random() * bacotanTitelTugas.length);

    try {
      await LocalNotifications.schedule({
        notifications: [
          {
            title: bacotanTitelTugas[randomIdx],
            body: bacotanBodyTugas[randomIdx],
            id: safeId, 
            channelId: 'tugas_brutal_channel', 
            
            // Mode Teror
            ongoing: true,      // GAK BISA DI-SWIPE / DIGESER
            autoCancel: false,  // Walau di-tap, notif gak akan hilang
            iconColor: '#FF0000', // Warna merah galak
            
            schedule: { 
              at: date,
              repeats: true, 
              every: 'hour'     // Bunyi tiap jam!
            },
          }
        ]
      });
      console.log(`Notifikasi teror tugas disetel untuk: ${date.toLocaleString()} dengan kata-kata index ke-${randomIdx}`);
    } catch (e) {
      console.error("Gagal set notifikasi tugas", e);
    }
  };

  // Hapus notifikasi tugas (WAJIB DIPANGGIL SAAT TUGAS SELESAI ATAU DIHAPUS)
  const cancelNotification = async (id: number) => {
    try {
      const safeId = Number(id.toString().slice(-9));
      await LocalNotifications.cancel({ notifications: [{ id: safeId }] });
      console.log("Notifikasi teror dimatikan karena tugas udah kelar (atau lu pasrah)!");
    } catch (e) {
      console.error("Gagal batalkan notif", e);
    }
  };

  return { requestPermissions, scheduleNotification, cancelNotification };
}