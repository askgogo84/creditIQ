# Rewards workspace

Help Indian cardholders decide what to spend on and what to act on before rewards expire. CreditIQ differentiates between issuer evidence, statement-derived data and self-entered figures.

SaveSage publicly describes portfolio and loyalty management, card recommendations, expiry notifications, spend tracking, points travel, AI, consultations, gift cards, payments, credit monitoring, loans and insurance. Its App Store listing and developer release notes document the app features. [SaveSage](https://savesage.club/) · [Developer listing and release notes](https://apps.apple.com/in/app/savesage-credit-card-points/id6736468204)

| Customer job | CreditIQ capability and gap | Result in this release |
| --- | --- | --- |
| Find and compare cards | Public catalogue, comparison, card finder and spend optimizer already exist. The spend optimizer uses a model for its catalogue comparison. | Adds a separate deterministic comparison for SBI Cashback, Flipkart Axis and Amazon Pay ICICI. It models issuer caps and states the payout type. |
| Manage a portfolio and avoid missed dates | The wallet distinguishes statement-derived and self-entered balances. Users lacked a single place to record due dates and targets. | Adds synced bills, fee waivers, spend milestones and points expiry. Statement expiries retain their provenance. Users can export a date to their calendar. |
| Track spending | Statement tools read selected financial fields. Portfolio-wide transaction sync and automatic eligible-spend progress were not established. | Supports manual eligible spend and scenario inputs. Automatic tracking requires a consented data source and transaction eligibility rules. |
| Track airline and hotel balances | The old tracker used device-local balances, static point valuations and ageing programme descriptions. | Preserves existing local balances and keeps them in their original programmes. Uses programme links and optional user-entered expiry dates. |
| Use points for travel and access lounges | Existing trip planner, redemption, transfer-partner pages, lounge guide, CIRA and card-change feed. | Links the relevant tools from Rewards. |
| Check credit and pay bills | Credit guide links existed. The verified bureau report, payment rails and settlement are provider relationships. | Uses the official CIBIL handoff and RBI repayment guidance. The bill tracker is separate from payment execution. |
| Buy gift cards, get human advice or access lending and insurance | CreditIQ has a travel concierge and a research pilot. Those do not establish gift-card inventory, a financial advisory service or regulated product access. | Requires verified partner, consent, terms, reconciliation or staffed operations as applicable. |

The comparison uses a repeat-month assumption and covers the three cards whose rules are currently modelled. [SBI Card FAQ](https://www.sbicard.com/en/faq/cashback-sbi-card-faq.page) · [Axis Bank product terms](https://www.axis.bank.in/cards/credit-card/flipkart-axisbank-credit-card) · [ICICI Bank terms summary](https://www.icici.bank.in/about-us/news-room/2025/amazon-pay-and-icici-bank-renew-partnership-enhance-indias-most-adopted-co-branded-credit-card)
