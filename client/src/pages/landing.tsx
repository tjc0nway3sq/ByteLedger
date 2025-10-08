import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield, Calculator, Download, FileText, Lock, Zap } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Calculator className="w-8 h-8 text-primary" />
            <h1 className="font-serif text-2xl font-bold small-caps">ByteLedger</h1>
          </div>
          <Link href="/import">
            <Button variant="outline" size="sm" data-testid="button-get-started">
              Get Started
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-5xl mx-auto px-8 py-20 text-center">
        <h2 className="font-serif text-5xl font-bold mb-6 small-caps text-foreground">
          Privacy-First Crypto Tax Calculator
        </h2>
        <p className="text-xl text-muted-foreground mb-8 leading-relaxed max-w-3xl mx-auto">
          Calculate your Ethereum capital gains using FIFO methodology, grouped by UK tax years.
          <span className="font-semibold text-foreground"> All calculations happen entirely in your browser.</span>
        </p>
        
        <div className="flex gap-4 justify-center items-center mb-12">
          <Link href="/import">
            <Button size="lg" className="gap-2" data-testid="button-connect-wallet">
              <Shield className="w-5 h-5" />
              Connect Wallet
            </Button>
          </Link>
          <Link href="/import">
            <Button variant="outline" size="lg" className="gap-2" data-testid="button-upload-csv">
              <FileText className="w-5 h-5" />
              Upload CSV
            </Button>
          </Link>
        </div>

        {/* Privacy Promise */}
        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-6 py-3 rounded-lg border border-primary/20">
          <Lock className="w-5 h-5" />
          <span className="font-medium">Your data never leaves your browser</span>
        </div>
      </section>

      {/* Features Grid */}
      <section className="max-w-7xl mx-auto px-8 py-16">
        <div className="grid md:grid-cols-3 gap-6">
          <Card className="p-6 hover-elevate">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <Shield className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-semibold mb-2 small-caps">100% Private</h3>
            <p className="text-muted-foreground leading-relaxed">
              All transaction data and calculations are processed locally in your browser using IndexedDB.
              Zero data transmission to our servers.
            </p>
          </Card>

          <Card className="p-6 hover-elevate">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <Calculator className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-semibold mb-2 small-caps">FIFO Accurate</h3>
            <p className="text-muted-foreground leading-relaxed">
              Deterministic First-In-First-Out basis matching with proper gas and fee handling.
              GBP conversions via historical rates.
            </p>
          </Card>

          <Card className="p-6 hover-elevate">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <FileText className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-semibold mb-2 small-caps">UK Tax Years</h3>
            <p className="text-muted-foreground leading-relaxed">
              Automatically groups capital gains by UK tax year boundaries (6 April – 5 April) 
              with Europe/London timezone handling.
            </p>
          </Card>

          <Card className="p-6 hover-elevate">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <Zap className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-semibold mb-2 small-caps">High Performance</h3>
            <p className="text-muted-foreground leading-relaxed">
              Handles 50,000+ transactions without freezing. Web Workers process heavy calculations
              in background threads.
            </p>
          </Card>

          <Card className="p-6 hover-elevate">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <Download className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-semibold mb-2 small-caps">Export Reports</h3>
            <p className="text-muted-foreground leading-relaxed">
              Download comprehensive CSV reports: full transactions, matched lots, and tax year summaries.
              Print-friendly layouts included.
            </p>
          </Card>

          <Card className="p-6 hover-elevate">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <FileText className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-semibold mb-2 small-caps">Multiple Sources</h3>
            <p className="text-muted-foreground leading-relaxed">
              Import from Etherscan API via wallet address or upload CSV files.
              Automatic deduplication and format detection.
            </p>
          </Card>
        </div>
      </section>

      {/* Disclaimer */}
      <section className="max-w-4xl mx-auto px-8 py-16">
        <Card className="p-8 bg-muted/50">
          <h3 className="font-serif text-lg font-semibold mb-3 small-caps">Important Disclaimer</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            ByteLedger provides calculations only and is <strong>not tax advice</strong>. 
            The software is provided under the MIT license. Always consult with a qualified tax professional
            for your specific situation. HMRC share pooling rules (Section 104), same-day and 30-day matching
            are not currently implemented.
          </p>
        </Card>
      </section>

      {/* Footer */}
      <footer className="border-t border-border mt-20">
        <div className="max-w-7xl mx-auto px-8 py-8 flex justify-between items-center text-sm text-muted-foreground">
          <p>© 2024 ByteLedger. Open source under MIT license.</p>
          <div className="flex gap-6">
            <a href="https://github.com" className="hover:text-foreground transition-colors" data-testid="link-github">
              GitHub
            </a>
            <a href="/docs" className="hover:text-foreground transition-colors" data-testid="link-docs">
              Documentation
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
