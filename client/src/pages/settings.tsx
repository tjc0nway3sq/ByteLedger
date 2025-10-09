import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Wallet, 
  DollarSign, 
  Receipt, 
  Database, 
  Plus, 
  Trash2, 
  Download,
  Upload,
  AlertTriangle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useSettings, useUpdateSettings, useClearAllData, useExportSnapshot } from "@/hooks/use-settings";
import { useTransactions } from "@/hooks/use-transactions";

export default function Settings() {
  const { toast } = useToast();
  const { data: settings } = useSettings();
  const updateSettings = useUpdateSettings();
  const clearData = useClearAllData();
  const exportSnap = useExportSnapshot();
  const { data: transactions = [] } = useTransactions();

  const [newAddress, setNewAddress] = useState("");
  const [annualExempt, setAnnualExempt] = useState("3000");
  const [priceProvider, setPriceProvider] = useState("coingecko");

  useEffect(() => {
    if (settings) {
      setAnnualExempt(settings.annualExemptAmount.toString());
      setPriceProvider(settings.priceProvider);
    }
  }, [settings]);

  const walletAddresses = settings?.walletAddresses || [];

  const addAddress = async () => {
    if (!newAddress) return;

    if (!/^0x[a-fA-F0-9]{40}$/.test(newAddress)) {
      toast({
        title: "Invalid Address",
        description: "Please enter a valid Ethereum address",
        variant: "destructive",
      });
      return;
    }

    await updateSettings.mutateAsync({
      walletAddresses: [...walletAddresses, newAddress]
    });

    setNewAddress("");
    toast({
      title: "Address Added",
      description: "Wallet address added successfully",
    });
  };

  const removeAddress = async (index: number) => {
    await updateSettings.mutateAsync({
      walletAddresses: walletAddresses.filter((_, i) => i !== index)
    });
  };

  const handleExportSnapshot = async () => {
    try {
      await exportSnap.mutateAsync();
      toast({
        title: "Snapshot Exported",
        description: "Complete data backup downloaded successfully",
      });
    } catch (error: any) {
      toast({
        title: "Export Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleImportSnapshot = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = async (e: Event) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        const text = await file.text();
        const data = JSON.parse(text);

        // TODO: Implement snapshot import
        toast({
          title: "Import Not Available",
          description: "Snapshot import will be available in a future update",
        });
      } catch (error: any) {
        toast({
          title: "Import Failed",
          description: error.message,
          variant: "destructive",
        });
      }
    };
    input.click();
  };

  const handleClearData = async () => {
    if (confirm("Are you sure you want to clear all data? This cannot be undone.")) {
      await clearData.mutateAsync();
      toast({
        title: "Data Cleared",
        description: "All local data has been removed",
        variant: "destructive",
      });
    }
  };

  const handleSaveTaxSettings = async () => {
    await updateSettings.mutateAsync({
      annualExemptAmount: parseFloat(annualExempt),
    });
    toast({
      title: "Settings Saved",
      description: "Tax settings updated successfully",
    });
  };

  const handleSavePriceProvider = async () => {
    await updateSettings.mutateAsync({
      priceProvider: priceProvider as 'coingecko' | 'cryptocompare',
    });
    toast({
      title: "Settings Saved",
      description: "Price provider updated successfully",
    });
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-serif text-4xl font-bold small-caps mb-2">Settings</h1>
          <p className="text-muted-foreground">
            Configure your wallet addresses, price providers, and tax settings
          </p>
        </div>

        {/* Settings Tabs */}
        <Tabs defaultValue="wallets" className="space-y-6">
          <TabsList className="grid w-full max-w-2xl grid-cols-4">
            <TabsTrigger value="wallets" className="gap-2" data-testid="tab-wallets">
              <Wallet className="w-4 h-4" />
              Wallets
            </TabsTrigger>
            <TabsTrigger value="pricing" className="gap-2" data-testid="tab-pricing">
              <DollarSign className="w-4 h-4" />
              Pricing
            </TabsTrigger>
            <TabsTrigger value="tax" className="gap-2" data-testid="tab-tax">
              <Receipt className="w-4 h-4" />
              Tax
            </TabsTrigger>
            <TabsTrigger value="data" className="gap-2" data-testid="tab-data">
              <Database className="w-4 h-4" />
              Data
            </TabsTrigger>
          </TabsList>

          {/* Wallets Tab */}
          <TabsContent value="wallets">
            <Card className="p-6">
              <h3 className="font-serif text-xl font-semibold small-caps mb-4">
                Wallet Addresses
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                Add all your Ethereum wallet addresses. These are used for self-transfer detection
                and are stored only in your browser.
              </p>

              <div className="space-y-4">
                {/* Add Address Input */}
                <div className="flex gap-3">
                  <div className="flex-1">
                    <Input
                      placeholder="0x..."
                      value={newAddress}
                      onChange={(e) => setNewAddress(e.target.value)}
                      className="font-mono"
                      data-testid="input-new-wallet-address"
                    />
                  </div>
                  <Button onClick={addAddress} className="gap-2" data-testid="button-add-wallet">
                    <Plus className="w-4 h-4" />
                    Add Address
                  </Button>
                </div>

                {/* Address List */}
                <div className="space-y-2">
                  {walletAddresses.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Wallet className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>No wallet addresses added yet</p>
                    </div>
                  ) : (
                    walletAddresses.map((address, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                        data-testid={`wallet-address-${index}`}
                      >
                        <span className="font-mono text-sm">{address}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeAddress(index)}
                          data-testid={`button-remove-wallet-${index}`}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* Pricing Tab */}
          <TabsContent value="pricing">
            <Card className="p-6">
              <h3 className="font-serif text-xl font-semibold small-caps mb-4">
                Price Providers
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                Configure historical price data sources for GBP conversions
              </p>

              <div className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="price-provider">Default Provider</Label>
                  <Select value={priceProvider} onValueChange={setPriceProvider}>
                    <SelectTrigger id="price-provider" data-testid="select-price-provider">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="coingecko">CoinGecko (Free, no key required)</SelectItem>
                      <SelectItem value="cryptocompare">CryptoCompare (Requires API key)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {priceProvider === "cryptocompare" && (
                  <div className="space-y-2">
                    <Label htmlFor="api-key">CryptoCompare API Key (Optional)</Label>
                    <Input
                      id="api-key"
                      type="password"
                      placeholder="Enter your API key"
                      data-testid="input-api-key"
                    />
                    <p className="text-xs text-muted-foreground">
                      Get your free API key from cryptocompare.com
                    </p>
                  </div>
                )}

                <div className="pt-4 border-t border-border">
                  <h4 className="font-medium mb-3 text-sm small-caps">Price Cache</h4>
                  <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                    <div>
                      <p className="text-sm font-medium">Cached Prices</p>
                      <p className="text-sm text-muted-foreground">Historical price data stored locally</p>
                    </div>
                    <Badge variant="outline">0 entries</Badge>
                  </div>
                </div>
              </div>
              <Button onClick={handleSavePriceProvider} className="mt-4">
                Save Price Settings
              </Button>
            </Card>
          </TabsContent>

          {/* Tax Tab */}
          <TabsContent value="tax">
            <Card className="p-6">
              <h3 className="font-serif text-xl font-semibold small-caps mb-4">
                Tax Configuration
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                Set your annual exempt amount and CGT rates for reference
              </p>

              <div className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="calculation-method">Calculation Method</Label>
                  <Select 
                    value={settings?.calculationMethod || 'hmrc'} 
                    onValueChange={(value) => updateSettings.mutate({ calculationMethod: value as 'fifo' | 'hmrc' })}
                  >
                    <SelectTrigger id="calculation-method" data-testid="select-calculation-method">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hmrc">HMRC Compliant (Same-day/30-day/Section 104)</SelectItem>
                      <SelectItem value="fifo">Simple FIFO (First-In-First-Out)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    HMRC method implements UK tax rules: same-day matching, bed-and-breakfast (30-day), and Section 104 pooling
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="annual-exempt">Annual Exempt Amount (GBP)</Label>
                  <Input
                    id="annual-exempt"
                    type="number"
                    value={annualExempt}
                    onChange={(e) => setAnnualExempt(e.target.value)}
                    data-testid="input-annual-exempt"
                    className="font-mono"
                  />
                  <p className="text-xs text-muted-foreground">
                    UK 2024/25: £3,000 (£6,000 for 2023/24)
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="basic-rate">Basic Rate CGT (%)</Label>
                    <Input
                      id="basic-rate"
                      type="number"
                      defaultValue="10"
                      data-testid="input-basic-rate"
                      className="font-mono"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="higher-rate">Higher Rate CGT (%)</Label>
                    <Input
                      id="higher-rate"
                      type="number"
                      defaultValue="20"
                      data-testid="input-higher-rate"
                      className="font-mono"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-border">
                  <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
                    <AlertTriangle className="w-5 h-5 text-muted-foreground mt-0.5" />
                    <div className="text-sm text-muted-foreground">
                      <p className="font-medium mb-1">For Reference Only</p>
                      <p className="text-xs leading-relaxed">
                        ByteLedger calculates capital gains but does not compute your tax liability.
                        These rates are shown for informational purposes. Consult a tax professional.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <Button onClick={handleSaveTaxSettings} className="mt-4">
                Save Tax Settings
              </Button>
            </Card>
          </TabsContent>

          {/* Data Tab */}
          <TabsContent value="data">
            <Card className="p-6">
              <h3 className="font-serif text-xl font-semibold small-caps mb-4">
                Data Management
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                Backup, restore, or clear your local data
              </p>

              <div className="space-y-4">
                {/* Export Snapshot */}
                <div className="flex items-center justify-between p-4 border border-border rounded-lg hover-elevate">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Download className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">Export Data Snapshot</p>
                      <p className="text-sm text-muted-foreground">
                        Download complete backup (JSON)
                      </p>
                    </div>
                  </div>
                  <Button onClick={handleExportSnapshot} variant="outline" data-testid="button-export-snapshot">
                    Export
                  </Button>
                </div>

                {/* Import Snapshot */}
                <div className="flex items-center justify-between p-4 border border-border rounded-lg hover-elevate">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Upload className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">Import Data Snapshot</p>
                      <p className="text-sm text-muted-foreground">
                        Restore from backup file
                      </p>
                    </div>
                  </div>
                  <Button onClick={handleImportSnapshot} variant="outline" data-testid="button-import-snapshot">
                    Import
                  </Button>
                </div>

                {/* Clear All Data */}
                <div className="flex items-center justify-between p-4 border border-destructive/20 bg-destructive/5 rounded-lg">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center">
                      <Trash2 className="w-5 h-5 text-destructive" />
                    </div>
                    <div>
                      <p className="font-medium">Clear All Data</p>
                      <p className="text-sm text-muted-foreground">
                        Permanently delete all local data
                      </p>
                    </div>
                  </div>
                  <Button onClick={handleClearData} variant="destructive" data-testid="button-clear-data">
                    Clear Data
                  </Button>
                </div>

                {/* Storage Info */}
                <div className="pt-4 border-t border-border">
                  <h4 className="font-medium mb-3 text-sm small-caps">Storage Usage</h4>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 bg-muted/50 rounded-lg text-center">
                      <p className="text-2xl font-mono font-semibold tabular-nums">{transactions.length}</p>
                      <p className="text-xs text-muted-foreground mt-1">Transactions</p>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg text-center">
                      <p className="text-2xl font-mono font-semibold tabular-nums">{walletAddresses.length}</p>
                      <p className="text-xs text-muted-foreground mt-1">Wallets</p>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg text-center">
                      <p className="text-2xl font-mono font-semibold tabular-nums">—</p>
                      <p className="text-xs text-muted-foreground mt-1">Local DB</p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}