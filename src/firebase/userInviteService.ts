import { doc, getDoc, updateDoc, serverTimestamp, arrayUnion, deleteDoc, setDoc } from 'firebase/firestore';
import { db, auth } from './config';
import { findUserByEmail } from './userService';

/**
 * Add a user to a fund by email
 * @param fundId Fund ID
 * @param email Email of the user to add
 * @returns True if successful, false if user not found
 */
export const addUserToFundByEmail = async (fundId: string, email: string): Promise<boolean> => {
  try {
    if (!fundId || !email) {
      throw new Error('Cần có mã quỹ và email');
    }
    
    // Security check: Ensure current user is authenticated
    const currentAuthUser = auth.currentUser;
    if (!currentAuthUser) {
      console.warn('Security warning: User must be authenticated to add members');
      return false;
    }
    
    // Find user by email
    const user = await findUserByEmail(email);
    
    if (!user) {
      // If user doesn't exist in our system yet, we could implement an invitation system here
      // For now, just return false
      return false;
    }
    
    try {
      // Get fund reference
      const fundRef = doc(db, 'funds', fundId);
      const fundDoc = await getDoc(fundRef);
      
      if (!fundDoc.exists()) {
        throw new Error('Không tìm thấy quỹ');
      }
      
      const fundData = fundDoc.data();
      const members = fundData.members || [];
      
      // Security check: Ensure current user is a member of the fund
      if (!members.includes(currentAuthUser.uid)) {
        console.warn('Security warning: Current user is not a member of this fund');
        return false;
      }
      
      // Check if user is already a member
      if (members.includes(user.id)) {
        return true; // Already a member, consider it success
      }
      
      // Add user to fund members
      await updateDoc(fundRef, {
        members: [...members, user.id],
        updatedAt: serverTimestamp()
      });
      
      return true;
    } catch (permissionError) {
      console.warn('Permission error when adding user to fund:', permissionError);
      return false;
    }
  } catch (error) {
    console.error('Error adding user to fund by email:', error);
    return false; // Return false instead of throwing to prevent app crashes
  }
};




const inviteRef = (email: string) => doc(db, 'invites', email.trim().toLowerCase());

/**
 * Remember an invitation for someone who has no account yet. When they sign in with this email,
 * `acceptPendingInvites` adds them to the fund automatically.
 */
export const inviteEmailToFund = async (fundId: string, email: string): Promise<void> => {
  const me = auth.currentUser;
  if (!me) throw new Error('Chưa đăng nhập');
  await setDoc(
    inviteRef(email),
    { email: email.trim().toLowerCase(), fundIds: arrayUnion(fundId), invitedBy: me.uid, updatedAt: serverTimestamp() },
    { merge: true },
  );
};

/** On sign-in: join every fund I was invited to by email, then clear the invitation. Never throws. */
export const acceptPendingInvites = async (uid: string, email: string | null): Promise<string[]> => {
  if (!email) return [];
  try {
    const ref = inviteRef(email);
    const snap = await getDoc(ref);
    if (!snap.exists()) return [];
    const joined: string[] = [];
    for (const fundId of (snap.data().fundIds as string[]) ?? []) {
      const fundRef = doc(db, 'funds', fundId);
      // funds are readable by members only, so just try the update: the rules accept it only for a real, not-yet-joined invite
      try {
        await updateDoc(fundRef, { members: arrayUnion(uid), updatedAt: serverTimestamp() });
        joined.push(fundId);
      } catch { /* already a member, or the fund is gone */ }
    }
    await deleteDoc(ref);
    return joined;
  } catch (error) {
    console.warn('acceptPendingInvites:', error);
    return [];
  }
};
