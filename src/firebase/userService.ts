import { db, auth } from './config';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  serverTimestamp,
  documentId} from 'firebase/firestore';
import { User } from '@/types';
import { User as FirebaseUser } from 'firebase/auth';

// Collection references
const USERS_COLLECTION = 'users';
const usersRef = collection(db, USERS_COLLECTION);

// Cache for user data to minimize Firestore reads
const userCache = new Map<string, { user: User; timestamp: number }>();

// Cache expiration time (30 minutes)
const CACHE_EXPIRATION = 30 * 60 * 1000;

/**
 * Find a user by email
 * @param email Email to search for
 * @returns User object if found, null otherwise
 */
export const findUserByEmail = async (email: string): Promise<User | null> => {
  try {
    if (!email) return null;
    
    // Security check: Ensure current user is authenticated
    const currentAuthUser = auth.currentUser;
    if (!currentAuthUser) {
      console.warn('Security warning: User must be authenticated to search for users');
      return null;
    }
    
    // Normalize email by converting to lowercase
    const normalizedEmail = email.toLowerCase().trim();
    
    try {
      // Query users collection
      const q = query(usersRef, where('email', '==', normalizedEmail));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        return null;
      }
      
      // Return the first matching user
      const userDoc = querySnapshot.docs[0];
      const userData = userDoc.data();
      
      const user = {
        id: userDoc.id,
        displayName: userData.displayName || 'Unknown User',
        email: userData.email,
        photoURL: userData.photoURL || '',
      };
      
      // Update cache
      userCache.set(user.id, {
        user,
        timestamp: Date.now()
      });
      
      return user;
    } catch (permissionError) {
      console.warn('Permission error when finding user by email:', permissionError);
      
      // If the current user's email matches the search, return the current user
      // This is a fallback when security rules prevent querying other users
      if (currentAuthUser.email?.toLowerCase() === normalizedEmail) {
        return {
          id: currentAuthUser.uid,
          displayName: currentAuthUser.displayName || 'User',
          email: currentAuthUser.email,
          photoURL: currentAuthUser.photoURL || '',
        };
      }
      
      return null;
    }
  } catch (error) {
    console.error('Error finding user by email:', error);
    return null; // Return null instead of throwing to prevent app crashes
  }
};

/**
 * Batch fetch multiple users by their IDs
 * @param userIds Array of user IDs to fetch
 * @returns Map of userId -> User object
 */
export const getUsersByIds = async (userIds: string[]): Promise<Map<string, User>> => {
  const result = new Map<string, User>();
  const uncachedUserIds: string[] = [];
  
  // Check cache first
  for (const userId of userIds) {
    if (!userId) continue;
    
    const cachedData = userCache.get(userId);
    if (cachedData && (Date.now() - cachedData.timestamp) < CACHE_EXPIRATION) {
      result.set(userId, cachedData.user);
    } else {
      uncachedUserIds.push(userId);
    }
  }
  
  // If all users are cached, return early
  if (uncachedUserIds.length === 0) {
    return result;
  }
  
  try {
    // Fetch uncached users from Firestore in batches
    // Firestore has a limit of 10 docs per batch, but we can do multiple queries
    // Firestore allows up to 30 values in an "in" filter: one request per 30 users instead of one getDoc each
    const batchSize = 30;
    const batches: string[][] = [];
    for (let i = 0; i < uncachedUserIds.length; i += batchSize) {
      batches.push(uncachedUserIds.slice(i, i + batchSize));
    }

    const batchResults = await Promise.all(
      batches.map(async (batch) => {
        const snap = await getDocs(query(collection(db, USERS_COLLECTION), where(documentId(), 'in', batch)));
        return snap.docs.map((d) => ({ userId: d.id, doc: d }));
      })
    );
    const allResults = batchResults.flat();

    // Process results
    for (const { userId, doc: userDoc } of allResults) {
      {
        const userData = userDoc.data();
        const user: User = {
          id: userId,
          displayName: userData.displayName || 'Unknown User',
          email: userData.email,
          photoURL: userData.photoURL || '',
          bankAccount: userData.bankAccount || undefined,
        };
        
        // Update cache
        userCache.set(userId, {
          user,
          timestamp: Date.now()
        });
        
        result.set(userId, user);
      }
    }
    
    return result;
  } catch (error) {
    console.error('Error batch fetching users:', error);
    // Return whatever we have from cache
    return result;
  }
};

/**
 * Get a user by ID
 * @param userId User ID
 * @returns User object if found, null otherwise
 */
/**
 * Get a single user by ID (uses the batch getUsersByIds function internally)
 * @param userId User ID
 * @returns User data or null if not found
 */
export const getUserById = async (userId: string): Promise<User | null> => {
  if (!userId) return null;
  
  try {
    // Use the batch function for consistency
    const usersMap = await getUsersByIds([userId]);
    return usersMap.get(userId) || null;
  } catch (error) {
    console.error('Error getting user by ID:', error);
    throw error;
  }
};

/**
 * Create or update a user record in Firestore
 * @param user User data
 * @returns The created/updated user
 */
export const saveUser = async (user: User): Promise<User> => {
  try {
    if (!user || !user.id) {
      throw new Error('Dữ liệu người dùng không hợp lệ');
    }
    
    // Security check: Only allow saving the current user's data
    const currentAuthUser = auth.currentUser;
    if (!currentAuthUser || currentAuthUser.uid !== user.id) {
      console.warn('Security warning: Attempting to save data for a user other than the current user');
      // Return the user without saving to avoid permission errors
      return user;
    }
    
    const userRef = doc(db, USERS_COLLECTION, user.id);
    
    try {
      // Check if user exists
      const userDoc = await getDoc(userRef);
      
      if (userDoc.exists()) {
        // Update existing user, but preserve certain fields
        const existingData = userDoc.data();
        
        await updateDoc(userRef, {
          // Update basic profile info
          displayName: user.displayName || existingData.displayName,
          email: user.email || existingData.email,
          photoURL: user.photoURL || existingData.photoURL,
          // Add timestamp
          updatedAt: serverTimestamp(),
        });
      } else {
        // Create new user
        await setDoc(userRef, {
          ...user,
          // Add additional fields for new users
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          lastLoginAt: serverTimestamp(),
        });
      }
    } catch (permissionError) {
      console.warn('Permission error when saving user data. This may be due to security rules:', permissionError);
      // Continue without throwing, as we still want to return the user object
    }
    
    // Update cache regardless of Firestore success
    userCache.set(user.id, {
      user,
      timestamp: Date.now()
    });
    
    return user;
  } catch (error) {
    console.error('Error saving user:', error);
    // Return the user object even if there was an error to prevent app crashes
    return user;
  }
};

/**
 * Get the current authenticated user from Firestore
 * If the user doesn't exist in Firestore yet, create a record
 * @returns Current user or null if not authenticated
 */
/**
 * Sync a Firebase Auth user with Firestore
 * This should be called when a user signs in
 * @param firebaseUser Firebase Auth user
 * @returns Synced user from Firestore
 */
/**
 * Sync a Firebase Auth user with Firestore data (uses batch getUsersByIds internally)
 * @param firebaseUser Firebase Auth user
 * @returns Complete user data including bankAccount
 */
export const syncUserWithFirestore = async (firebaseUser: FirebaseUser): Promise<User> => {
  try {
    if (!firebaseUser) {
      throw new Error('Chưa đăng nhập');
    }
    
    // First, try to get the complete user data using batch function
    const usersMap = await getUsersByIds([firebaseUser.uid]);
    const existingUser = usersMap.get(firebaseUser.uid);
    
    if (existingUser) {
      // User exists in Firestore - update with latest Firebase Auth data if needed
      const shouldUpdate = 
        firebaseUser.displayName !== existingUser.displayName ||
        firebaseUser.email !== existingUser.email ||
        firebaseUser.photoURL !== existingUser.photoURL;
      
      if (shouldUpdate) {
        const updatedUser: User = {
          ...existingUser,
          displayName: firebaseUser.displayName || existingUser.displayName,
          email: firebaseUser.email || existingUser.email,
          photoURL: firebaseUser.photoURL || existingUser.photoURL,
        };
        
        await saveUser(updatedUser);
        return updatedUser;
      } else {
        // Update login timestamp without affecting user data (fire-and-forget: nothing depends on it)
        updateDoc(doc(db, USERS_COLLECTION, firebaseUser.uid), {
          lastLoginAt: serverTimestamp(),
        }).catch((err) => console.warn('Could not update lastLoginAt timestamp:', err));
        
        return existingUser;
      }
    }
    
    // User doesn't exist in Firestore - create new user
    const newUser: User = {
      id: firebaseUser.uid,
      displayName: firebaseUser.displayName || 'User',
      email: firebaseUser.email || '',
      photoURL: firebaseUser.photoURL || '',
    };
    
    await saveUser(newUser);
    return newUser;
  } catch (error) {
    console.error('Error syncing user with Firestore:', error);
    // If we can't sync, still return a user object based on Firebase Auth
    if (firebaseUser) {
      return {
        id: firebaseUser.uid,
        displayName: firebaseUser.displayName || 'User',
        email: firebaseUser.email || '',
        photoURL: firebaseUser.photoURL || '',
      };
    }
    throw error;
  }
};
