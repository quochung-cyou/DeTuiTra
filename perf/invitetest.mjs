// Security-rule tests for invite links, run against the emulator with the REAL client SDK and the REAL service code paths
// (same batch shape as src/firebase/fundInviteService.ts). Needs: bash perf/emu.sh start
import { createRequire } from 'node:module';
const require = createRequire(new URL('../package.json', import.meta.url));
const { initializeApp } = require('firebase/app');
const { getAuth, connectAuthEmulator, signInWithEmailAndPassword } = require('firebase/auth');
const F = require('firebase/firestore');

const results = [];
const ok = (name, pass, extra = '') => { results.push(pass); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`); };
const fails = async (p) => { try { await p; return false; } catch { return true; } };

async function client(email) {
  const app = initializeApp({ projectId: 'jadeg-money', apiKey: 'x' }, email + Math.random());
  const auth = getAuth(app); connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = F.getFirestore(app); F.connectFirestoreEmulator(db, '127.0.0.1', 8080);
  const cred = await signInWithEmailAndPassword(auth, email, 'benchpass123');
  return { db, uid: cred.user.uid };
}
const tok = () => Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64url');

const owner = await client('bench@test.dev');            // member of fund-1
const guest = await client('user8@test.dev');            // NOT a member of fund-1 (fund-1 has 4 members)
const guest2 = await client('user9@test.dev');
const FUND = 'fund-1';

const mk = async (c, over = {}) => {
  const t = tok();
  await F.setDoc(F.doc(c.db, 'fundInvites', t), {
    fundId: FUND, fundName: 'Nhà trọ', createdBy: c.uid, createdByName: 'B', expiresAt: F.Timestamp.fromMillis(Date.now() + 864e5),
    maxUses: 2, uses: 0, usedBy: [], revoked: false, createdAt: F.serverTimestamp(), ...over,
  });
  return t;
};
const join = async (c, t) => {
  const joinRef = F.doc(c.db, 'joins', `${FUND}_${c.uid}`);
  const b = F.writeBatch(c.db);
  b.set(joinRef, { uid: c.uid, fundId: FUND, token: t, createdAt: F.serverTimestamp() });
  b.update(F.doc(c.db, 'fundInvites', t), { uses: F.increment(1), usedBy: F.arrayUnion(c.uid) });
  b.update(F.doc(c.db, 'funds', FUND), { members: F.arrayUnion(c.uid), updatedAt: F.serverTimestamp() });
  await b.commit();
  await F.deleteDoc(joinRef).catch(() => {});
};
const members = async () => (await F.getDoc(F.doc(owner.db, 'funds', FUND))).data().members;

ok('outsider cannot read the fund', await fails(F.getDoc(F.doc(guest.db, 'funds', FUND))));
ok('outsider cannot list funds they are not in', (await F.getDocs(F.query(F.collection(guest.db, 'funds'), F.where('members', 'array-contains', guest.uid)))).size === 0);
ok('outsider cannot create an invite', await fails(mk(guest)));
ok('invite with a short guessable id is refused', await fails(F.setDoc(F.doc(owner.db, 'fundInvites', 'abc'), { fundId: FUND, createdBy: owner.uid, uses: 0, usedBy: [], revoked: false, maxUses: 1, expiresAt: F.Timestamp.fromMillis(Date.now() + 1e6) })));
ok('invite with 365-day expiry is refused', await fails(mk(owner, { expiresAt: F.Timestamp.fromMillis(Date.now() + 365 * 864e5) })));

const t1 = await mk(owner);
ok('member creates an invite', true);
ok('anyone signed in can GET a link by token', !(await fails(F.getDoc(F.doc(guest.db, 'fundInvites', t1)))));
ok('nobody can list all links', await fails(F.getDocs(F.collection(guest.db, 'fundInvites'))));

ok('outsider cannot join by just editing members', await fails(F.updateDoc(F.doc(guest.db, 'funds', FUND), { members: F.arrayUnion(guest.uid) })));
// join WITHOUT bumping the counter must fail
const skip = F.writeBatch(guest.db);
skip.set(F.doc(guest.db, 'joins', `${FUND}_${guest.uid}`), { uid: guest.uid, fundId: FUND, token: t1, createdAt: F.serverTimestamp() });
skip.update(F.doc(guest.db, 'funds', FUND), { members: F.arrayUnion(guest.uid), updatedAt: F.serverTimestamp() });
ok('joining without consuming a use is refused', await fails(skip.commit()));
ok('still not a member', !(await members()).includes(guest.uid));

await join(guest, t1);
ok('valid link joins the fund', (await members()).includes(guest.uid));
ok('the joined user can now read the fund', !(await fails(F.getDoc(F.doc(guest.db, 'funds', FUND)))));
ok('use counter is exactly 1', (await F.getDoc(F.doc(owner.db, 'fundInvites', t1))).data().uses === 1);

// removed user cannot reuse the same link (usedBy blocks them)
await F.updateDoc(F.doc(owner.db, 'funds', FUND), { members: (await members()).filter((m) => m !== guest.uid) });
ok('same person cannot use the same link twice', await fails(join(guest, t1)));

await join(guest2, t1);
ok('second person uses the last remaining use', (await members()).includes(guest2.uid));
await F.updateDoc(F.doc(owner.db, 'funds', FUND), { members: (await members()).filter((m) => m !== guest2.uid) });
const g3 = await client('user10@test.dev');
ok('exhausted link is refused', await fails(join(g3, t1)));

const t2 = await mk(owner);
await F.updateDoc(F.doc(owner.db, 'fundInvites', t2), { revoked: true });
ok('revoked link is refused', await fails(join(g3, t2)));
ok('outsider cannot revoke', await fails(F.updateDoc(F.doc(guest.db, 'fundInvites', t2), { revoked: false })));

const t3 = await mk(owner, { expiresAt: F.Timestamp.fromMillis(Date.now() + 1500) });
await new Promise((r) => setTimeout(r, 2500));
ok('expired link is refused', await fails(join(g3, t3)));

const t4 = await mk(owner, { maxUses: 5 });
ok('joiner cannot raise maxUses', await fails(F.updateDoc(F.doc(g3.db, 'fundInvites', t4), { maxUses: 999 })));
ok('joiner cannot un-revoke / edit fund id', await fails(F.updateDoc(F.doc(g3.db, 'fundInvites', t4), { fundId: 'fund-2' })));
// a link for another fund must not open fund-1
const other = tok();
await F.setDoc(F.doc(owner.db, 'fundInvites', other), { fundId: 'fund-2', fundName: 'x', createdBy: owner.uid, createdByName: 'B', expiresAt: F.Timestamp.fromMillis(Date.now() + 1e6), maxUses: 3, uses: 0, usedBy: [], revoked: false, createdAt: F.serverTimestamp() });
ok('a link for fund-2 cannot join fund-1', await fails(join(g3, other)));
ok('no stray member added', !(await members()).includes(g3.uid));

console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
