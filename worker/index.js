const SR_BASE = 'https://apiv2.shiprocket.in/v1/external';

let cachedToken = null;
let tokenExpiresAt = 0;

async function getShiprocketToken(env) {
  const now = Date.now();
  if (cachedToken && now < tokenExpiresAt) return cachedToken;

  const res = await fetch(`${SR_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: env.SHIPROCKET_EMAIL,
      password: env.SHIPROCKET_PASSWORD,
    }),
  });

  if (!res.ok) throw new Error(`Auth failed: ${res.status}`);
  const data = await res.json();

  cachedToken = data.token;
  // Refresh slightly before the 10-day expiry (9 days)
  tokenExpiresAt = now + 9 * 24 * 60 * 60 * 1000;
  return cachedToken;
}

export default {
  async fetch(request, env) {
    const allowedOrigin = env.ALLOWED_ORIGIN || '*';
    const corsHeaders = {
      'Access-Control-Allow-Origin': allowedOrigin,
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Content-Type': 'application/json',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);
    const pickup = url.searchParams.get('pickup');
    const delivery = url.searchParams.get('delivery');
    const weight = url.searchParams.get('weight') || '0.5';
    const cod = url.searchParams.get('cod') || '0';

    if (!/^\d{6}$/.test(pickup || '') || !/^\d{6}$/.test(delivery || '')) {
      return new Response(
        JSON.stringify({ serviceable: false, error: 'Enter a valid 6-digit PIN code.' }),
        { status: 400, headers: corsHeaders }
      );
    }

    try {
      const token = await getShiprocketToken(env);
      const srUrl = `${SR_BASE}/courier/serviceability/?pickup_postcode=${pickup}&delivery_postcode=${delivery}&weight=${encodeURIComponent(weight)}&cod=${cod}`;

      const srRes = await fetch(srUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!srRes.ok) {
        return new Response(
          JSON.stringify({ serviceable: false, error: 'Unable to fetch delivery estimate.' }),
          { status: 502, headers: corsHeaders }
        );
      }

      const payload = await srRes.json();
      const couriers = payload?.data?.available_courier_companies || [];

      if (!couriers.length) {
        return new Response(
          JSON.stringify({ serviceable: false, error: 'Sorry, we do not deliver to this PIN code yet.' }),
          { status: 200, headers: corsHeaders }
        );
      }

      // Pick the courier with the earliest estimated delivery date
      const sorted = couriers
        .filter((c) => c.etd)
        .sort((a, b) => Number(a.estimated_delivery_days || 99) - Number(b.estimated_delivery_days || 99));

      const best = sorted[0] || couriers[0];
      const codAvailable = couriers.some((c) => c.cod === 1);

      return new Response(
        JSON.stringify({
          serviceable: true,
          courier: best.courier_name,
          etd: best.etd,
          days: Number(best.estimated_delivery_days || 0),
          codAvailable,
        }),
        { status: 200, headers: corsHeaders }
      );
    } catch (err) {
      return new Response(
        JSON.stringify({ serviceable: false, error: 'Service temporarily unavailable.' }),
        { status: 500, headers: corsHeaders }
      );
    }
  },
};
