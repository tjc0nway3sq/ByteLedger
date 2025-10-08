import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Upload, Wallet, FileText, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useImportWallet, useImportCSV, useImportSources, useClassifyTransactions } from "@/hooks/use-transactions";
import { useSettings } from "@/hooks/use-settings";

export default function Import() {
  const [walletAddress, setWalletAddress] = useState("");
  const { toast } = useToast();

  const { data: settings } = useSettings();
  const importWallet = useImportWallet();
  const importCSV = useImportCSV();
  const classifyTxs = useClassifyTransactions();
  const { data: importSources = [] } = useImportSources();

  const handleMetaMaskConnect = async () => {
    // Check if MetaMask is installed
    if (typeof window.ethereum === 'undefined') {
      toast({
        title: "MetaMask Not Found",
        description: "Please install MetaMask extension to connect your wallet",
        variant: "destructive",
      });
      return;
    }

    try {
      // Request account access
      const accounts = await window.ethereum.request({ 
        method: 'eth_requestAccounts' 
      });
      
      const address = accounts[0];
      
      if (!address) {
        throw new Error("No account selected");
      }

      // Set the wallet address in the input
      setWalletAddress(address);
      
      // Automatically trigger import
      const result = await importWallet.mutateAsync(address);

      // Auto-classify with user addresses
      if (settings?.walletAddresses) {
        await classifyTxs.mutateAsync([...settings.walletAddresses, address]);
      }

      toast({
        title: "MetaMask Connected",
        description: `Successfully imported ${result.transactionCount} transactions from ${address.slice(0, 6)}...${address.slice(-4)}`,
      });
    } catch (error: any) {
      if (error.code === 4001) {
        // User rejected the request
        toast({
          title: "Connection Rejected",
          description: "You rejected the MetaMask connection request",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Connection Failed",
          description: error.message || "Failed to connect to MetaMask",
          variant: "destructive",
        });
      }
    }
  };

  const handleWalletImport = async () => {
    if (!walletAddress) {
      toast({
        title: "Address Required",
        description: "Please enter an Ethereum wallet address",
        variant: "destructive",
      });
      return;
    }

    try {
      const result = await importWallet.mutateAsync(walletAddress);

      // Auto-classify with user addresses
      if (settings?.walletAddresses) {
        await classifyTxs.mutateAsync([...settings.walletAddresses, walletAddress]);
      }

      toast({
        title: "Import Complete",
        description: `Successfully imported ${result.transactionCount} transactions from Etherscan`,
      });
      setWalletAddress("");
    } catch (error: any) {
      toast({
        title: "Import Failed",
        description: error.message || "Failed to import transactions",
        variant: "destructive",
      });
    }
  };

  const handleCSVUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const result = await importCSV.mutateAsync(file);

      // Auto-classify if we have user addresses
      if (settings?.walletAddresses && settings.walletAddresses.length > 0) {
        await classifyTxs.mutateAsync(settings.walletAddresses);
      }

      toast({
        title: "CSV Imported",
        description: `Successfully imported ${result.transactionCount} transactions from ${file.name}`,
      });
    } catch (error: any) {
      toast({
        title: "Import Failed",
        description: error.message || "Failed to parse CSV",
        variant: "destructive",
      });
    }
  };

  const isImporting = importWallet.isPending || importCSV.isPending;

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-serif text-4xl font-bold small-caps mb-2">Import Transactions</h1>
          <p className="text-muted-foreground">
            Import your Ethereum transactions from Etherscan or upload a CSV file
          </p>
        </div>

        {/* Import Tabs */}
        <Tabs defaultValue="wallet" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="wallet" className="gap-2" data-testid="tab-wallet">
              <Wallet className="w-4 h-4" />
              Wallet Address
            </TabsTrigger>
            <TabsTrigger value="csv" className="gap-2" data-testid="tab-csv">
              <FileText className="w-4 h-4" />
              CSV Upload
            </TabsTrigger>
          </TabsList>

          {/* Wallet Import Tab */}
          <TabsContent value="wallet" className="mt-6">
            <Card className="p-8">
              <div className="space-y-6">
                <div>
                  <h3 className="font-serif text-xl font-semibold small-caps mb-4">
                    Import from Etherscan
                  </h3>
                  <p className="text-sm text-muted-foreground mb-6">
                    Enter your Ethereum wallet address to automatically fetch all transactions,
                    internal transfers, and ERC-20 token movements from Etherscan.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="wallet-address">Ethereum Address</Label>
                    <Input
                      id="wallet-address"
                      placeholder="0x..."
                      value={walletAddress}
                      onChange={(e) => setWalletAddress(e.target.value)}
                      data-testid="input-wallet-address"
                      className="font-mono"
                    />
                  </div>

                  <div className="flex gap-3">
                    <Button
                      onClick={handleWalletImport}
                      disabled={isImporting}
                      className="gap-2"
                      data-testid="button-import-wallet"
                    >
                      {importWallet.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Importing...
                        </>
                      ) : (
                        <>
                          <Wallet className="w-4 h-4" />
                          Import from Etherscan
                        </>
                      )}
                    </Button>

                    <Button
                      variant="outline"
                      onClick={handleMetaMaskConnect}
                      disabled={isImporting}
                      data-testid="button-connect-metamask"
                    >
                      Connect MetaMask
                    </Button>
                  </div>
                </div>

                <div className="pt-4 border-t border-border">
                  <p className="text-xs text-muted-foreground">
                    This will fetch: Normal transactions, Internal transactions, and ERC-20 transfers.
                    Your address is only used for the API request and is stored locally.
                  </p>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* CSV Import Tab */}
          <TabsContent value="csv" className="mt-6">
            <Card className="p-8">
              <div className="space-y-6">
                <div>
                  <h3 className="font-serif text-xl font-semibold small-caps mb-4">
                    Upload CSV File
                  </h3>
                  <p className="text-sm text-muted-foreground mb-6">
                    Upload transaction data from Etherscan CSV exports or other sources.
                    We'll auto-detect the format or help you map the fields.
                  </p>
                </div>

                <div className="border-2 border-dashed border-border rounded-lg p-12 text-center hover-elevate">
                  <input
                    type="file"
                    id="csv-upload"
                    accept=".csv"
                    onChange={handleCSVUpload}
                    className="hidden"
                    data-testid="input-csv-file"
                  />
                  <label
                    htmlFor="csv-upload"
                    className="cursor-pointer flex flex-col items-center gap-4"
                  >
                    <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                      <Upload className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium mb-1">
                        {isImporting ? "Uploading..." : "Click to upload or drag and drop"}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        CSV files only (max 50MB)
                      </p>
                    </div>
                  </label>
                </div>

                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Supported formats:</h4>
                  <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                    <li>Etherscan transaction exports (auto-detected)</li>
                    <li>Etherscan ERC-20 token transfer exports</li>
                    <li>ByteLedger CSV exports (perfect round-trip)</li>
                    <li>Generic CSV (we'll help you map the fields)</li>
                  </ul>
                </div>
              </div>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Import History */}
        <Card className="mt-8 p-6">
          <h3 className="font-serif text-lg font-semibold small-caps mb-4">Import History</h3>
          {importSources.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No imports yet. Start by importing from a wallet or uploading a CSV.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {importSources.map((source) => (
                <div key={source.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      {source.type === 'etherscan' ? (
                        <Wallet className="w-5 h-5 text-primary" />
                      ) : (
                        <FileText className="w-5 h-5 text-primary" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-sm">
                        {source.type === 'etherscan' ? source.walletAddress : source.fileName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(source.importedAt * 1000).toLocaleString('en-GB')} · {source.transactionCount} transactions
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}