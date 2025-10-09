
import { Card } from "@/components/ui/card";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Shield, Download, Calculator, FileText } from "lucide-react";

export default function Docs() {
  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto">
        <Link href="/">
          <Button variant="ghost" className="mb-6 gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Button>
        </Link>

        <h1 className="font-serif text-4xl font-bold small-caps mb-4">Documentation</h1>
        <p className="text-muted-foreground mb-8">
          Complete guide to using ByteLedger for crypto tax calculations
        </p>

        <div className="space-y-8">
          {/* Getting Started */}
          <Card className="p-6">
            <h2 className="font-serif text-2xl font-semibold small-caps mb-4 flex items-center gap-3">
              <Shield className="w-6 h-6 text-primary" />
              Getting Started
            </h2>
            <div className="space-y-4 text-muted-foreground">
              <p>
                ByteLedger is a privacy-first cryptocurrency tax calculator that runs entirely in your browser.
                No data is ever sent to external servers.
              </p>
              <ol className="list-decimal list-inside space-y-2 ml-4">
                <li>Import your transactions via Ethereum wallet address or CSV upload</li>
                <li>Classify transactions (buy, sell, swap, transfer, income)</li>
                <li>Review capital gains calculations</li>
                <li>Export reports for tax filing</li>
              </ol>
            </div>
          </Card>

          {/* Importing Transactions */}
          <Card className="p-6">
            <h2 className="font-serif text-2xl font-semibold small-caps mb-4 flex items-center gap-3">
              <Download className="w-6 h-6 text-primary" />
              Importing Transactions
            </h2>
            <div className="space-y-4 text-muted-foreground">
              <h3 className="font-semibold text-foreground">Via Wallet Address</h3>
              <p>
                Enter your Ethereum address or connect MetaMask to automatically fetch:
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Normal transactions</li>
                <li>Internal transactions</li>
                <li>ERC-20 token transfers</li>
              </ul>

              <h3 className="font-semibold text-foreground mt-4">Via CSV Upload</h3>
              <p>Supported formats:</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Etherscan transaction exports (auto-detected)</li>
                <li>Etherscan ERC-20 token transfer exports</li>
                <li>ByteLedger CSV exports (perfect round-trip)</li>
                <li>Generic CSV with field mapping</li>
              </ul>
            </div>
          </Card>

          {/* Tax Calculations */}
          <Card className="p-6">
            <h2 className="font-serif text-2xl font-semibold small-caps mb-4 flex items-center gap-3">
              <Calculator className="w-6 h-6 text-primary" />
              Tax Calculations
            </h2>
            <div className="space-y-4 text-muted-foreground">
              <h3 className="font-semibold text-foreground">Calculation Methods</h3>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>
                  <strong>HMRC Compliant (default):</strong> Implements UK tax rules with same-day matching,
                  bed-and-breakfast (30-day) rule, and Section 104 pooling
                </li>
                <li>
                  <strong>Simple FIFO:</strong> Basic first-in-first-out matching
                </li>
              </ul>

              <h3 className="font-semibold text-foreground mt-4">UK Tax Years</h3>
              <p>
                Transactions are automatically grouped by UK tax year (April 6 - April 5).
                All calculations use Europe/London timezone.
              </p>

              <h3 className="font-semibold text-foreground mt-4">Cost Basis</h3>
              <p>Gas fees are included in cost basis calculations. Historical GBP prices are fetched from CoinGecko or CryptoCompare.</p>
            </div>
          </Card>

          {/* Reports & Export */}
          <Card className="p-6">
            <h2 className="font-serif text-2xl font-semibold small-caps mb-4 flex items-center gap-3">
              <FileText className="w-6 h-6 text-primary" />
              Reports & Export
            </h2>
            <div className="space-y-4 text-muted-foreground">
              <p>Available reports (requires one-time unlock):</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Full Transactions:</strong> Complete normalized transaction history</li>
                <li><strong>Matched Lots Report:</strong> Detailed disposal-to-acquisition matching</li>
                <li><strong>Tax Year Summary:</strong> Annual summary by UK tax year</li>
              </ul>
              <p className="mt-4">
                All exports are processed in your browser. No data is sent to servers.
              </p>
            </div>
          </Card>

          {/* Privacy & Security */}
          <Card className="p-6">
            <h2 className="font-serif text-2xl font-semibold small-caps mb-4 flex items-center gap-3">
              <Shield className="w-6 h-6 text-primary" />
              Privacy & Security
            </h2>
            <div className="space-y-4 text-muted-foreground">
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>All data stored locally in your browser using IndexedDB</li>
                <li>Calculations performed client-side with Web Workers</li>
                <li>API calls only for fetching transactions and historical prices</li>
                <li>Export processing happens entirely in browser</li>
                <li>Payment verification uses secure tokens without portfolio data</li>
              </ul>
            </div>
          </Card>

          {/* Troubleshooting */}
          <Card className="p-6">
            <h2 className="font-serif text-2xl font-semibold small-caps mb-4">Common Issues</h2>
            <div className="space-y-4 text-muted-foreground">
              <div>
                <h3 className="font-semibold text-foreground">Import Failing</h3>
                <p>Check that your Ethereum address is valid (starts with 0x) and has transaction history.</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Missing Transactions</h3>
                <p>Ensure you've imported all wallet addresses you've used. Add them in Settings → Wallets.</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Incorrect Classifications</h3>
                <p>Manually edit transaction types in the Ledger view by clicking the edit button.</p>
              </div>
            </div>
          </Card>

          {/* Disclaimer */}
          <Card className="p-6 bg-muted/50">
            <h2 className="font-serif text-xl font-semibold small-caps mb-3">Important Disclaimer</h2>
            <p className="text-sm text-muted-foreground">
              ByteLedger provides calculations only and is <strong>not tax advice</strong>.
              The software is provided under the MIT license. Always consult with a qualified tax professional
              for your specific situation.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
