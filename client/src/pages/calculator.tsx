import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Calculator as CalculatorIcon, 
  TrendingUp, 
  TrendingDown, 
  PoundSterling,
  ChevronRight,
  Info,
  Loader2
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useCalculateGains, useTaxYearSummaries } from "@/hooks/use-transactions";
import { useToast } from "@/hooks/use-toast";

export default function Calculator() {
  const { toast } = useToast();
  const calculateGains = useCalculateGains();
  const { data: taxYearSummaries = [], isLoading } = useTaxYearSummaries();

  const handleCalculate = async () => {
    try {
      await calculateGains.mutateAsync();
      toast({
        title: "Calculation Complete",
        description: "Capital gains calculated successfully",
      });
    } catch (error: any) {
      toast({
        title: "Calculation Failed",
        description: error.message || "Failed to calculate gains",
        variant: "destructive",
      });
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-serif text-4xl font-bold small-caps mb-2">Capital Gains Calculator</h1>
          <p className="text-muted-foreground">
            FIFO-based capital gains calculation grouped by UK tax years
          </p>
        </div>

        {/* Calculate Button */}
        <Card className="p-6 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif text-lg font-semibold small-caps mb-2">
                Run Calculation
              </h3>
              <p className="text-sm text-muted-foreground">
                Calculate capital gains using FIFO methodology for all imported transactions
              </p>
            </div>
            <Button 
              size="lg" 
              className="gap-2" 
              onClick={handleCalculate}
              disabled={calculateGains.isPending}
              data-testid="button-calculate-gains"
            >
              {calculateGains.isPending ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Calculating...
                </>
              ) : (
                <>
                  <CalculatorIcon className="w-5 h-5" />
                  Calculate Gains
                </>
              )}
            </Button>
          </div>
        </Card>

        {/* Tax Year Results */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : taxYearSummaries.length > 0 ? (
          <div className="space-y-6">
            {taxYearSummaries.map((taxYear) => (
              <Card key={taxYear.taxYear} className="p-6">
                {/* Tax Year Header */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-serif text-2xl font-bold small-caps">
                      Tax Year {taxYear.taxYear}
                    </h2>
                    <Badge variant="outline" className="font-mono">
                      {new Date(taxYear.startDate).toLocaleDateString('en-GB')} - {new Date(taxYear.endDate).toLocaleDateString('en-GB')}
                    </Badge>
                  </div>

                  {/* Summary Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    <div className="bg-muted/50 rounded-lg p-4">
                      <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">
                        <PoundSterling className="w-4 h-4" />
                        <span className="small-caps">Proceeds</span>
                      </div>
                      <p className="font-mono text-2xl font-semibold tabular-nums">
                        {formatCurrency(taxYear.totalProceedsGBP)}
                      </p>
                    </div>

                    <div className="bg-muted/50 rounded-lg p-4">
                      <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">
                        <PoundSterling className="w-4 h-4" />
                        <span className="small-caps">Costs</span>
                      </div>
                      <p className="font-mono text-2xl font-semibold tabular-nums">
                        {formatCurrency(taxYear.totalAllowableCostsGBP)}
                      </p>
                    </div>

                    <div className="bg-chart-2/10 rounded-lg p-4 border border-chart-2/20">
                      <div className="flex items-center gap-2 text-chart-2 text-sm mb-2">
                        <TrendingUp className="w-4 h-4" />
                        <span className="small-caps">Gains</span>
                      </div>
                      <p className="font-mono text-2xl font-semibold tabular-nums text-chart-2">
                        {formatCurrency(taxYear.totalGainsGBP)}
                      </p>
                    </div>

                    <div className="bg-destructive/10 rounded-lg p-4 border border-destructive/20">
                      <div className="flex items-center gap-2 text-destructive text-sm mb-2">
                        <TrendingDown className="w-4 h-4" />
                        <span className="small-caps">Losses</span>
                      </div>
                      <p className="font-mono text-2xl font-semibold tabular-nums text-destructive">
                        {formatCurrency(taxYear.totalLossesGBP)}
                      </p>
                    </div>

                    <div className={`rounded-lg p-4 border ${
                      taxYear.netGainLossGBP >= 0 
                        ? 'bg-chart-2/10 border-chart-2/20' 
                        : 'bg-destructive/10 border-destructive/20'
                    }`}>
                      <div className={`flex items-center gap-2 text-sm mb-2 ${
                        taxYear.netGainLossGBP >= 0 ? 'text-chart-2' : 'text-destructive'
                      }`}>
                        <Info className="w-4 h-4" />
                        <span className="small-caps font-semibold">Net</span>
                      </div>
                      <p className={`font-mono text-2xl font-bold tabular-nums ${
                        taxYear.netGainLossGBP >= 0 ? 'text-chart-2' : 'text-destructive'
                      }`}>
                        {formatCurrency(taxYear.netGainLossGBP)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Asset Breakdown */}
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="assets" className="border-t border-border">
                    <AccordionTrigger className="hover:no-underline py-4" data-testid="button-toggle-asset-breakdown">
                      <div className="flex items-center gap-2">
                        <span className="font-serif font-semibold small-caps">Asset Breakdown</span>
                        <Badge variant="outline">{taxYear.assetSummaries.length} assets</Badge>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-3 pt-2">
                        {taxYear.assetSummaries.map((asset) => (
                          <div key={asset.assetSymbol} className="bg-muted/30 rounded-lg p-4">
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="font-semibold">{asset.assetSymbol}</h4>
                              <Badge variant="secondary" className="font-mono">
                                {asset.disposalCount} disposals
                              </Badge>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
                              <div>
                                <p className="text-muted-foreground text-xs mb-1 small-caps">Proceeds</p>
                                <p className="font-mono tabular-nums font-medium">{formatCurrency(asset.proceedsGBP)}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground text-xs mb-1 small-caps">Costs</p>
                                <p className="font-mono tabular-nums font-medium">{formatCurrency(asset.allowableCostsGBP)}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground text-xs mb-1 small-caps">Gains</p>
                                <p className="font-mono tabular-nums font-medium text-chart-2">{formatCurrency(asset.gainsGBP)}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground text-xs mb-1 small-caps">Losses</p>
                                <p className="font-mono tabular-nums font-medium text-destructive">{formatCurrency(asset.lossesGBP)}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground text-xs mb-1 small-caps">Net</p>
                                <p className={`font-mono tabular-nums font-semibold ${
                                  asset.netGBP >= 0 ? 'text-chart-2' : 'text-destructive'
                                }`}>
                                  {formatCurrency(asset.netGBP)}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-12">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
                <CalculatorIcon className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="font-serif text-lg font-semibold small-caps mb-2">No Calculations Yet</h3>
              <p className="text-muted-foreground mb-6">
                Import and classify your transactions, then run the calculator to see your capital gains
              </p>
              <Button variant="outline" className="gap-2" onClick={() => window.location.href = '/import'}>
                Go to Import
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
