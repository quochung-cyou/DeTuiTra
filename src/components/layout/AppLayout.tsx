
import { SidebarProvider } from "@/components/ui/sidebar";
import { useApp } from "@/context/AppContext";
import { AppSidebar } from "./AppSidebar";
import { AppNavbar } from "./AppNavbar";
import { MobileNav } from "./MobileNav";
import { Outlet } from "react-router-dom";

export function AppLayout() {
  const { currentUser } = useApp();
  
  // No need to check for currentUser here anymore
  // Protected routes handle this logic now

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full flex-col">
        <AppNavbar />
        <div className="flex flex-1 w-full overflow-hidden">
          <AppSidebar />
          <main className="flex-1 overflow-hidden pb-16 md:pb-0">
            <div className="h-full overflow-y-auto p-4 md:p-6">
              <Outlet />
            </div>
          </main>
        </div>
        <MobileNav />
      </div>
    </SidebarProvider>
  );
}
