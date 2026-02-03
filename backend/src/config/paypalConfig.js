const checkoutNodeJssdk = require('@paypal/checkout-server-sdk');

// PayPal environment
function environment() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

  // Use SandboxEnvironment for testing, LiveEnvironment for production
  return new checkoutNodeJssdk.core.SandboxEnvironment(clientId, clientSecret);
}

// PayPal client
function client() {
  return new checkoutNodeJssdk.core.PayPalHttpClient(environment());
}

module.exports = { client };