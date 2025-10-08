import { Link, useLocation } from "wouter";
import { Calculator, FileText, Settings as SettingsIcon, Upload, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Import", href: "/import", icon: Upload },
  { name: "Ledger", href: "/ledger", icon: FileText },
  { name: "Calculator", href: "/calculator", icon: Calculator },
  { name: "Reports", href: "/reports", icon: BarChart3 },
  { name: "Settings", href: "/settings", icon: SettingsIcon },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-50 border-b border-border bg-card shadow-sm">
        <div className="mx-auto px-8 py-3">
          <div className="flex items-center justify-between">
            <Link href="/">
              <a className="flex items-center gap-3 hover-elevate rounded-lg px-3 py-2 -ml-3">
                <Calculator className="w-7 h-7 text-primary" />
                <h1 className="font-serif text-xl font-bold small-caps">ByteLedger</h1>
              </a>
            </Link>

            <nav className="flex items-center gap-2">
              {navigation.map((item) => {
                const isActive = location === item.href;
                return (
                  <Link key={item.name} href={item.href}>
                    <Button
                      variant={isActive ? "secondary" : "ghost"}
                      size="sm"
                      className={cn(
                        "gap-2",
                        isActive && "bg-secondary"
                      )}
                      data-testid={`nav-${item.name.toLowerCase()}`}
                    >
                      <item.icon className="w-4 h-4" />
                      {item.name}
                    </Button>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {children}
      </main>
    </div>
  );
}
