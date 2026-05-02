const User = require('../models/User');

// Mock payment endpoint to upgrade plan
// POST /api/payment/upgrade
const upgradePlan = async (req, res) => {
  try {
    const { plan } = req.body;
    
    // Validate plan
    const validPlans = ['free', 'starter', 'pro', 'enterprise'];
    if (!validPlans.includes(plan)) {
      return res.status(400).json({ success: false, message: 'Invalid plan selected' });
    }

    // In a real app, you would integrate Stripe here:
    // 1. Create a Stripe Checkout Session
    // 2. Return the session URL to the frontend
    // 3. Handle the successful payment via Stripe Webhook to update the User plan

    // Since this is a mock implementation, we directly update the user's plan
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { plan },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      message: `Successfully upgraded to ${plan.toUpperCase()} plan!`,
      data: {
        plan: user.plan
      }
    });
  } catch (error) {
    console.error('Payment upgrade error:', error);
    res.status(500).json({ success: false, message: 'Server error during payment processing' });
  }
};

module.exports = { upgradePlan };
