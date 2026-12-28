import { Metadata } from 'next';
import PrivacyView from '@/components/legal/privacy-view';

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Learn how Lazyfolio collects, uses, and protects your personal data when building your developer portfolio.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPage() {
  return <PrivacyView />;
}