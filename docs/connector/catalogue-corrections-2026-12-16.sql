-- ============================================================================
-- CreditIQ catalogue corrections — issuer-verified 16 Dec 2026
-- RUN IN: Supabase SQL editor, project yazpphublutdodahfwvr (CreditIQ Consumer)
-- STATUS: NOT RUN. Review step 1's output before running step 2.
--
-- Why: the website reads these rows, so it still shows e.g. Axis Magnus for Burgundy
-- as free (₹0) when Axis charges ₹30,000. The connector already shows the corrected
-- values from lib/data/card-issuer-travel-terms.ts; this brings the website in line.
--
-- What this deliberately does NOT do:
--   * It does not touch last_verified. Only fees and forex were checked; the rows'
--     other fields (earn rates, category rewards, lounges) were not. Bumping the date
--     would claim the whole row was verified — the bulk-backfill problem again.
--   * It does not write any value the issuer check could not confirm (IDFC Wealth forex,
--     Marriott/Tata Neu forex, Pinnacle joining fee, the Diners Black waiver, which
--     differs between the Metal and original cards).
--   * It does not null out waivers the issuer says don't exist, in case a column is
--     NOT NULL. Fix those by hand if wanted.
--   * It does not deactivate Axis Vistara Infinite. Whether existing holders should
--     still find it on the site is a product call.
-- ============================================================================

-- STEP 1 — preview the current values (read-only)
select slug, name, annual_fee_inr, joining_fee_inr, fee_waiver_spend_inr, forex_markup_percent, last_verified
from public.cards
where slug in (
  'hdfc-regalia-gold','hdfc-diners-black','hdfc-diners-privilege','hdfc-marriott-bonvoy','tata-neu-infinity-hdfc',
  'axis-magnus-burgundy','axis-atlas','axis-reserve','axis-vistara-infinite',
  'icici-emeralde','icici-emeralde-private-metal','icici-sapphiro','sbi-elite',
  'idfc-first-wealth','sc-ultimate','indusind-pinnacle','au-zenith-plus'
)
order by slug;

-- STEP 2 — apply, inside a transaction
begin;

update public.cards set annual_fee_inr = 2500,  joining_fee_inr = 2500,  fee_waiver_spend_inr = 400000,  forex_markup_percent = 2    where slug = 'hdfc-regalia-gold';
update public.cards set annual_fee_inr = 10000, joining_fee_inr = 10000,                                forex_markup_percent = 2    where slug = 'hdfc-diners-black';
update public.cards set annual_fee_inr = 1000,  joining_fee_inr = 1000,  fee_waiver_spend_inr = 300000,  forex_markup_percent = 3.5  where slug = 'hdfc-diners-privilege';
update public.cards set annual_fee_inr = 3000,  joining_fee_inr = 3000                                                              where slug = 'hdfc-marriott-bonvoy';
update public.cards set annual_fee_inr = 1499,  joining_fee_inr = 1499,  fee_waiver_spend_inr = 300000                              where slug = 'tata-neu-infinity-hdfc';
update public.cards set annual_fee_inr = 30000, joining_fee_inr = 30000, fee_waiver_spend_inr = 3000000, forex_markup_percent = 2    where slug = 'axis-magnus-burgundy';
update public.cards set annual_fee_inr = 5000,  joining_fee_inr = 5000,                                 forex_markup_percent = 3.5  where slug = 'axis-atlas';
update public.cards set annual_fee_inr = 50000, joining_fee_inr = 50000, fee_waiver_spend_inr = 3500000, forex_markup_percent = 1.5  where slug = 'axis-reserve';
update public.cards set annual_fee_inr = 10000, joining_fee_inr = 10000,                                forex_markup_percent = 3.5  where slug = 'axis-vistara-infinite';
update public.cards set annual_fee_inr = 12499, joining_fee_inr = 12499, fee_waiver_spend_inr = 1000000, forex_markup_percent = 2    where slug in ('icici-emeralde','icici-emeralde-private-metal');
update public.cards set annual_fee_inr = 3500,  joining_fee_inr = 6500,  fee_waiver_spend_inr = 600000,  forex_markup_percent = 3.5  where slug = 'icici-sapphiro';
update public.cards set annual_fee_inr = 4999,  joining_fee_inr = 4999,  fee_waiver_spend_inr = 1000000, forex_markup_percent = 1.99 where slug = 'sbi-elite';
update public.cards set annual_fee_inr = 0,     joining_fee_inr = 0                                                                 where slug = 'idfc-first-wealth';
update public.cards set annual_fee_inr = 5000,  joining_fee_inr = 5000,                                 forex_markup_percent = 2    where slug = 'sc-ultimate';
update public.cards set annual_fee_inr = 0,                                                             forex_markup_percent = 3.5  where slug = 'indusind-pinnacle';
update public.cards set annual_fee_inr = 4999,  joining_fee_inr = 4999,  fee_waiver_spend_inr = 800000,  forex_markup_percent = 0.99 where slug = 'au-zenith-plus';

-- Re-run STEP 1 here and compare. Each update should have touched at least one row
-- (Emeralde touches two). If anything looks wrong:  rollback;   otherwise:
commit;
