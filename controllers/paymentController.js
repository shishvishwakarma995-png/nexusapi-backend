const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_mock');
const User = require('../models/User');

// POST /api/payment/create-checkout-session
const createCheckoutSession = async (req, res) => {
  try {
    const { plan } = req.body;
    
    const validPlans = ['free', 'starter', 'pro', 'enterprise'];
    if (!validPlans.includes(plan)) {
      return res.status(400).json({ success: false, message: 'Invalid plan selected' });
    }

    // Fallback: If no Stripe key is configured, behave like the mock upgrade so the app doesn't crash
    // This allows the user to test the UI without needing real Stripe keys immediately
    if (!process.env.STRIPE_SECRET_KEY) {
      console.log('⚠️ No STRIPE_SECRET_KEY found, using fallback mock payment flow.');
      await User.findByIdAndUpdate(req.user.id, { plan }, { new: true });
      return res.status(200).json({ 
        success: true, 
        message: 'Mock upgrade successful (No Stripe key provided)', 
        url: `${process.env.CLIENT_URL || 'http://localhost:3000'}/billing?success=true` 
      });
    }

    // Map plans to Stripe Price IDs from your Stripe Dashboard
    const priceMap = {
      starter: process.env.STRIPE_PRICE_STARTER, // e.g., price_1Nxxx...
      pro: process.env.STRIPE_PRICE_PRO,
      enterprise: process.env.STRIPE_PRICE_ENTERPRISE
    };

    if (plan !== 'free' && !priceMap[plan]) {
      return res.status(400).json({ success: false, message: `Stripe Price ID not configured for ${plan} plan` });
    }

    // Create a real Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription',
      customer_email: req.user.email,
      client_reference_id: req.user.id, // Securely pass user ID to the webhook
      line_items: [
        {
          price: priceMap[plan],
          quantity: 1,
        },
      ],
      metadata: { plan }, // Pass the target plan to the webhook
      success_url: `${process.env.CLIENT_URL || 'http://localhost:3000'}/billing?success=true`,
      cancel_url: `${process.env.CLIENT_URL || 'http://localhost:3000'}/billing?canceled=true`,
    });

    res.status(200).json({ success: true, url: session.url });
  } catch (error) {
    console.error('Stripe session creation error:', error);
    res.status(500).json({ success: false, message: 'Server error during payment initialization' });
  }
};

module.exports = { createCheckoutSession };
