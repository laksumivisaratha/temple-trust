const crypto = require('crypto');
const Razorpay = require('razorpay');

const isDemoMode = () => {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  return !keyId || !keySecret || keyId === 'rzp_test_templetrust_demo' || keyId === 'rzp_test_your_key_id';
};

const getRazorpayClient = () => {
  if (isDemoMode()) return null;
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

const createPaymentOrder = async ({ amountInRupees, receipt, notes = {} }) => {
  const amountPaise = Math.round(Number(amountInRupees) * 100);
  if (!Number.isFinite(amountPaise) || amountPaise < 100) {
    throw new Error('Invalid donation amount. Minimum ₹1 required.');
  }

  const client = getRazorpayClient();
  if (client) {
    const order = await client.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes,
    });
    return {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      mode: 'razorpay_test',
    };
  }

  // Sandbox / test-mode order when real Razorpay test keys are not configured
  const orderId = `order_tt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  return {
    orderId,
    amount: amountPaise,
    currency: 'INR',
    keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_templetrust_demo',
    mode: 'sandbox_demo',
  };
};

const signTestPayload = (orderId, paymentId) => {
  const secret = process.env.RAZORPAY_KEY_SECRET || 'templetrust_razorpay_test_secret_2026';
  return crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
};

const verifyPaymentSignature = ({ orderId, paymentId, signature }) => {
  if (!orderId || !paymentId || !signature) {
    return false;
  }
  const expected = signTestPayload(orderId, paymentId);
  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(String(signature), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
};

module.exports = {
  isDemoMode,
  createPaymentOrder,
  signTestPayload,
  verifyPaymentSignature,
};
