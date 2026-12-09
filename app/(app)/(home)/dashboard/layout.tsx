// app/(app)/(home)/dashboard/layout.tsx
import SidebarDashboard from "./sidebar-dashboard";
import { NavbarDashBoard } from "./navbar-dashboard";

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="flex flex-col md:flex-row h-screen w-full overflow-hidden bg-paper gap-[10px] p-[10px]">
            <div className="w-full md:w-1/5 md:min-w-56 rounded-2xl overflow-hidden shadow-xl shrink-0">
                <SidebarDashboard />
            </div>
            <div className="flex flex-col flex-1 min-h-0 overflow-hidden rounded-2xl shadow-xl bg-paper-2">
                <NavbarDashBoard />
                <main className="flex-1 overflow-auto p-6">
                    {children}   
                </main>
            </div>
        </div>
    );
}