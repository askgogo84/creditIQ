# Implementation-Plan

Verify date thresholds, retry deduplication and database permissions. Test malformed files, refunds, excluded categories, signed-in UX and regression suites. Apply the rewards tracker migration before the alerts migration. Apply the expert review migration before enabling `REWARDS_EXPERT_REVIEW_ENABLED`. Assign someone to check the admin queue before opening intake. Smoke-test alerts and replies with two test accounts before release.

## Provider requirements

| Capability | Requirement for launch |
| --- | --- |
| Automatic transaction sync | Confirm the regulated Financial Information User and Account Aggregator relationship, supported issuers and credit-card data coverage, purpose-bound consent and revocation. [RBI Account Aggregator directions](https://www.rbi.org.in/scripts/BS_ViewMasDirections.aspx?id=10598) |
| Card bill payments | Obtain CreditIQ’s BillPay onboarding, configured credit-card billers, production entitlements and settlement flow. Test pending, failed and duplicate payments and reconciliation in the partner sandbox. [Setu BillPay onboarding](https://docs.setu.co/payments/billpay/api-integration/quickstart) |
| Credit monitoring | Contract for a bureau product that explicitly supports consumer monitoring. Confirm permitted access, consent, report refresh, disputes and deletion. [TransUnion CIBIL API marketplace](https://apimarketplace.transunioncibil.com/) |
| Gift-card checkout | Contract for fulfilment and distribution. Confirm catalogue, pricing, fulfilment, retry and refund rules before checkout. [Pine Labs Qwikcilver](https://dashboard.qwikcilver.com/privacy-policy) |
| Loans | Establish the relationship with a regulated lender and confirm which activities CreditIQ may perform before taking applications or sharing data. [RBI Digital Lending Directions](https://www.rbi.org.in/scripts/FS_Notification.aspx?Id=12848) |
| Insurance | Confirm the authorised insurer or intermediary and permitted distribution and lead-handling activities before taking applications or sharing data. [IRDAI regulations](https://old.irdai.gov.in/ADMINCMS/cms/NormalData_Layout.aspx?mid=4.2.1&page=PageNo4133) |
