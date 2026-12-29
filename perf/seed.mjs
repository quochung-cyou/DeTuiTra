// Seeds the Auth + Firestore emulators with a deterministic, realistic dataset.
// Usage: node seed.mjs            (emulators must be running)
import admin from 'firebase-admin';

process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:' + (process.env.EMU_FS_PORT || 8080);
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:' + (process.env.EMU_AUTH_PORT || 9099);
admin.initializeApp({ projectId: 'jadeg-money' });
const db = admin.firestore();
const auth = admin.auth();

// Deterministic PRNG so every run seeds the same data.
let s = 1234567;
const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = (a) => a[Math.floor(rnd() * a.length)];

export const BENCH = { uid: 'bench-user', email: 'bench@test.dev', password: 'benchpass123' };
const NAMES = ['Hùng', 'Lan', 'Minh', 'Trang', 'Đức', 'Hà', 'Phúc', 'Mai', 'Khoa', 'Linh'];
const DESCS = ['Tiền ăn trưa', 'Cà phê', 'Grab về nhà', 'Siêu thị', 'Tiền điện', 'Tiền nước', 'Xem phim', 'Đi chơi cuối tuần', 'Mua đồ nhậu', 'Tiền nhà'];

const users = [{ ...BENCH, name: 'Bench User' }];
for (let i = 1; i < NAMES.length + 1; i++) {
  users.push({ uid: `user-${i}`, email: `user${i}@test.dev`, password: 'benchpass123', name: NAMES[i - 1] });
}

// [name, memberCount, transactions, notifications]
const FUNDS = [
  ['Nhà trọ', 4, 12, 40], ['Du lịch Đà Lạt', 5, 30, 60], ['Team ăn trưa', 6, 120, 150],
  ['Hội bạn thân', 6, 200, 150], ['Quỹ lớp (stress)', 8, 500, 200], ['Xem phim', 8, 40, 60],
];

async function main() {
  // wipe
  await fetch(`http://127.0.0.1:${process.env.EMU_FS_PORT || 8080}/emulator/v1/projects/jadeg-money/databases/(default)/documents`, { method: 'DELETE' });
  await fetch(`http://127.0.0.1:${process.env.EMU_AUTH_PORT || 9099}/emulator/v1/projects/jadeg-money/accounts`, { method: 'DELETE' });

  for (const u of users) {
    await auth.createUser({ uid: u.uid, email: u.email, password: u.password, displayName: u.name });
    await db.doc(`users/${u.uid}`).set({
      id: u.uid, displayName: u.name, email: u.email, photoURL: '',
      createdAt: admin.firestore.Timestamp.now(),
      ...(u.uid === BENCH.uid ? { bankAccount: { accountNumber: '0123456789', bankCode: 'VCB', bankName: 'Vietcombank', accountName: 'BENCH USER' } } : {}),
    });
  }

  const now = Date.now();
  const DAY = 86400000;
  let writer = db.bulkWriter();
  let total = { funds: 0, tx: 0, notes: 0, notifs: 0 };

  for (let f = 0; f < FUNDS.length; f++) {
    const [name, nMembers, nTx, nNotif] = FUNDS[f];
    const fundId = `fund-${f + 1}`;
    const members = [BENCH.uid, ...users.slice(1, nMembers).map((u) => u.uid)];
    writer.set(db.doc(`funds/${fundId}`), {
      name, description: `Quỹ ${name} - dữ liệu benchmark`, icon: '💰', members,
      createdBy: BENCH.uid, createdAt: admin.firestore.Timestamp.fromMillis(now - (200 - f * 10) * DAY),
      updatedAt: admin.firestore.Timestamp.now(), currency: 'VND',
    });
    total.funds++;

    for (let t = 0; t < nTx; t++) {
      const amount = Math.round((20 + rnd() * 980) / 1) * 1000; // 20k–1M VND
      const paidBy = pick(members);
      const participants = members.filter(() => rnd() > 0.25);
      if (!participants.length) participants.push(paidBy);
      const share = Math.round(amount / participants.length);
      const splits = members.map((m) => {
        let a = 0;
        if (m === paidBy) a += amount;
        if (participants.includes(m)) a -= share;
        return { userId: m, amount: a };
      });
      const diff = splits.reduce((acc, x) => acc + x.amount, 0);
      splits.find((x) => x.userId === paidBy).amount -= diff; // keep exact zero-sum
      const when = now - Math.floor((t / nTx) * 120 * DAY) - Math.floor(rnd() * DAY * 0.5);
      writer.set(db.collection('transactions').doc(`tx-${f + 1}-${String(t).padStart(4, '0')}`), {
        fundId, description: `${pick(DESCS)} #${t + 1}`, amount, paidBy, splits,
        createdBy: paidBy, createdAt: admin.firestore.Timestamp.fromMillis(when), updatedAt: admin.firestore.Timestamp.fromMillis(when), date: when,
      });
      total.tx++;
    }

    for (let n = 0; n < 8; n++) {
      writer.set(db.collection('notes').doc(`note-${f + 1}-${n}`), {
        fundId, createdBy: BENCH.uid, title: `Ghi chú ${n + 1}`,
        content: `## Ghi chú ${n + 1}\n- mục 1\n- mục 2\n\n**Quan trọng**: nội dung mẫu cho benchmark.`,
        createdAt: admin.firestore.Timestamp.fromMillis(now - n * DAY), updatedAt: admin.firestore.Timestamp.fromMillis(now - n * DAY),
      });
      total.notes++;
    }

    writer.set(db.doc(`fund_notifications/${fundId}`), { fundId, createdAt: now, updatedAt: now });
    for (let n = 0; n < nNotif; n++) {
      const id = `notification_${now - n * 3600000}_${n}`;
      const isRecent = n < 2; // newest 2 per fund are unread by the bench user
      writer.set(db.doc(`fund_notifications/${fundId}/notifications/${id}`), {
        id, title: 'Giao dịch mới', body: `${pick(NAMES)} đã thêm giao dịch ${pick(DESCS)}`, icon: '', clickAction: `/funds/${fundId}`,
        data: { fundId }, createdAt: now - n * 3600000, recipients: members, readBy: isRecent ? [] : members,
      });
      total.notifs++;
    }
  }
  await writer.close();
  console.log('seeded', total, 'users:', users.length, 'bench login:', BENCH.email, BENCH.password);
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
