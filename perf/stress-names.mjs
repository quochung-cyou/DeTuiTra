// Turns the seeded data into a worst case for text layout: very long and near-identical Vietnamese names,
// long e-mails, long fund names/descriptions, huge amounts. Run `node seed.mjs` afterwards to restore.
import admin from 'firebase-admin';
process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
admin.initializeApp({ projectId: 'jadeg-money' }); const db = admin.firestore();
const NAMES = {
  'bench-user': 'Nguyễn Hoàng Phương Anh Thư Trúc Quỳnh Giang Khánh Linh',
  'user-1': 'Nguyễn Văn Hùng',
  'user-2': 'Nguyễn Văn Hưng',
  'user-3': 'Nguyễn Thị Hồng Nhung Bảo Ngọc Diễm Quyên',
  'user-4': 'Nguyễn Quốc Hùng',
  'user-5': 'Nguyễn Văn Hùng Anh Tuấn Kiệt Xuất Sắc Nhất Nhóm',
  'user-6': 'Nguyễn Thị Lan',
  'user-7': 'Nguyễn Thị Lan Anh',
};
for (const [id, displayName] of Object.entries(NAMES)) {
  await db.doc(`users/${id}`).set({ displayName, email: `${id.replace('-', '.')}.nguyen.hoang.phuong.anh.thu@very-long-company-domain-name.example.com` }, { merge: true });
}
const snap = await db.collection('funds').get();
const long = 'Quỹ du lịch gia đình và bạn bè cùng khóa đại học Bách Khoa 2015 chuyến đi Đà Lạt Phú Quốc Nha Trang';
for (const d of snap.docs) await d.ref.update({ name: `${d.data().name} — ${long}`.slice(0, 120), description: `${long}. ${long}.` });
const tx = await db.collection('transactions').limit(30).get();
const b = db.batch(); tx.docs.forEach((d, i) => b.update(d.ref, { description: `Thanh toán hóa đơn nhà hàng hải sản ven biển ${i} cho cả đoàn gồm rất nhiều người ăn uống thả ga` })); await b.commit();
console.log('stress names applied');
