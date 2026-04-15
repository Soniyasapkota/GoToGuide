/**
 * currency.js — shared currency helpers for the app
 *
 * Tours store prices in USD in the DB.
 * We show BOTH NPR and USD everywhere so Nepali users see local prices.
 *
 * Exchange rate is fetched once per session and cached.
 */

const FALLBACK_RATE = 135; // NPR per 1 USD — safe fallback
const CACHE_KEY = 'usd_npr_rate';
const CACHE_TS_KEY = 'usd_npr_rate_ts';
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

let _ratePromise = null; // in-memory dedup — only one fetch at a time

export async function getUsdToNprRate() {
  const cached = sessionStorage.getItem(CACHE_KEY);
  const cachedTs = parseInt(sessionStorage.getItem(CACHE_TS_KEY) || '0', 10);

  if (cached && Date.now() - cachedTs < CACHE_TTL_MS) {
    return parseFloat(cached);
  }

  if (_ratePromise) return _ratePromise;

  _ratePromise = (async () => {
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(5000) });
      const data = await res.json();
      const rate = data?.rates?.NPR;
      if (rate && rate > 0) {
        sessionStorage.setItem(CACHE_KEY, String(rate));
        sessionStorage.setItem(CACHE_TS_KEY, String(Date.now()));
        return rate;
      }
      throw new Error('bad rate');
    } catch {
      return FALLBACK_RATE;
    } finally {
      _ratePromise = null;
    }
  })();

  return _ratePromise;
}

/** Format USD amount — e.g. "$25.00" */
export function formatUSD(usd) {
  return `$${parseFloat(usd).toFixed(2)}`;
}

/** Format NPR amount — e.g. "Rs. 3,375" */
export function formatNPR(npr) {
  return `Rs. ${Math.round(npr).toLocaleString('en-NP')}`;
}

/**
 * React hook — returns { usdText, nprText, rate } for a USD price.
 * Falls back to "$X / calculating…" until the rate loads.
 *
 * Usage:
 *   const { usdText, nprText } = useDualPrice(tour.price);
 */
import { useState, useEffect } from 'react';

export function useDualPrice(usdAmount) {
  const [rate, setRate] = useState(parseFloat(sessionStorage.getItem(CACHE_KEY)) || null);

  useEffect(() => {
    if (rate) return;
    getUsdToNprRate().then(setRate);
  }, []);

  const usd = parseFloat(usdAmount) || 0;
  const npr = rate ? usd * rate : null;

  return {
    usdText: formatUSD(usd),
    nprText: npr !== null ? formatNPR(npr) : '…',
    rate,
  };
}

/**
 * Standalone component for showing dual currency inline.
 *
 * <DualPrice usd={tour.price} />
 * → "$25.00  /  Rs. 3,375"
 */
export function DualPrice({ usd, className = '' }) {
  const { usdText, nprText } = useDualPrice(usd);
  return (
    <span className={className}>
      <span className="font-semibold">{nprText}</span>
      <span className="text-gray-400 text-sm ml-1">({usdText})</span>
    </span>
  );
}