import { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ExternalLink, Loader2, LogOut, ShieldAlert } from "lucide-react";
import { useAuth, type User } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Seo } from "@/components/Seo";
import { homePathFor } from "@/lib/roles";

type Tab = { label: string; to: string; active: boolean; badge?: number };

/** Shell for the sales portal and customer-service desk; only the allowed roles get in */
export function PortalLayout({
  title, allow, tabs, children,
}: { title: string; allow: (user: User) => boolean; tabs?: Tab[]; children: ReactNode }) {
  const { user, loading, logout } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }
  if (!user) {
    return <Navigate to="/signin" replace state={{ from: location.pathname + location.search }} />;
  }
  if (!allow(user)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
        <Seo title={title} noindex />
        <ShieldAlert className="h-10 w-10 text-primary" />
        <h1 className="text-xl font-bold">You don’t have access to this page</h1>
        <p className="max-w-sm text-sm text-muted-foreground">Signed in as {user.email}. Ask the main admin if you need access.</p>
        <Button asChild><Link to={homePathFor(user)}>Go to my page</Link></Button>
      </div>
    );
  }

  return (
    <div data-area="admin" className="flex min-h-screen flex-col bg-muted/30">
      <Seo title={title} noindex />
      <header className="sticky top-0 z-30 border-b border-border bg-card">
        <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-4 py-3">
          <Link to="/" className="shrink-0"><img src="/eontechnology-logo.png" alt="Eon Technology" className="h-8 w-auto" /></Link>
          <div className="min-w-0">
            <p className="truncate text-base font-bold leading-tight">{title}</p>
            <p className="truncate text-xs text-muted-foreground">{user.name || user.email}</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link to="/"><ExternalLink className="mr-1.5 h-4 w-4" />Website</Link>
            </Button>
            <Button variant="outline" size="sm" onClick={() => logout()}><LogOut className="mr-1.5 h-4 w-4" />Sign out</Button>
          </div>
        </div>
        {tabs && (
          <nav className="mx-auto flex max-w-[1400px] gap-1 px-4">
            {tabs.map((tab) => (
              <Link key={tab.to} to={tab.to}
                className={`relative -mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors ${
                  tab.active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
                }`}>
                {tab.label}
                {!!tab.badge && <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">{tab.badge}</span>}
              </Link>
            ))}
          </nav>
        )}
      </header>
      <main className="mx-auto w-full max-w-[1400px] flex-1 p-4">{children}</main>
    </div>
  );
}
