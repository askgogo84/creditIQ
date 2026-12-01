// lib/checkout.ts
// Single source for the one-time Pro ORDER checkout (Razorpay orders / order.paid).
// Extracted out of app/(shell)/pro/ProClient.tsx so /pro and the first-run pricing
// modal share ONE flow instead of two copies drifting apart. Entitlement itself is
// granted server-side by the order.paid webhook (extend_pro -> pro_until); the verify
// call here is a signature check for immediate UX only.
'use client';
import { authedFetch } from '@/lib/authed-fetch';

declare global {
  interface Window {
    Razorpay?: any;
  }
}

let checkoutScript: Promise<NonNullable<Window['Razorpay']>> | undefined;

export function loadRazorpayCheckout() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  if (checkoutScript) return checkoutScript;

  checkoutScript = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    const cleanup = () => {
      window.clearTimeout(timeout);
      script.onload = null;
      script.onerror = null;
    };
    const fail = () => {
      cleanup();
      script.remove();
      checkoutScript = undefined;
      reject(new Error('Checkout could not load. Check your connection and try again.'));
    };
    const timeout = window.setTimeout(fail, 10000);
    script.onerror = fail;
    script.onload = () => {
      if (!window.Razorpay) { fail(); return; }
      cleanup();
      resolve(window.Razorpay);
    };
    document.head.appendChild(script);
  });
  return checkoutScript;
}

export type CheckoutPlan = 'monthly' | 'sixmonth' | 'twelvemonth';

export interface OrderCheckoutParams {
  plan: CheckoutPlan;
  /** Human label for the Razorpay sheet description, e.g. "1 month". */
  planLabel: string;
  /** For Razorpay prefill. */
  user: { email?: string; user_metadata?: Record<string, any> } | null;
  /** Set the user-facing status/error message. */
  onStatus: (msg: string) => void;
  /** Called on every terminal outcome (success / failure / dismiss) to clear busy. */
  onDone: () => void;
  /** Called after a signature-verified payment (e.g. stamp state + close a modal). */
  onSuccess?: () => void;
}

/**
 * Create an order (server allowlists the amount + stamps notes.user_id from the
 * bearer token — create-order 401s without it) and open Razorpay checkout against it.
 */
export async function startOrderCheckout(p: OrderCheckoutParams): Promise<void> {
  const { plan, planLabel, user, onStatus, onDone, onSuccess } = p;
  onStatus('Opening secure checkout…');
  let Razorpay;
  try {
    Razorpay = await loadRazorpayCheckout();
  } catch {
    onStatus('Checkout could not load. Check your connection and try again.');
    onDone();
    return;
  }

  try {
    if (!process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID) {
      onStatus('Payments are temporarily unavailable. Please try again later.');
      onDone();
      return;
    }

    const orderRes = await authedFetch('/api/razorpay/create-order', {
      method: 'POST',
      body: JSON.stringify({ plan }),
    });
    const order = await orderRes.json();
    if (!orderRes.ok || !order.id) {
      onStatus(orderRes.status === 401 ? 'Sign in again to continue to checkout.' : (order.error || 'Could not start checkout. Try again.'));
      onDone();
      return;
    }

    const rzp = new Razorpay({
      key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      name: 'CreditIQ Pro',
      description: `${planLabel} — one-time`,
      prefill: {
        email: user?.email || '',
        name: user?.user_metadata?.full_name || user?.user_metadata?.name || '',
      },
      theme: { color: '#C9A24B' },
      handler: async (resp: any) => {
        try {
          const verifyRes = await authedFetch('/api/razorpay/verify', {
            method: 'POST',
            body: JSON.stringify({
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_signature: resp.razorpay_signature,
            }),
          });
          const v = await verifyRes.json();
          if (!verifyRes.ok || !v.verified) throw new Error();
          onStatus('Payment received — activating your Pro access. This can take a few seconds.');
          onSuccess?.();
        } catch {
          onStatus('Payment could not be verified. If you were charged, contact support.');
        } finally {
          onDone();
        }
      },
      modal: { ondismiss: onDone },
    });
    rzp.on('payment.failed', () => {
      onStatus('Payment failed or was cancelled.');
      onDone();
    });
    onStatus('');
    rzp.open();
  } catch {
    onStatus('Could not start checkout. Please try again.');
    onDone();
  }
}
