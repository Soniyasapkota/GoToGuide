const axios = require('axios');

const PAYPAL_BASE =
  process.env.NODE_ENV === 'production'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';

async function getPayPalAccessToken() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('PAYPAL_CLIENT_ID or PAYPAL_CLIENT_SECRET is missing from .env');
  }

  const creds = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

  try {
    const res = await axios.post(
      `${PAYPAL_BASE}/v1/oauth2/token`,
      'grant_type=client_credentials',
      {
        headers: {
          Authorization: `Basic ${creds}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );
    return res.data.access_token;
  } catch (err) {
    const detail = err?.response?.data;
    throw new Error(
      `PayPal auth failed: ${JSON.stringify(detail) || err.message}. ` +
      `Check PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET in your .env file.`
    );
  }
}

/**
 * Send a PayPal Payout to a single recipient.
 * Requires "Payouts" feature enabled on your PayPal app in developer.paypal.com
 *
 * @param {string} recipientEmail  - PayPal sandbox email of the recipient
 * @param {number} amountUsd       - Amount in USD (float)
 * @param {string} withdrawalId    - Unique ID used as sender_batch_id suffix
 * @returns PayPal Payout API response body
 */
async function sendPayPalPayout(recipientEmail, amountUsd, withdrawalId) {
  const token = await getPayPalAccessToken();

  const batchId = `withdrawal_${withdrawalId}_${Date.now()}`;

  try {
    const res = await axios.post(
      `${PAYPAL_BASE}/v1/payments/payouts`,
      {
        sender_batch_header: {
          sender_batch_id: batchId,
          email_subject: 'GoToGuide — Your withdrawal has been processed',
          email_message:
            'Your earnings withdrawal has been sent to your PayPal account.',
        },
        items: [
          {
            recipient_type: 'EMAIL',
            amount: { value: amountUsd.toFixed(2), currency: 'USD' },
            receiver: recipientEmail,
            note: 'GoToGuide earnings withdrawal',
            sender_item_id: withdrawalId,
          },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log(`✅ PayPal payout initiated: batch_id=${batchId}`, res.data);
    return res.data; // { batch_header: { payout_batch_id, batch_status }, ... }
  } catch (err) {
    const detail = err?.response?.data;
    const status = err?.response?.status;

    // Give a clear, actionable error message
    if (status === 403 || (detail?.name === 'AUTHORIZATION_ERROR')) {
      throw new Error(
        'PayPal Payouts API is not enabled on your app. ' +
        'Go to developer.paypal.com → My Apps & Credentials → your app → Features → enable "Payouts". ' +
        `Raw: ${JSON.stringify(detail)}`
      );
    }
    if (status === 422 && detail?.name === 'SENDER_BATCH_ID_ALREADY_USED') {
      throw new Error(`Duplicate batch ID "${batchId}". This withdrawal was already sent.`);
    }

    throw new Error(
      `PayPal payout failed (HTTP ${status}): ${JSON.stringify(detail) || err.message}`
    );
  }
}

/**
 * Check PayPal payout status by payout_batch_id.
 */
async function getPayPalPayoutStatus(payoutBatchId) {
  const token = await getPayPalAccessToken();
  const res = await axios.get(
    `${PAYPAL_BASE}/v1/payments/payouts/${payoutBatchId}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return res.data;
}

module.exports = { sendPayPalPayout, getPayPalPayoutStatus };