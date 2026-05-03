const express = require('express');
const router = express.Router();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_mock');
const User = require('../models/User');

// POST /api/webhook
// This MUST receive the raw body buffer to verify signatures properly
router.post('/', async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body, 
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle successful checkout
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    
    const userId = session.client_reference_id;
    const plan = session.metadata.plan;

    if (userId && plan) {
      // Upgrade the user in the database
      await User.findByIdAndUpdate(userId, { plan });
      console.log(`✅ Stripe Webhook: Successfully upgraded user ${userId} to ${plan}`);
    }
  }

  res.status(200).json({ received: true });
});

module.exports = router;
