// Restores the seeded state after a benchmark run WITHOUT a bulk reseed (a mass delete/rewrite floods
// stale WebChannel listeners in the Firestore emulator and sends it into an endless error loop).
import admin from 'firebase-admin';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
admin.initializeApp({ projectId: 'jadeg-money' });
const db = admin.firestore();
const tx = await db.collection('transactions').where('fundId', '==', 'fund-5').get();
let del = 0;
for (const d of tx.docs) if (String(d.data().description).startsWith('BENCH-')) { await d.ref.delete(); del++; }
for (let f = 1; f <= 6; f++) {
  const ns = await db.collection(`fund_notifications/fund-${f}/notifications`).get();
  for (const d of ns.docs) {
    const x = d.data();
    if (x.data && x.data.transactionId) { await d.ref.delete(); del++; continue; } // created by the app during the run
    if (/_[01]$/.test(d.id) && (x.readBy || []).length) { await d.ref.update({ readBy: [] }); del++; } // the 2 unread seeds per fund
  }
}
console.log('cleanup touched', del, 'docs');
process.exit(0);
