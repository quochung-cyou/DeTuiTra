import { createContext, useState, useContext, ReactNode, useEffect, useCallback, useMemo, useRef } from "react";
import { Fund, Transaction, User } from "@/types";
import { toast } from "sonner";
import { 
  loginWithGoogle, 
  loginWithEmail as loginWithEmailService, 
  registerWithEmail as registerWithEmailService,
  logoutUser, 
  onAuthStateChange,
  handleRedirectResult
} from "@/firebase/auth";
import { User as FirebaseUser } from "firebase/auth";
import {
  createFund as createFirebaseFund,
  getUserFunds,
  subscribeUserFunds,
  getFundById,
  updateFund as updateFirebaseFund,
  deleteFund as deleteFundService
} from "@/firebase/fundService";
import {
  createTransactionOptimistic,
  getFundTransactions,
  subscribeFundTransactions,
  deleteTransaction
} from "@/firebase/transactionService";
import {
  findUserByEmail as findUserByEmailFirestore,
  getUsersByIds as getFirestoreUsersByIds,
  syncUserWithFirestore,
  addUserToFundByEmail
} from "@/firebase/userService";
import { calculateTransactionSplits } from "@/utils/transactionUtils";

interface AppContextType {
  currentUser: User | null;
  funds: Fund[];
  transactions: Transaction[];
  selectedFund: Fund | null;
  login: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setSelectedFund: (fund: Fund | null) => void;
  createFund: (fund: Omit<Fund, "id" | "createdAt" | "createdBy">) => Promise<Fund | undefined>;
  updateFund: (fundId: string, fundData: Partial<Omit<Fund, "id" | "createdAt" | "createdBy">>) => Promise<boolean>;
  createTransaction: (transaction: Omit<Transaction, "id" | "createdAt">) => Promise<Transaction | undefined>;
  deleteTransaction: (transactionId: string) => Promise<boolean>;
  getUserById: (id: string) => User;
  loadUsers: (userIds: string[]) => Promise<void>;
  users: Record<string, User>;
  findUserByEmail: (email: string) => Promise<User | null>;
  addMemberByEmail: (fundId: string, email: string) => Promise<boolean>;
  calculateBalances: (fundId: string) => { userId: string; amount: number }[];
  refreshCurrentUser: () => Promise<void>;
  isAuthLoading: boolean;
  authInitialized: boolean;
  isLoading: boolean;
  hasInitiallyLoaded: boolean;
  /** false from selecting a fund until its first transactions snapshot arrives (cache or server) */
  transactionsLoaded: boolean;
  loadUserFunds: (userId: string) => Promise<void>;
  loadFundTransactions: (fundId: string) => Promise<void>;
  deleteFund: (fundId: string) => Promise<boolean>;
  getFundById: (fundId: string) => Promise<Fund | null>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [funds, setFunds] = useState<Fund[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedFund, setSelectedFund] = useState<Fund | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true); // Start as true
  const [authInitialized, setAuthInitialized] = useState<boolean>(false); // Track if auth has been checked
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [users, setUsers] = useState<Record<string, User>>({});
  const [hasInitiallyLoaded, setHasInitiallyLoaded] = useState<boolean>(false);
  const [transactionsLoaded, setTransactionsLoaded] = useState<boolean>(false);
  // Latest-value refs let callbacks keep a stable identity (no effect loops / needless re-renders)
  const usersRef = useRef(users);
  usersRef.current = users;
  const currentUserIdRef = useRef<string | undefined>(undefined);
  currentUserIdRef.current = currentUser?.id;
  const fundsUnsubRef = useRef<(() => void) | null>(null);
  const extraFundIds = useRef<Set<string>>(new Set());

  // Convert Firebase user to our User type
  const convertFirebaseUser = (firebaseUser: FirebaseUser): User => {
    return {
      id: firebaseUser.uid,
      displayName: firebaseUser.displayName || "User",
      email: firebaseUser.email || "",
      photoURL: firebaseUser.photoURL || "",
    };
  };

  // Real Firebase login with Google
  const login = async () => {
    try {
      setIsAuthLoading(true);
      const result = await loginWithGoogle();
      // Success toast only shows for popup flow (desktop)
      // For redirect flow (mobile), the page navigates away and auth state is handled on return
      if (result) {
        toast.success("Đăng nhập thành công!", {
          duration: 3000,
        });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Đăng nhập thất bại";
      toast.error(errorMessage);
      throw error;
    } finally {
      setIsAuthLoading(false);
    }
  };

  // Real Firebase login with email
  const loginWithEmail = async (email: string, password: string) => {
    try {
      setIsAuthLoading(true);
      await loginWithEmailService(email, password);
      toast.success("Đăng nhập thành công!", {
        duration: 1000,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Đăng nhập thất bại";
      toast.error(errorMessage);
      throw error;
    } finally {
      setIsAuthLoading(false);
    }
  };

  // Real Firebase registration with email
  const registerWithEmail = async (email: string, password: string) => {
    try {
      setIsAuthLoading(true);
      await registerWithEmailService(email, password);
      toast.success("Đăng ký tài khoản thành công!");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Đăng ký thất bại";
      toast.error(errorMessage);
      throw error;
    } finally {
      setIsAuthLoading(false);
    }
  };

  // Real Firebase logout
  const logout = async () => {
    try {
      setIsAuthLoading(true);
      await logoutUser();
      setSelectedFund(null);
      toast.info("Đã đăng xuất");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Đăng xuất thất bại";
      toast.error(errorMessage);
      throw error;
    } finally {
      setIsAuthLoading(false);
    }
  };

  // Load multiple users by IDs using the centralized batch function (stable identity; does not touch the global isLoading flag)
  const loadUsers = useCallback(async (userIds: string[]) => {
    if (!userIds || userIds.length === 0) return;

    const uniqueIds = [...new Set(userIds)].filter(id =>
      id &&
      id !== currentUserIdRef.current && // Current user is already available
      !usersRef.current[id] // Not already loaded
    );
    if (uniqueIds.length === 0) return;

    try {
      const usersMap = await getFirestoreUsersByIds(uniqueIds);
      setUsers(prev => {
        const newUsers = { ...prev };
        usersMap.forEach((user, userId) => { newUsers[userId] = user; });
        return newUsers;
      });
    } catch (error) {
      console.error('AppContext: Error loading users:', error);
    }
  }, []);

  // Get user by ID - synchronous, uses preloaded data
  const getUserById = useCallback((id: string): User => {
    // Handle null/undefined IDs
    if (!id) {
      return {
        id: 'unknown',
        displayName: 'Unknown User',
        email: '',
        photoURL: '',
        bankAccount: undefined
      };
    }
    
    // If the current user matches the ID, return the current user
    // This ensures the most up-to-date data including bankAccount
    if (currentUser && currentUser.id === id) {
      return currentUser;
    }
    
    // Return from loaded users or placeholder
    if (users[id]) {
      return users[id];
    }
    
    // Return placeholder for unloaded users
    const idStr = String(id);
    const shortId = idStr.substring(0, 4);
    return {
      id,
      displayName: `User ${shortId}`,
      email: '',
      photoURL: '',
      bankAccount: undefined
    };
  }, [currentUser, users]);

  // Refresh current user data from Firestore (uses batch getUsersByIds)
  const refreshCurrentUser = async () => {
    if (!currentUser?.id) return;
    
    try {
      // Use the batch function for consistency
      const refreshedUsers = await getFirestoreUsersByIds([currentUser.id]);
      const updatedUser = refreshedUsers.get(currentUser.id);
      
      if (updatedUser) {
        setCurrentUser(updatedUser);
        localStorage.setItem('currentUser', JSON.stringify(updatedUser));
        console.log('Current user refreshed successfully');
      }
    } catch (error) {
      console.error('Error refreshing current user:', error);
    }
  };

  // Find a user by email using Firebase
  const findUserByEmail = async (email: string) => {
    if (!email) return null;
    
    try {
      // Using the imported function from userService
      return await findUserByEmailFirestore(email);
    } catch (error) {
      console.error('Error finding user by email:', error);
      toast.error('Không thể tìm kiếm người dùng');
      return null;
    }
  };
  
  // Add a user to a fund by email
  const addMemberByEmail = async (fundId: string, email: string): Promise<boolean> => {
    if (!fundId || !email) return false;
    
    try {
      setIsLoading(true);
      const result = await addUserToFundByEmail(fundId, email);
      
      if (result) {
        // Reload fund data to get updated member list
        if (currentUser) {
          await loadUserFunds(currentUser.id);
        }
        toast.success('Thành viên đã được thêm vào quỹ');
      } else {
        toast.error('Không tìm thấy người dùng với email này');
      }
      
      return result;
    } catch (error) {
      console.error('Error adding member by email:', error);
      toast.error('Không thể thêm thành viên');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Load user's funds from Firebase
  const loadUserFunds = useCallback(async (userId: string) => {
    if (!userId) return;
    
    try {
      setIsLoading(true);
      const userFunds = await getUserFunds(userId);
      
      // Prevent duplicates by using a Map with fund IDs as keys
      const uniqueFundsMap = new Map();
      
      setFunds(prev => {
        // Merge with what we already have (keeps funds added via getFundById)
        prev.forEach(fund => uniqueFundsMap.set(fund.id, fund));
        userFunds.forEach(fund => uniqueFundsMap.set(fund.id, fund));
        return Array.from(uniqueFundsMap.values());
      });
      setHasInitiallyLoaded(true); // Mark initial load as complete
    } catch (error) {
      console.error('Error loading funds:', error);
      toast.error('Không thể tải danh sách quỹ');
      setHasInitiallyLoaded(true); // Mark as loaded even on error to prevent infinite loading
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Realtime funds subscription: cache-first on relaunch, deltas afterwards
  const fundsUserRef = useRef<string | null>(null);
  const restoredUserRef = useRef<User | null>(null);
  const startFundsSubscription = (userId: string) => {
    if (fundsUserRef.current === userId && fundsUnsubRef.current) return; // already subscribed for this user
    fundsUserRef.current = userId;
    fundsUnsubRef.current?.();
    fundsUnsubRef.current = subscribeUserFunds(
      userId,
      (list) => {
        setFunds(prev => {
          const ids = new Set(list.map(f => f.id));
          const extras = prev.filter(f => !ids.has(f.id) && extraFundIds.current.has(f.id));
          return extras.length ? [...list, ...extras] : list;
        });
        setHasInitiallyLoaded(true);
      },
      (error) => {
        console.error('Error subscribing to funds:', error);
        toast.error('Không thể tải danh sách quỹ');
        setHasInitiallyLoaded(true);
      }
    );
  };

  // Load transactions for a specific fund
  const loadFundTransactions = async (fundId: string) => {
    if (!fundId) return;
    
    try {
      setIsLoading(true);
      const fundTransactions = await getFundTransactions(fundId);
      
      if (fundTransactions.length === 0) {
        console.log('No transactions found for fund');
        setTransactions([]);
        return;
      }
      
      // Ensure all transactions have a date field and valid properties
      const processedTransactions = fundTransactions.map(transaction => {
        // Ensure we have valid data
        const validTransaction = {
          ...transaction,
          id: transaction.id || 'unknown',
          fundId: transaction.fundId || fundId,
          description: transaction.description || 'Giao dịch',
          amount: typeof transaction.amount === 'number' ? transaction.amount : 0,
          paidBy: transaction.paidBy || '',
          splits: Array.isArray(transaction.splits) ? transaction.splits : [],
          createdAt: transaction.createdAt || Date.now(),
          date: transaction.date || transaction.createdAt || Date.now(),
        };
        return validTransaction;
      });
      
      // Sort by date in descending order
      const sortedTransactions = processedTransactions.sort((a, b) => {
        const dateA = a.date || a.createdAt;
        const dateB = b.date || b.createdAt;
        return dateB - dateA;
      });
      
      setTransactions(sortedTransactions);
    } catch (error) {
      console.error('Error loading transactions:', error);
      toast.error('Không thể tải danh sách giao dịch');
    } finally {
      setIsLoading(false);
    }
  };

  // Create a new fund using Firebase
  const createFund = async (fund: Omit<Fund, "id" | "createdAt" | "createdBy">) => {
    if (!currentUser) return;
    
    try {
      setIsLoading(true);
      const newFund = await createFirebaseFund(fund, currentUser.id);
      setFunds((prev) => [...prev, newFund]);
      setSelectedFund(newFund);
      toast.success("Đã tạo quỹ mới thành công!");
      return newFund;
    } catch (error) {
      console.error('Error creating fund:', error);
      const errorMessage = error instanceof Error ? error.message : "Không thể tạo quỹ mới";
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Delete a fund
  const deleteFund = async (fundId: string): Promise<boolean> => {
    if (!currentUser) return false;
    
    try {
      setIsLoading(true);
      await deleteFundService(fundId);
      
      // Update local state
      setFunds((prev) => prev.filter(f => f.id !== fundId));
      
      // If the deleted fund was selected, clear the selection
      if (selectedFund?.id === fundId) {
        setSelectedFund(null);
      }
      
      toast.success("Quỹ đã được xóa thành công!");
      return true;
    } catch (error) {
      console.error('Error deleting fund:', error);
      const errorMessage = error instanceof Error ? error.message : "Không thể xóa quỹ";
      toast.error(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Create a new transaction: optimistic UI, rolled back if the server rejects the write
  const createTransaction = async (transaction: Omit<Transaction, "id" | "createdAt">) => {
    try {
      // Add date field if not provided
      const transactionWithDate = {
        ...transaction,
        date: transaction.date || Date.now(),
        // Use the utility function to calculate the final splits
        splits: calculateTransactionSplits(transaction)
      };
      const { transaction: newTransaction, committed } = createTransactionOptimistic(transactionWithDate);

      // Show it right away (no waiting for the network)
      setTransactions((prev) => prev.some(t => t.id === newTransaction.id) ? prev : [...prev, newTransaction]);

      committed
        .then(() => toast.success("Đã thêm giao dịch mới thành công!"))
        .catch((error) => {
          console.error('Error creating transaction:', error);
          setTransactions((prev) => prev.filter(t => t.id !== newTransaction.id));
          toast.error(error instanceof Error ? error.message : "Không thể tạo giao dịch mới");
        });
      return newTransaction;
    } catch (error) {
      console.error('Error creating transaction:', error);
      const errorMessage = error instanceof Error ? error.message : "Không thể tạo giao dịch mới";
      toast.error(errorMessage);
    }
  };

  // Update an existing fund
  const updateFund = async (
    fundId: string,
    fundData: Partial<Omit<Fund, "id" | "createdAt" | "createdBy">>
  ): Promise<boolean> => {
    if (!currentUser) return false;
    
    try {
      setIsLoading(true);
      // Call Firebase service to update the fund
      await updateFirebaseFund(fundId, fundData);
      
      // Update local state
      setFunds((prev) => 
        prev.map((fund) => 
          fund.id === fundId ? { ...fund, ...fundData } : fund
        )
      );
      
      // If this was the selected fund, also update that reference
      if (selectedFund?.id === fundId) {
        setSelectedFund((prevFund) => 
          prevFund ? { ...prevFund, ...fundData } : prevFund
        );
      }
      
      return true;
    } catch (error) {
      console.error('Error updating fund:', error);
      const errorMessage = error instanceof Error ? error.message : "Không thể cập nhật quỹ";
      toast.error(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate balances for a fund
  const calculateBalances = (fundId: string) => {
    const fundTransactions = transactions.filter(
      (transaction) => transaction.fundId === fundId
    );
    
    const balances: Record<string, number> = {};
    
    for (const transaction of fundTransactions) {
      for (const split of transaction.splits) {
        if (!balances[split.userId]) {
          balances[split.userId] = 0;
        }
        balances[split.userId] += split.amount;
      }
    }
    
    return Object.entries(balances).map(([userId, amount]) => ({
      userId,
      amount,
    }));
  };

  // Check for cached auth state on initial load
  useEffect(() => {
    console.log('AppContext: Initializing authentication...');
    let hasRestoredFromCache = false;
    
    // Handle redirect result from mobile Google sign-in
    handleRedirectResult().then((result) => {
      if (result) {
        console.log('AppContext: Redirect sign-in completed');
      }
    }).catch((error) => {
      console.error('AppContext: Error handling redirect result:', error);
    });
    
    // Try to restore from localStorage to provide immediate UI feedback
    const cachedUser = localStorage.getItem('currentUser');
    if (cachedUser) {
      try {
        const parsedUser = JSON.parse(cachedUser);
        console.log('AppContext: Restored user from cache:', parsedUser.email);
        setCurrentUser(parsedUser);
        restoredUserRef.current = parsedUser;
        setIsAuthLoading(false); // Show UI immediately with cached data
        hasRestoredFromCache = true;
        
        // Funds stream in from the local cache first, then the server
        startFundsSubscription(parsedUser.id);
      } catch (e) {
        console.warn('AppContext: Invalid cached user data, removing cache');
        localStorage.removeItem('currentUser');
      }
    }

    // Listen for authentication state changes
    const unsubscribe = onAuthStateChange(async (firebaseUser) => {
      console.log('AppContext: Auth state changed:', firebaseUser ? 'authenticated' : 'not authenticated');
      setAuthInitialized(true); // Mark that Firebase has provided initial state
      
      if (firebaseUser) {
        // Start loading funds immediately, in parallel with the profile sync below (they were sequential before)
        startFundsSubscription(firebaseUser.uid);

        // A cached profile is already on screen (restored from localStorage): refresh it in the background.
        const restored = restoredUserRef.current;
        if (restored && restored.id === firebaseUser.uid) {
          setIsAuthLoading(false);
          syncUserWithFirestore(firebaseUser)
            .then((fresh) => {
              setCurrentUser((prev) => (prev && JSON.stringify(prev) === JSON.stringify(fresh) ? prev : fresh));
              localStorage.setItem('currentUser', JSON.stringify(fresh));
            })
            .catch((error) => console.warn('AppContext: Error verifying cached user:', error));
          return;
        }

        // Fresh sign-in: show the app NOW with what Firebase Auth already knows (name, email, photo) instead of
        // blocking on the Firestore profile round trips; the full profile (bank account...) upgrades it when it lands.
        const basicUser = convertFirebaseUser(firebaseUser);
        setCurrentUser((prev) => (prev && prev.id === basicUser.id ? prev : basicUser));
        setIsAuthLoading(false);
        try {
          const fullUser = await syncUserWithFirestore(firebaseUser);
          setCurrentUser(fullUser);
          localStorage.setItem('currentUser', JSON.stringify(fullUser)); // cache for instant relaunch
        } catch (error) {
          console.error('Error syncing user:', error);
          localStorage.setItem('currentUser', JSON.stringify(basicUser));
        }
      } else {
        console.log('AppContext: User signed out, clearing state');
        // User is signed out
        setCurrentUser(null);
        setFunds([]);
        setTransactions([]);
        setUsers({}); // Clear users cache
        fundsUnsubRef.current?.();
        fundsUnsubRef.current = null;
        fundsUserRef.current = null;
        setHasInitiallyLoaded(false); // Reset initial load state
        localStorage.removeItem('currentUser');
        setIsAuthLoading(false);
      }
    });

    // Set auth loading to false after a maximum timeout to prevent infinite loading
    const loadingTimeout = setTimeout(() => {
      if (!authInitialized) {
        console.warn('AppContext: Auth initialization timeout, proceeding with current state');
        setIsAuthLoading(false);
        setAuthInitialized(true);
      }
    }, 3000); // Increased to 3 seconds for better reliability

    // Cleanup subscription on unmount
    return () => {
      unsubscribe();
      fundsUnsubRef.current?.();
      clearTimeout(loadingTimeout);
    };
  }, []);
  
  // Transactions of the selected fund: one realtime subscription (initial load + deltas).
  // Replaces: two effects that both loaded on selection + a 30s interval re-downloading everything.
  const selectedFundId = selectedFund?.id;
  useEffect(() => {
    if (!selectedFundId) return;
    setTransactions(prev => prev.filter(t => t.fundId === selectedFundId));
    setTransactionsLoaded(false);
    return subscribeFundTransactions(
      selectedFundId,
      (list) => {
        setTransactionsLoaded(true);
        setTransactions(
          list
            .map(t => ({
              ...t,
              fundId: t.fundId || selectedFundId,
              paidBy: t.paidBy || '',
              createdAt: t.createdAt || Date.now(),
              date: t.date || t.createdAt || Date.now(),
            }))
            .sort((a, b) => (b.date || b.createdAt) - (a.date || a.createdAt))
        );
      },
      (error) => {
        setTransactionsLoaded(true);
        console.error('Error loading transactions:', error);
        toast.error('Không thể tải danh sách giao dịch');
      }
    );
  }, [selectedFundId]);

  // Delete a transaction
  const deleteTransactionById = async (transactionId: string): Promise<boolean> => {
    try {
      setIsLoading(true);
      // Call Firebase service to delete the transaction
      await deleteTransaction(transactionId);
      
      // Update local state
      setTransactions((prev) => prev.filter((transaction) => transaction.id !== transactionId));
      
      toast.success("Giao dịch đã được xóa thành công!");
      return true;
    } catch (error) {
      console.error('Error deleting transaction:', error);
      const errorMessage = error instanceof Error ? error.message : "Không thể xóa giao dịch";
      toast.error(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Function to get a specific fund by ID directly from Firebase
  const fetchFundById = async (fundId: string): Promise<Fund | null> => {
    try {
      setIsLoading(true);
      // Use the imported getFundById from fundService
      const fundData = await getFundById(fundId);
      
      // If we find the fund, add it to our local state if not already there
      if (fundData) {
        // Check if fund exists in our local state
        const existingFund = funds.find(f => f.id === fundId);
        
        if (!existingFund) {
          // Add to our local state if not already there
          extraFundIds.current.add(fundId);
          setFunds(prev => prev.some(f => f.id === fundId) ? prev : [...prev, fundData]);
        }
      }
      
      return fundData;
    } catch (error) {
      console.error('Error getting fund by ID:', error);
      toast.error('Không thể tải dữ liệu quỹ');
      return null;
    } finally {
      setIsLoading(false);
    }
  };
  
  // Functions are re-created every render; expose stable wrappers that always call the latest version,
  // so the context value only changes when real state changes (not on every provider render).
  const latest = useRef<any>({});
  latest.current = {
    login, loginWithEmail, registerWithEmail, logout, createFund, updateFund, createTransaction,
    deleteTransaction: deleteTransactionById, findUserByEmail, addMemberByEmail, refreshCurrentUser,
    deleteFund, loadFundTransactions, getFundById: fetchFundById,
  };
  const stable = useMemo(() => {
    const w = (k: string) => (...args: any[]) => latest.current[k](...args);
    return {
      login: w('login') as AppContextType['login'],
      loginWithEmail: w('loginWithEmail') as AppContextType['loginWithEmail'],
      registerWithEmail: w('registerWithEmail') as AppContextType['registerWithEmail'],
      logout: w('logout') as AppContextType['logout'],
      createFund: w('createFund') as AppContextType['createFund'],
      updateFund: w('updateFund') as AppContextType['updateFund'],
      createTransaction: w('createTransaction') as AppContextType['createTransaction'],
      deleteTransaction: w('deleteTransaction') as AppContextType['deleteTransaction'],
      findUserByEmail: w('findUserByEmail') as AppContextType['findUserByEmail'],
      addMemberByEmail: w('addMemberByEmail') as AppContextType['addMemberByEmail'],
      refreshCurrentUser: w('refreshCurrentUser') as AppContextType['refreshCurrentUser'],
      deleteFund: w('deleteFund') as AppContextType['deleteFund'],
      loadFundTransactions: w('loadFundTransactions') as AppContextType['loadFundTransactions'],
      getFundById: w('getFundById') as AppContextType['getFundById'],
    };
  }, []);

  const calculateBalancesMemo = useCallback(calculateBalances, [transactions]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = useMemo<AppContextType>(() => ({
    currentUser,
    funds,
    transactions,
    selectedFund,
    setSelectedFund,
    getUserById,
    loadUsers,
    users,
    calculateBalances: calculateBalancesMemo,
    isAuthLoading,
    authInitialized,
    isLoading,
    hasInitiallyLoaded,
    transactionsLoaded,
    loadUserFunds,
    ...stable,
  }), [currentUser, funds, transactions, selectedFund, getUserById, loadUsers, users, calculateBalancesMemo,
       isAuthLoading, authInitialized, isLoading, hasInitiallyLoaded, transactionsLoaded, loadUserFunds, stable]);

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
};
