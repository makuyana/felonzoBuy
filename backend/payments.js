/**
 * Payment providers.
 *
 * PayFast, Ozow, and Yoco are named here so a later integration can fill in
 * startCheckout without touching the order state machine. Only `test` runs
 * today. This module never reads or stores card numbers.
 */
const providers = {
  payfast: { id: 'payfast', name: 'PayFast', ready: false },
  ozow: { id: 'ozow', name: 'Ozow', ready: false },
  yoco: { id: 'yoco', name: 'Yoco', ready: false },
  test: { id: 'test', name: 'Test mode', ready: true },
};

const CARD_KEYS = ['card', 'card_number', 'pan', 'cvv', 'cvc', 'expiry'];

function assertNoCardData(body) {
  if (!body || typeof body !== 'object') return;
  for (const key of CARD_KEYS) {
    if (body[key]) {
      const error = new Error('FelonzoBuy does not take card details in the app');
      error.status = 400;
      throw error;
    }
  }
}

async function startCheckout({ order, method }) {
  const provider = providers[method] || null;
  if (!provider || !provider.ready) {
    const error = new Error('That payment provider is not connected yet');
    error.status = 501;
    throw error;
  }
  return {
    mode: 'test',
    provider: provider.id,
    reference: `FB-TEST-${order.id}`,
    held: true,
  };
}

module.exports = { providers, assertNoCardData, startCheckout };
