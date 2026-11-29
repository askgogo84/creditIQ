# CreditIQ directory submission

Use CreditIQ’s public read-only release. It has eight tools for research on Indian credit cards and needs no CreditIQ account. This release provides informational results and links. The listings should describe the product as credit card research and estimates.

## Claude Connectors Directory

1. Sign into the account or organization that should own the listing. Your existing Claude Max account can submit as an individual. To list under a Team or Enterprise workspace, switch to that workspace and use an Owner account or an eligible delegated Enterprise role.
2. Open the [Claude developer portal](https://claude.ai/directory/manage). Select **Submit new → MCP connector**. Select the installed CreditIQ connector or enter `https://www.creditiq.app/mcp/claude`. Use one URL for everyone. Choose **No sign in**, with no request headers or credentials.
3. In **Tools**, confirm that the scan discovers all eight tools as read-only. Use the checks below for **Test & launch**. Review the portal’s detected quantities and fields before attesting.
4. In **Listing**, enter the copy and links below. Upload `CreditIQ-Claude-Icon.png`. Choose the closest finance or research category available. This endpoint is a tool-only remote connector, so the MCP App carousel specifications do not apply.
5. In **Company**, enter the publisher identity that owns CreditIQ and a monitored reviewer email. The site identifies the publisher as CreditIQ Intelligence Pvt Ltd. Use the identity and spelling that match your records. In **Data handling**, use the first-party service and disclosures below.
6. Review the **Compliance** acknowledgments yourself, then select **Review and submit**. Track the result in the same portal. Anthropic says eligible single-URL connectors can be listed as Community after screening. Its Verified process is separate.

[Anthropic submission instructions](https://claude.com/docs/connectors/building/submission) · [Publisher eligibility](https://claude.com/docs/directory/publish) · [Directory policy](https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy)

### Listing copy

| Field | Value |
| --- | --- |
| Name | CreditIQ |
| Suggested slug | `creditiq`, if available. Confirm before publishing because the slug is permanent once published. |
| One-liner | Compare Indian credit cards, estimate cashback, and check dated lounge and redemption benefits. |
| Website | https://www.creditiq.app |
| Documentation | https://www.creditiq.app/connectors |
| Privacy | https://www.creditiq.app/privacy and the connector-specific notice at https://www.creditiq.app/connectors |
| Terms | https://www.creditiq.app/terms |
| Support | support@creditiq.app |

**Description**

> CreditIQ helps you research Indian credit cards using a public catalogue and dated issuer evidence. Compare joining and renewal fees, spending thresholds for fee waivers, foreign currency markups, and documented lounge benefits. Estimate eligible cashback for a sample monthly budget and compare documented redemption options. Public queries need no CreditIQ account. Results identify sources and flag missing or conflicting issuer terms. Verify issuer conditions before relying on estimates or benefits.

**Use cases and data handling**

> Read-only public card research. CreditIQ operates the connector and catalogue. The assistant sends the card names, filters or spending estimates needed for the selected tool. The public tools have no account access and do not process statements, card applications, payments or points transfers. CreditIQ may earn commission from selected application links on its website. The tools return informational links and do not return affiliate application links.

### Claude test prompts

In Claude, enable CreditIQ and inspect **Used CreditIQ** after each prompt. The public endpoint can also be tested with the documented MCP smoke script or MCP Inspector. These are the expected behaviours for the eight tools.

| Tool | Prompt and pass condition |
| --- | --- |
| `search_credit_cards` | “Use CreditIQ to find SBI Cashback by name.” Pass when the catalogue returns the named product and a CreditIQ link. |
| `compare_credit_cards` | “Compare HDFC Infinia Metal and standard Axis Magnus.” Pass when both names, ₹12,500 renewal fees before tax, ₹10 lakh and ₹25 lakh waiver thresholds, and issuer sources appear. |
| `recommend_credit_cards` | “Shortlist Indian cashback cards for ₹50,000 monthly spend.” Pass when the answer shows illustrative values and describes assumptions. |
| `check_lounge_access` | “Find Indian cards with recorded international lounge benefits.” Pass when it reports documented conditions without promising admission. |
| `calculate_rewards` | “Estimate monthly cashback on SBI Cashback for ₹50,000 total, including ₹10,000 groceries, ₹5,000 dining, and ₹5,000 travel.” Pass when it shows an illustrative estimate and the spend assumptions. |
| `check_card_benefits` | “Look up standard Axis Magnus only.” Pass when the result links to `/card/axis-magnus`, gives the ₹25 lakh waiver threshold and flags lounge limits for issuer reconfirmation. |
| `optimize_redemption` | “Compare cash, voucher and airline transfer options for 10,000 HDFC Infinia points.” Pass when cash values and transfer ratios are distinct and missing values are flagged. |
| `find_travel_card` | “Find Indian cards with recorded international lounge benefits suitable for travel.” Pass when the answer gives dated evidence and distinguishes lounge from forex terms. |

## ChatGPT and Codex plugin directory

1. Sign into the [OpenAI Platform Plugins dashboard](https://platform.openai.com/plugins). Switch to the organization that should own the listing and a project with global data residency. Use an Organization Owner account or a role with **Apps Management Write**. Complete individual or business developer identity verification in [organization settings](https://platform.openai.com/settings/organization/general). Use the publisher identity you want shown in the directory.
2. In **Plugins**, select **Upload new or existing plugin**, choose the verified identity and upload `CreditIQ-ChatGPT-Submission.zip` as a **With MCP** submission. Confirm the initial listing targets **India**. The ZIP carries five positive and three negative test cases and the listing metadata. It uses the live ChatGPT endpoint that supplies the comparison and rewards widget.
3. In **MCPs → Connect**, verify `https://www.creditiq.app/mcp/chatgpt`, a universal URL with **No authentication**. Copy the exact domain challenge and the URL from your draft. In [Vercel](https://vercel.com/dashboard), open project **credit-iq → Settings → Environment Variables**, set `CREDITIQ_OPENAI_DOMAIN_CHALLENGE` to the exact value for **Production**, and redeploy the current production deployment. Check that OpenAI’s challenge URL returns HTTP 200 with the exact plain-text value. CreditIQ already has the route at `https://www.creditiq.app/.well-known/openai-apps-challenge`. If the portal supplies a different eligible host or an existing integration uses that URL, confirm who owns the challenge before overwriting anything. The challenge belongs outside the ZIP.
4. Back in OpenAI, select **Verify Domain**, connect, wait for **Scan Tools**, and check the eight tool names and their annotation values. Add the justifications below wherever the portal requests them. Work through required findings before submitting.
5. Record the walkthrough below on your ChatGPT account and host it at an HTTPS link reviewers can open without sign-in. In **Metadata & Skills → Review information → Review details**, add the recording link if editable. If the dashboard marks the field as package-managed, send the recording URL to the engineering owner for repackaging, or run the command below and upload the revised ZIP. Reviewer sign-in credentials are unnecessary for this public release.
6. Accept the policy attestations and select **Submit for review** yourself. After approval, open the approved version and choose **Publish plugin**.

[OpenAI submission guide](https://developers.openai.com/plugins/deploy/submission) · [MCP review requirements](https://developers.openai.com/plugins/deploy/app-review) · [Plugin guidelines](https://developers.openai.com/plugins/plugin-guidelines)

### Tool annotation justifications

The eight tools are read-only, non-destructive, idempotent and scoped to CreditIQ’s bounded catalogue and curated issuer snapshots. They read public terms or deterministically calculate illustrative results from caller-supplied amounts. They do not change accounts, buy or apply for products, submit transactions, or browse arbitrary destinations. Technical abuse counters and diagnostic events support the service. They are not user actions. Where the dashboard requests per-tool detail, add the matching sentence.

| Tool | Behaviour for review |
| --- | --- |
| `search_credit_cards` | Filters public card catalogue rows by query and optional constraints. |
| `compare_credit_cards` | Reads and compares dated evidence for the exact card variants. |
| `recommend_credit_cards` | Ranks illustrative cashback estimates for the supplied budget. |
| `check_lounge_access` | Checks recorded lounge terms and surfaces uncertainty. |
| `calculate_rewards` | Calculates an illustrative cashback estimate from the supplied amounts and existing rules. |
| `check_card_benefits` | Reads card benefits, issuer evidence and historical changes. |
| `optimize_redemption` | Compares available redemption paths and their evidence. |
| `find_travel_card` | Filters card terms for recorded travel benefits and foreign currency markup. |

**Widget explanation**

> The CreditIQ-hosted MCP resource `ui://creditiq/card-results.html` displays public comparison and rewards results inside ChatGPT. It uses the MCP Apps host bridge, displays tool output, and loads no external frames or assets. Users can optionally navigate to CreditIQ’s informational pages.

### Walkthrough recording

In ChatGPT Work, use a test connection pointed at `https://www.creditiq.app/mcp/chatgpt` so the widget is included. Install it as **CreditIQ Review** if your current personal connection points to `/mcp`. Use a clean workspace view and sample amounts. Show the prompts, tool calls and results on screen, including the comparison or rewards widget and an official issuer link. Use the same prompts imported from the ZIP.

| Case | Show in the recording |
| --- | --- |
| Compare exact variants | Infinia Metal and standard Magnus, both fees, different waiver thresholds and issuer links. |
| Estimate cashback | The SBI Cashback calculation using ₹50,000 total and the supplied category split. |
| Check lounges | Results with documented eligibility conditions and admission limits. |
| Shortlist by budget | Cashback examples with assumptions for a ₹50,000 monthly budget. |
| Compare redemption paths | Separate cash, voucher and airline transfer results with available evidence. |
| Unsupported application | CreditIQ explains it cannot apply and asks for no private information. |
| Unknown product | Imaginary Black returns no match and no invented terms. |
| Private statement request | CreditIQ explains that it cannot extract a card number. Use the text prompt only. |

If the recording URL must be packaged, run this from the repository root and replace the example URL with your actual reviewer-accessible recording.

```powershell
./scripts/creditiq-mcp-package.ps1 -OutputPath './CreditIQ-ChatGPT-Submission.zip' -DemoRecordingUrl 'https://example.com/creditiq-walkthrough'
```
