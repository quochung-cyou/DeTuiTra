import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNavigate, useLocation } from "react-router-dom";
import { FcGoogle } from "react-icons/fc";
import { Separator } from "@/components/ui/separator";

export function LoginForm() {
  const { login, loginWithEmail, registerWithEmail, isAuthLoading } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  
  const from = (location.state as { from?: string } | null)?.from || "/dashboard";

  const handleGoogleLogin = async () => {
    try {
      await login();
      navigate(from, { replace: true });
    } catch { /* ignore */ }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isRegister) {
        await registerWithEmail(email, password);
      } else {
        await loginWithEmail(email, password);
      }
      navigate(from, { replace: true });
    } catch { /* ignore */ }
  };

  return (
    <div className="w-full">
      <h2 className="text-[28px] font-semibold leading-tight short:text-xl">{isRegister ? "Tạo tài khoản" : "Chào mừng trở lại"}</h2>
      <p className="mt-1.5 text-muted-foreground short:mt-0.5 short:text-sm">
        {isRegister ? "Chỉ mất vài giây để bắt đầu chia tiền cùng nhóm." : "Đăng nhập để xem các quỹ của bạn."}
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-3 short:mt-3 short:space-y-2">
        <Input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="Email"
          aria-label="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={isAuthLoading}
        />
        <Input
          id="password"
          type="password"
          autoComplete={isRegister ? "new-password" : "current-password"}
          placeholder="Mật khẩu"
          aria-label="Mật khẩu"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          disabled={isAuthLoading}
        />
        <Button type="submit" size="lg" className="mt-2 w-full" disabled={isAuthLoading}>
          {isAuthLoading ? (isRegister ? "Đang đăng ký..." : "Đang đăng nhập...") : isRegister ? "Đăng ký" : "Đăng nhập"}
        </Button>
      </form>

      <div className="my-6 short:my-3 flex items-center gap-3 text-xs text-muted-foreground">
        <Separator className="flex-1" />
        <span>hoặc</span>
        <Separator className="flex-1" />
      </div>

      <Button onClick={handleGoogleLogin} size="lg" variant="outline" className="w-full gap-3 text-base font-medium" disabled={isAuthLoading}>
        <FcGoogle className="!h-5 !w-5" />
        Tiếp tục với Google
      </Button>

      <button
        type="button"
        className="press mt-6 short:mt-3 w-full text-center text-[15px] text-muted-foreground"
        onClick={() => setIsRegister(!isRegister)}
        disabled={isAuthLoading}
      >
        {isRegister ? "Đã có tài khoản? " : "Chưa có tài khoản? "}
        <span className="font-medium text-primary">{isRegister ? "Đăng nhập" : "Đăng ký"}</span>
      </button>
    </div>
  );
}
