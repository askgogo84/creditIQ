import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Check Your CIBIL Credit Report | CreditIQ',
  description: 'Find the official TransUnion CIBIL score and report, and learn what to review before applying for an Indian credit card.',
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
