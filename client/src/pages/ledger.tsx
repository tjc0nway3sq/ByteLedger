import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Filter, ExternalLink, Edit, ChevronDown } from "lucide-react";
import { useTransactions } from "@/hooks/use-transactions";
import type { NormalizedTransaction } from "@shared/schema";

export default function Ledger() {
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  
  const { data: allTransactions = [], isLoading } = useTransactions();
  
  // Filter transactions
  const filteredTransactions = allTransactions.filter(tx => {
    const matchesSearch = !searchQuery || 
      tx.txHash.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.assetSymbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.from.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.to.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesType = typeFilter === 'all' || tx.classification === typeFilter;
    
    return matchesSearch && matchesType;
  });

  const getTypeColor = (type?: string) => {
    switch (type) {
      case "buy": return "bg-chart-2/10 text-chart-2 border-chart-2/20";
      case "sell": return "bg-destructive/10 text-destructive border-destructive/20";
      case "swap": return "bg-chart-3/10 text-chart-3 border-chart-3/20";
      case "transfer": return "bg-muted text-muted-foreground border-border";
      case "income": return "bg-primary/10 text-primary border-primary/20";
      default: return "bg-muted text-muted-foreground border-border";
    }
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      <div className="flex-1 overflow-hidden p-8">
        <div className="h-full max-w-7xl mx-auto flex flex-col">
          {/* Header */}
          <div className="mb-6">
            <h1 className="font-serif text-4xl font-bold small-caps mb-2">Transaction Ledger</h1>
            <p className="text-muted-foreground">
              View and classify all your imported transactions
            </p>
          </div>

          {/* Filters and Search */}
          <Card className="p-4 mb-4">
            <div className="flex gap-4 items-center flex-wrap">
              <div className="flex-1 min-w-[200px] relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by hash, address, or asset..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-transactions"
                />
              </div>

              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-[180px]" data-testid="select-type-filter">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="buy">Buy</SelectItem>
                  <SelectItem value="sell">Sell</SelectItem>
                  <SelectItem value="swap">Swap</SelectItem>
                  <SelectItem value="transfer">Transfer</SelectItem>
                  <SelectItem value="income">Income</SelectItem>
                </SelectContent>
              </Select>

              <Button 
                variant="outline" 
                size="sm" 
                data-testid="button-export-csv"
                onClick={async () => {
                  const Papa = await import('papaparse');
                  const csv = Papa.unparse(filteredTransactions.map(tx => ({
                    date: new Date(tx.timestamp * 1000).toISOString(),
                    type: tx.classification || 'unknown',
                    asset: tx.assetSymbol,
                    amount: tx.amount,
                    direction: tx.direction,
                    from: tx.from,
                    to: tx.to,
                    fee_eth: tx.gasFeeEth || '0',
                    tx_hash: tx.txHash,
                  })));
                  
                  const blob = new Blob([csv], { type: 'text/csv' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `ledger-export-${Date.now()}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                  
                  toast({
                    title: "Export Complete",
                    description: `${filteredTransactions.length} transactions exported`,
                  });
                }}
              >
                Export CSV
              </Button>
            </div>
          </Card>

          {/* Transactions Table */}
          <Card className="flex-1 overflow-hidden flex flex-col">
            {/* Table Header */}
            <div className="border-b border-card-border bg-card">
              <div className="grid grid-cols-12 gap-4 px-6 py-3 text-sm font-medium text-muted-foreground small-caps">
                <div className="col-span-2">Date</div>
                <div className="col-span-1">Type</div>
                <div className="col-span-2">Asset</div>
                <div className="col-span-2">Amount</div>
                <div className="col-span-2">Fee (GBP)</div>
                <div className="col-span-2">Hash</div>
                <div className="col-span-1">Actions</div>
              </div>
            </div>

            {/* Table Body - Will be virtualized */}
            <div className="flex-1 overflow-auto">
              {isLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
                </div>
              ) : filteredTransactions.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-12">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                    <Filter className="w-8 h-8" />
                  </div>
                  <p className="font-medium mb-1">No transactions found</p>
                  <p className="text-sm">Import transactions from the Import page to get started</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {filteredTransactions.map((tx, index) => (
                    <div
                      key={`${tx.txHash}-${index}`}
                      className="grid grid-cols-12 gap-4 px-6 py-4 hover-elevate items-center"
                      data-testid={`row-transaction-${index}`}
                    >
                      <div className="col-span-2 text-sm">
                        {new Date(tx.timestamp * 1000).toLocaleString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                      <div className="col-span-1">
                        <Badge className={`${getTypeColor(tx.classification)} font-normal text-xs`}>
                          {tx.classification || 'unknown'}
                        </Badge>
                      </div>
                      <div className="col-span-2 font-medium">{tx.assetSymbol}</div>
                      <div className="col-span-2 font-mono tabular-nums">
                        <span className={tx.direction === 'in' ? 'text-chart-2' : 'text-destructive'}>
                          {tx.direction === 'in' ? '+' : '-'}{tx.amount}
                        </span>
                      </div>
                      <div className="col-span-2 font-mono tabular-nums text-sm text-muted-foreground">
                        {tx.gasFeeEth ? `£${(parseFloat(tx.gasFeeEth) * 1500).toFixed(2)}` : '—'}
                      </div>
                      <div className="col-span-2">
                        <a
                          href={`https://etherscan.io/tx/${tx.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm text-primary hover:underline font-mono"
                          data-testid={`link-etherscan-${index}`}
                        >
                          {tx.txHash.slice(0, 8)}...
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      <div className="col-span-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          data-testid={`button-edit-${index}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Table Footer */}
            <div className="border-t border-card-border px-6 py-3 flex items-center justify-between text-sm text-muted-foreground">
              <div>
                Showing <span className="font-medium text-foreground">{filteredTransactions.length}</span> of <span className="font-medium text-foreground">{allTransactions.length}</span> transactions
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
