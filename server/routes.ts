import type { Express } from "express";
import { createServer, type Server } from "http";
import Stripe from "stripe";

// Optional Stripe integration - app runs without it
const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2024-12-18.acacia",
    })
  : null;

// Annual subscription price for export unlock (in GBP)
const EXPORT_UNLOCK_PRICE = 2999; // £29.99 in pence

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Stripe payment route for one-time export unlock
  app.post("/api/create-payment-intent", async (req, res) => {
    if (!stripe) {
      return res.status(503).json({ 
        message: "Payment processing is not configured. Please contact support." 
      });
    }
    
    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: EXPORT_UNLOCK_PRICE,
        currency: "gbp",
        metadata: {
          feature: 'export_unlock',
        },
      });
      
      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error: any) {
      console.error('Stripe error:', error);
      res
        .status(500)
        .json({ message: "Error creating payment intent: " + error.message });
    }
  });

  // Verify payment and issue unlock token
  app.post("/api/verify-payment", async (req, res) => {
    if (!stripe) {
      return res.status(503).json({ 
        success: false,
        message: "Payment processing is not configured. Please contact support." 
      });
    }
    
    try {
      const { paymentIntentId } = req.body;
      
      if (!paymentIntentId) {
        return res.status(400).json({ message: "Payment intent ID required" });
      }

      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      
      if (paymentIntent.status === 'succeeded') {
        // Generate unlock token (simple version - in production use JWT)
        const token = Buffer.from(`export:${Date.now()}`).toString('base64');
        const expiresAt = Math.floor(Date.now() / 1000) + (365 * 24 * 60 * 60); // 1 year
        
        res.json({
          success: true,
          token,
          expiresAt,
          scope: 'export',
        });
      } else {
        res.status(400).json({ 
          success: false,
          message: 'Payment not completed' 
        });
      }
    } catch (error: any) {
      console.error('Payment verification error:', error);
      res.status(500).json({ 
        success: false,
        message: "Error verifying payment: " + error.message 
      });
    }
  });

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: Date.now() });
  });

  const httpServer = createServer(app);

  return httpServer;
}
