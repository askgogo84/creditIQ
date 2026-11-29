
import type { Metadata } from 'next'
import Link from 'next/link'
import { ReferralPreference } from './ReferralPreference'

export const metadata: Metadata = {
  title: 'CreditIQ connectors',
  description: 'Use CreditIQ card comparisons and dated rewards evidence in MCP-compatible assistants.',
}

export default function ConnectorsPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-14">
      <h1 className="mb-4 text-3xl font-semibold">CreditIQ connectors</h1>
      <p className="mb-5">Search Indian credit cards, compare fees, estimate rewards and check dated lounge and redemption terms in an MCP-compatible assistant.</p>
      <section className="mb-6 space-y-3" aria-labelledby="connector-setup">
        <h2 className="text-xl font-semibold" id="connector-setup">Connect CreditIQ</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>In Claude, add a custom connector with <code>https://www.creditiq.app/mcp/claude</code> and choose No sign in.</li>
          <li>In ChatGPT Plugins, add a custom MCP server with <code>https://www.creditiq.app/mcp/chatgpt</code> and choose No authentication. Connect the plugin and select CreditIQ in a new Work chat.</li>
        </ul>
        <p>Try asking CreditIQ to compare HDFC Infinia Metal and standard Axis Magnus by renewal fee, waiver threshold and issuer sources.</p>
      </section>
      <p className="mb-4">Public queries need no CreditIQ account. Your assistant sends the card names, preferences and spending estimates needed for a tool call to CreditIQ. Use rounded spending estimates and keep statements, card numbers and credentials out of chat.</p>
      <p className="mb-4">Vercel hosts the connector and Supabase provides the public card catalogue and abuse counters. The counters use a daily rotating digest of the request IP, expire after one minute and are pruned after expiry through normal request processing. CreditIQ’s connector diagnostics record tool names, result categories, timing and distribution channel under the hosting project’s log retention settings. Those diagnostics omit tool inputs, response contents and account identifiers. Referral links carry the distribution channel, and you can turn off aggregate referral counts in this browser.</p>
      <p className="mb-4">To disconnect CreditIQ, remove it in your assistant’s connector settings. For privacy and deletion requests, contact <a href="mailto:privacy@creditiq.app">privacy@creditiq.app</a>.</p>
      <p className="mb-4">Reward estimates and recorded benefits depend on current issuer terms. CreditIQ may earn compensation from selected application links on its website.</p>
      <ReferralPreference />
      <nav className="flex flex-wrap gap-4 underline" aria-label="CreditIQ connector resources">
        <Link href="/cards">Browse cards</Link>
        <Link href="/privacy">Privacy policy</Link>
        <Link href="/terms">Terms of service</Link>
        <a href="mailto:support@creditiq.app">Connector support</a>
      </nav>
    </main>
  )
}
