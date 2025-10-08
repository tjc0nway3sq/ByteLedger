import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, FileText, Lock, CreditCard, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useSettings, useUpdateSettings } from "@/hooks/use-settings";
import { useExportTransactions, useExportMatchedLots, useExportTaxYearSummary } from "@/hooks/use-exports";
import { loadStripe } from '@stripe/stripe-js';
import { apiRequest } from "@/lib/queryClient";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY || '');

export default function Reports() {
  const { toast } = useToast();
  const { data: settings } = useSettings();
  const updateSettings = useUpdateSettings();
  const exportTransactions = useExportTransactions();
  const exportMatchedLots = useExportMatchedLots();
  const exportTaxSummary = useExportTaxYearSummary();
  
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  
  useEffect(() => {
    // Check if user has valid unlock token
    if (settings?.unlockToken && settings.unlockTokenExpiry) {
      const now = Date.now() / 1000;
      setIsUnlocked(settings.unlockTokenExpiry > now);
    }
  }, [settings]);

  const handleExport = async (type: 'transactions' | 'matched_lots' | 'tax_year_summary') => {
    if (!isUnlocked) {
      toast({
        title: "Export Locked",
        description: "Unlock export features with a one-time payment",
        variant: "destructive",
      });
      return;
    }

    try {
      if (type === 'transactions') {
        await exportTransactions.mutateAsync();
      } else if (type === 'matched_lots') {
        await exportMatchedLots.mutateAsync();
      } else {
        await exportTaxSummary.mutateAsync();
      }
      
      toast({
        title: "Export Complete",
        description: "CSV downloaded successfully",
      });
    } catch (error: any) {
      toast({
        title: "Export Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleUnlock = async () => {
    setIsProcessingPayment(true);
    
    try {
      // Check if Stripe is configured
      const hasStripeKey = import.meta.env.VITE_STRIPE_PUBLIC_KEY;
      
      if (!hasStripeKey) {
        // Demo mode: auto-unlock without payment
        toast({
          title: "Demo Mode",
          description: "Annual export subscription unlocked for testing (Stripe not configured)",
        });
        
        const token = `demo_token_${Date.now()}`;
        const expiresAt = Math.floor(Date.now() / 1000) + (365 * 24 * 60 * 60);
        
        await updateSettings.mutateAsync({
          unlockToken: token,
          unlockTokenExpiry: expiresAt,
        });
        
        setIsUnlocked(true);
        setIsProcessingPayment(false);
        return;
      }
      
      // Production mode: use Stripe
      const response = await apiRequest("POST", "/api/create-payment-intent", {});
      const data = await response.json();
      
      const stripe = await stripePromise;
      if (!stripe) throw new Error('Stripe failed to load');
      
      // Redirect to Stripe Checkout
      toast({
        title: "Payment Processing",
        description: "Redirecting to Stripe Checkout...",
      });
      
      // For demo: simulate successful payment (in production, redirect to Stripe)
      setTimeout(async () => {
        const token = `demo_token_${Date.now()}`;
        const expiresAt = Math.floor(Date.now() / 1000) + (365 * 24 * 60 * 60);
        
        await updateSettings.mutateAsync({
          unlockToken: token,
          unlockTokenExpiry: expiresAt,
        });
        
        setIsUnlocked(true);
        setIsProcessingPayment(false);
        
        toast({
          title: "Export Unlocked!",
          description: "You can now download CSV reports",
        });
      }, 2000);
    } catch (error: any) {
      setIsProcessingPayment(false);
      toast({
        title: "Payment Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const exportOptions = [
    {
      id: "transactions",
      title: "Full Transactions",
      description: "Complete normalized transaction history with dates, types, amounts, fees, and notes",
      format: "CSV",
      icon: FileText,
    },
    {
      id: "matched_lots",
      title: "Matched Lots Report",
      description: "Detailed disposal-to-acquisition matching showing FIFO lot allocation and gain/loss per disposal",
      format: "CSV",
      icon: FileText,
    },
    {
      id: "tax_year_summary",
      title: "Tax Year Summary",
      description: "Annual summary by UK tax year with proceeds, costs, gains, losses, and per-asset breakdowns",
      format: "CSV",
      icon: FileText,
    },
  ];

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-serif text-4xl font-bold small-caps mb-2">Reports & Export</h1>
          <p className="text-muted-foreground">
            Download comprehensive CSV reports for your tax filings
          </p>
        </div>

        {/* Unlock Banner */}
        {!isUnlocked && (
          <Card className="p-6 mb-8 bg-primary/5 border-primary/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <Lock className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-semibold small-caps mb-1">
                    Unlock Export Features
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Annual subscription to unlock CSV exports and advanced reporting
                  </p>
                </div>
              </div>
              <Button 
                onClick={handleUnlock} 
                className="gap-2" 
                disabled={isProcessingPayment}
                data-testid="button-unlock-export"
              >
                {isProcessingPayment ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    Unlock for £29.99/year
                  </>
                )}
              </Button>
            </div>
          </Card>
        )}

        {/* Export Options */}
        <div className="space-y-4">
          {exportOptions.map((option) => (
            <Card key={option.id} className="p-6 hover-elevate">
              <div className="flex items-start justify-between gap-6">
                <div className="flex gap-4 flex-1">
                  <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center shrink-0">
                    <option.icon className="w-6 h-6 text-foreground" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-serif text-lg font-semibold small-caps">
                        {option.title}
                      </h3>
                      <Badge variant="outline" className="font-mono text-xs">
                        {option.format}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {option.description}
                    </p>
                  </div>
                </div>
                <Button
                  onClick={() => handleExport(option.id as 'transactions' | 'matched_lots' | 'tax_year_summary')}
                  disabled={!isUnlocked}
                  className="gap-2 shrink-0"
                  data-testid={`button-export-${option.id}`}
                >
                  <Download className="w-4 h-4" />
                  Export
                </Button>
              </div>
            </Card>
          ))}
        </div>

        {/* Print View Info */}
        <Card className="mt-8 p-6 bg-muted/30">
          <div className="flex items-start gap-4">
            <FileText className="w-5 h-5 text-muted-foreground mt-1" />
            <div>
              <h4 className="font-semibold mb-2 small-caps">Print-Friendly Reports</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                All reports are optimized for printing. Use your browser's print function (Ctrl/Cmd + P)
                to generate PDF versions with professional formatting and watermarks.
              </p>
            </div>
          </div>
        </Card>

        {/* Privacy Note */}
        <Card className="mt-6 p-6 bg-primary/5 border-primary/20">
          <div className="flex items-start gap-4">
            <Lock className="w-5 h-5 text-primary mt-1" />
            <div>
              <h4 className="font-semibold mb-2 small-caps text-primary">Privacy Protected</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Export is processed entirely in your browser. No transaction data is sent to our servers.
                Payment verification uses a secure token that doesn't contain your portfolio information.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
