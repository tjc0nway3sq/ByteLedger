import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import AppLayout from "@/components/app-layout";
import Landing from "@/pages/landing";
import Import from "@/pages/import";
import Ledger from "@/pages/ledger";
import Calculator from "@/pages/calculator";
import Reports from "@/pages/reports";
import Settings from "@/pages/settings";
import NotFound from "@/pages/not-found";
import Docs from "@/pages/docs";

function Router() {
  return (
    <Switch>
      {/* Landing page without layout */}
      <Route path="/" component={Landing} />

      {/* App pages with layout */}
      <Route path="/import">
        <AppLayout>
          <Import />
        </AppLayout>
      </Route>
      <Route path="/ledger">
        <AppLayout>
          <Ledger />
        </AppLayout>
      </Route>
      <Route path="/calculator">
        <AppLayout>
          <Calculator />
        </AppLayout>
      </Route>
      <Route path="/reports">
        <AppLayout>
          <Reports />
        </AppLayout>
      </Route>
      <Route path="/settings">
        <AppLayout>
          <Settings />
        </AppLayout>
      </Route>
      <Route path="/docs">
        <AppLayout>
          <Docs />
        </AppLayout>
      </Route>

      {/* 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;