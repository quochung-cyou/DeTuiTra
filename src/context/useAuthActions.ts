import { toast } from "sonner";
import {
  loginWithGoogle, loginWithEmail as loginWithEmailService, registerWithEmail as registerWithEmailService, logoutUser,
} from "@/firebase/auth";

interface Deps {
  setIsAuthLoading: (v: boolean) => void;
  onLoggedOut: () => void;
}

/** Wraps `fn` with the shared loading flag, a success toast and an error toast (errors are re-thrown for the form). */
const guarded = <A extends unknown[], R>(
  deps: Deps, fallback: string, fn: (...a: A) => Promise<R>, onOk: (r: R) => void,
) => async (...args: A): Promise<void> => {
  try {
    deps.setIsAuthLoading(true);
    onOk(await fn(...args));
  } catch (error) {
    toast.error(error instanceof Error ? error.message : fallback);
    throw error;
  } finally {
    deps.setIsAuthLoading(false);
  }
};

export function makeAuthActions(deps: Deps) {
  return {
    // popup flow returns a result; the mobile redirect flow navigates away and is handled on return
    login: guarded(deps, "Đăng nhập thất bại", loginWithGoogle, (r) => { if (r) toast.success("Đăng nhập thành công!", { duration: 3000 }); }),
    loginWithEmail: guarded(deps, "Đăng nhập thất bại", loginWithEmailService, () => toast.success("Đăng nhập thành công!", { duration: 1000 })),
    registerWithEmail: guarded(deps, "Đăng ký thất bại", registerWithEmailService, () => toast.success("Đăng ký tài khoản thành công!")),
    logout: guarded(deps, "Đăng xuất thất bại", logoutUser, () => { deps.onLoggedOut(); toast.info("Đã đăng xuất"); }),
  };
}
