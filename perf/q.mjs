import admin from 'firebase-admin';
process.env.FIRESTORE_EMULATOR_HOST='127.0.0.1:8080'; admin.initializeApp({projectId:'jadeg-money'});
const db=admin.firestore();
const s=await db.collection('transactions').where('fundId','==','fund-5').get();
console.log('fund-5 tx:', s.size);
const b=s.docs.filter(d=>d.data().description.startsWith('BENCH')).map(d=>({id:d.id,...d.data()}));
console.log(JSON.stringify(b.map(x=>({id:x.id,desc:x.description,amount:x.amount,date:x.date,splits:x.splits.length,createdBy:x.createdBy,paidBy:x.paidBy}))));
const n=await db.collection('fund_notifications/fund-5/notifications').get(); console.log('fund-5 notifs', n.size);
process.exit(0)
