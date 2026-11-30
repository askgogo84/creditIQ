import { requirePro } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';
import { callClaude, MODELS } from '@/lib/ai';

const SYSTEM_PROMPT = `You are a credit card statement analyst specializing in Indian bank statements (HDFC, ICICI, Axis, SBI, etc.).

CRITICAL: You must extract THREE separate reward point values and never confuse them:
- opening_balance: Points the user had at the START of this billing cycle
- points_earned_this_cycle: ONLY new points earned during this billing period
- closing_balance: Total points shown at END of statement (historical statement balance)

For HDFC statements specifically:
- There is a Reward Points summary box showing: Opening Balance | Feature+Bonus Reward Points Earned | Disbursed | Adjusted/Lapsed
- The BIG number displayed (e.g. 52,164) is the CLOSING BALANCE = Opening + Earned - Disbursed - Lapsed
- closing_balance MUST equal opening_balance + points_earned_this_cycle - points_disbursed - points_lapsed

For statements without a summary box (some Infinia/other cards):
- Sum all +XXX reward entries from individual transactions = points_earned_this_cycle
- Use null for any balance that isn't stated. Do not infer a closing balance from cycle earnings.

Return ONLY valid JSON. No markdown fences. No explanation.`;

const USER_INSTRUCTION = `Analyze this credit card statement and return EXACTLY this JSON (no markdown, no extra text):
{
  "card_holder": "full name",
  "card_number": "masked e.g. 552260XXXXXX9687",
  "card_type": "e.g. HDFC Regalia Credit Card",
  "statement_date": "15 May 2026",
  "billing_period": "16 Apr 2026 - 15 May 2026",
  "due_date": "04 Jun 2026",
  "points": {
    "opening_balance": 50124,
    "points_earned_this_cycle": 2040,
    "points_disbursed": 0,
    "points_lapsed": 0,
    "closing_balance": 52164,
    "points_expiring_30_days": 0,
    "points_expiring_60_days": 0
  },
  "financials": {
    "previous_dues": 272311.62,
    "payments_received": 105000.00,
    "purchases_this_cycle": 93003.56,
    "finance_charges": 9884.24,
    "total_amount_due": 270199.00,
    "minimum_due": 25488.00,
    "total_credit_limit": 375000,
    "available_credit_limit": 81734
  },
  "finance_charge_warning": true,
  "category_breakdown": [
    { "category": "Electronics", "percentage": 99 }
  ],
  "transactions": [
    {
      "date": "15 Apr 2026",
      "description": "ZEPTO MARKETPLACE",
      "amount": 552.00,
      "type": "debit",
      "rewards_earned": 0,
      "category": "Groceries"
    }
  ],
  "summary_insight": "One sentence CIRA insight about finance charges vs rewards."
}

IMPORTANT RULES:
1. Use explicitly stated balances only. If a balance or any other amount isn't available, use null. Never use example values.
2. points_earned_this_cycle = ONLY points added this billing period.
3. finance_charge_warning = true if finance_charges > 500.
4. Payments/credits: type = credit, amount positive.`;

export async function POST(request: NextRequest) {
  const gate = await requirePro(request);
  if (!gate.ok) return gate.res;
  try {
    const formData = await request.formData();
    const file = formData.get('statement') as File;

    if (!(file instanceof File) || file.type !== 'application/pdf' || !file.size) {
      return NextResponse.json({ error: 'Choose a PDF statement.' }, { status: 400 });
    }
    if (file.size > 4 * 1024 * 1024) {
      return NextResponse.json({ error: 'Choose a PDF under 4 MB.' }, { status: 413 });
    }
    if (await file.slice(0, 5).text() !== '%PDF-') {
      return NextResponse.json({ error: 'The file is not a valid PDF.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64Data = Buffer.from(arrayBuffer).toString('base64');

    const ai = await callClaude({
      model: MODELS.opus,
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'document',
              source: {
                type: 'base64',
                media_type: 'application/pdf',
                data: base64Data,
              },
            },
            {
              type: 'text',
              text: USER_INSTRUCTION,
            },
          ],
        },
      ],
      extraHeaders: { 'anthropic-beta': 'pdfs-2024-09-25' },
    });
    if (!ai.ok) {
      return NextResponse.json({ ok: false, reason: ai.reason }, { status: ai.status });
    }

    let rawText = (ai.text || '').trim();
    rawText = rawText.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '');

    let data: any;
    try {
      data = JSON.parse(rawText);
    } catch {
      return NextResponse.json({ ok: false, reason: 'ai_bad_response' }, { status: 502 });
    }

    return NextResponse.json({ success: true, data });
  } catch {
    console.error('Statement Truth request could not be completed');
    return NextResponse.json(
      { error: 'Failed to analyze statement' },
      { status: 500 }
    );
  }
}
