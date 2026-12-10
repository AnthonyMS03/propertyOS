// ===================== Backend: server.js (Fixed Version) =====================
import express from 'express';
import Stripe from 'stripe';
import dotenv from 'dotenv';
import admin from 'firebase-admin';

dotenv.config();

// Initialize Firebase Admin SDK
const serviceAccount = require('./firebase-service-account.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});
const db = admin.firestore();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2025-08-14' });
const app = express();
app.use(express.json());

// Create Checkout Session endpoint
app.post('/create-checkout-session', async (req, res) => {
  const { amount, tenantId, landlordId } = req.body;

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: { name: `Rent for Tenant ${tenantId}` },
          unit_amount: amount * 100,
        },
        quantity: 1,
      }],
      success_url: `${process.env.FRONTEND_URL}/success?tenantId=${tenantId}`,
      cancel_url: `${process.env.FRONTEND_URL}/cancel`,
    });

    res.json({ url: session.url });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Stripe Webhook endpoint
app.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Webhook signature verification failed.', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    console.log('✅ Payment successful:', session);

    const tenantId = session.metadata?.tenantId;
    const paymentDate = new Date();

    if (tenantId) {
      const tenantRef = db.collection('tenants').doc(tenantId);
      await tenantRef.collection('payments').add({
        amount: session.amount_total / 100,
        date: paymentDate,
        stripeSessionId: session.id,
      });
      await tenantRef.update({ lastPaid: paymentDate });
      console.log(`Tenant ${tenantId} payment recorded.`);
    }
  }

  res.json({ received: true });
});

// GET tenant payment status
app.get('/tenant-payment-status', async (req, res) => {
  const { tenantId } = req.query;
  if (!tenantId) return res.status(400).json({ error: 'tenantId required' });

  try {
    const paymentsRef = db.collection('tenants').doc(tenantId).collection('payments');
    const snapshot = await paymentsRef.orderBy('date', 'desc').limit(1).get();

    if (snapshot.empty) {
      return res.json({ paid: false });
    }

    const lastPayment = snapshot.docs[0].data();
    const lastPaymentDate = lastPayment.date && lastPayment.date.toDate ? lastPayment.date.toDate() : lastPayment.date;

    res.json({
      paid: true,
      amount: lastPayment.amount,
      date: lastPaymentDate
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch payment status' });
  }
});

app.listen(4242, () => console.log('Stripe backend running on port 4242'));
