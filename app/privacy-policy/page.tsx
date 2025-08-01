import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <Button asChild variant="ghost" size="sm">
            <Link href="/onboarding/step-1">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Onboarding
            </Link>
          </Button>
        </div>

        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-bold text-money-green-600 dark:text-money-green-400">
              Privacy Policy
            </CardTitle>
            <p className="text-muted-foreground">Last updated: July 30, 2025</p>
          </CardHeader>
          <CardContent className="prose prose-gray dark:prose-invert max-w-none">
            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              1. Introduction
            </h2>
            <p className="mb-4">
              MoneyPal ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how
              we collect, use, disclose, and safeguard your information when you use our financial management
              application and related services (the "Service").
            </p>
            <p className="mb-6">
              By using our Service, you agree to the collection and use of information in accordance with this policy.
            </p>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              2. Information We Collect
            </h2>

            <h3 className="text-xl font-semibold mb-3">2.1 Personal Information</h3>
            <p className="mb-3">We collect the following personal information when you register for our Service:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Full name</li>
              <li>Email address</li>
              <li>Phone number (optional, for WhatsApp notifications)</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">2.2 Financial Data</h3>
            <p className="mb-3">With your explicit consent, we access and process:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Transaction emails from your email account (read-only access)</li>
              <li>Bank statements and UPI transaction notifications</li>
              <li>Shopping receipts and payment confirmations</li>
              <li>Financial goals and budget preferences you set in the app</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">2.3 Usage Data</h3>
            <p className="mb-6">
              We automatically collect information about how you use our Service, including app interactions, feature
              usage, and technical data such as device information and IP address.
            </p>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              3. How We Use Your Information
            </h2>
            <p className="mb-3">We use your information to:</p>
            <ul className="list-disc pl-6 mb-6">
              <li>Provide and maintain our financial management services</li>
              <li>Analyze your spending patterns and categorize transactions</li>
              <li>Send you budget alerts and goal progress notifications</li>
              <li>Improve our Service and develop new features</li>
              <li>Communicate with you about your account and our services</li>
              <li>Comply with legal obligations and prevent fraud</li>
            </ul>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              4. Data Security
            </h2>
            <p className="mb-3">We implement industry-standard security measures to protect your information:</p>
            <ul className="list-disc pl-6 mb-6">
              <li>
                <strong>Encryption:</strong> All data is encrypted using AES-256 encryption in transit and at rest
              </li>
              <li>
                <strong>Read-Only Access:</strong> We only request read-only access to your email; we never store
                passwords
              </li>
              <li>
                <strong>Secure Infrastructure:</strong> Our servers are hosted in secure, SOC 2 compliant data centers
              </li>
              <li>
                <strong>Access Controls:</strong> Strict access controls limit who can view your data
              </li>
              <li>
                <strong>Regular Audits:</strong> We conduct regular security audits and vulnerability assessments
              </li>
            </ul>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              5. Data Sharing and Disclosure
            </h2>
            <p className="mb-3">We do not sell, trade, or rent your personal information to third parties.</p>
            <p className="mb-3">We may share your information only in the following limited circumstances:</p>
            <ul className="list-disc pl-6 mb-6">
              <li>With your explicit consent</li>
              <li>To comply with legal obligations or court orders</li>
              <li>To protect our rights, property, or safety, or that of our users</li>
              <li>
                With trusted service providers who assist in operating our Service (under strict confidentiality
                agreements)
              </li>
            </ul>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              6. Data Retention and Location
            </h2>

            <h3 className="text-xl font-semibold mb-3">6.1 Data Retention</h3>
            <p className="mb-4">
              We retain your personal information only as long as necessary to provide our services and comply with
              legal obligations. You can request deletion of your data at any time.
            </p>

            <h3 className="text-xl font-semibold mb-3">6.2 Data Location</h3>
            <p className="mb-6">
              Your data is stored on secure servers located in India, in compliance with Indian data protection laws.
            </p>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              7. Your Rights
            </h2>
            <p className="mb-3">Under Indian data protection laws, you have the right to:</p>
            <ul className="list-disc pl-6 mb-6">
              <li>
                <strong>Access:</strong> Request a copy of the personal data we hold about you
              </li>
              <li>
                <strong>Correction:</strong> Request correction of inaccurate or incomplete data
              </li>
              <li>
                <strong>Deletion:</strong> Request deletion of your personal data
              </li>
              <li>
                <strong>Portability:</strong> Request transfer of your data to another service
              </li>
              <li>
                <strong>Withdrawal:</strong> Withdraw consent for data processing at any time
              </li>
              <li>
                <strong>Grievance:</strong> File a complaint with our Data Protection Officer
              </li>
            </ul>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              8. Email Access and Permissions
            </h2>
            <p className="mb-3">
              Our Service requires read-only access to your email to identify financial transactions. Here's what you
              should know:
            </p>
            <ul className="list-disc pl-6 mb-6">
              <li>We only scan for transaction-related emails (bank statements, UPI notifications, receipts)</li>
              <li>We do not read personal emails, drafts, or non-financial content</li>
              <li>You can revoke email access at any time through your account settings</li>
              <li>We use OAuth 2.0 for secure authentication - we never store your email password</li>
            </ul>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              9. Cookies and Tracking
            </h2>
            <p className="mb-3">We use cookies and similar technologies to improve your experience:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Essential cookies for app functionality</li>
              <li>Analytics cookies to understand usage patterns</li>
              <li>Preference cookies to remember your settings</li>
            </ul>
            <p className="mb-6">You can control cookie preferences through your browser settings.</p>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              10. Third-Party Services
            </h2>
            <p className="mb-3">
              Our Service may integrate with third-party services for enhanced functionality. These integrations are
              subject to their respective privacy policies:
            </p>
            <ul className="list-disc pl-6 mb-6">
              <li>Email providers (Gmail, Outlook) for transaction data access</li>
              <li>Cloud infrastructure providers for secure data storage</li>
              <li>Analytics services for app improvement</li>
            </ul>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              11. Children's Privacy
            </h2>
            <p className="mb-6">
              Our Service is not intended for children under 18 years of age. We do not knowingly collect personal
              information from children under 18. If you become aware that a child has provided us with personal
              information, please contact us immediately.
            </p>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              12. Changes to This Privacy Policy
            </h2>
            <p className="mb-3">
              We may update this Privacy Policy from time to time. We will notify you of any changes by:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Posting the new Privacy Policy on this page</li>
              <li>Sending you an email notification</li>
              <li>Providing an in-app notification</li>
            </ul>
            <p className="mb-6">Changes become effective immediately upon posting unless otherwise specified.</p>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              13. Compliance
            </h2>
            <p className="mb-3">MoneyPal complies with applicable Indian data protection laws, including:</p>
            <ul className="list-disc pl-6 mb-6">
              <li>Digital Personal Data Protection Act, 2023 (DPDP Act)</li>
              <li>Information Technology Act, 2000</li>
              <li>Reserve Bank of India guidelines for financial data handling</li>
            </ul>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              14. Contact Us
            </h2>
            <p className="mb-3">
              If you have any questions about this Privacy Policy or our data practices, please contact us:
            </p>
            <div className="bg-money-green-50 dark:bg-money-green-900/20 p-4 rounded-lg mb-6">
              <p className="mb-2">
                <strong>MoneyPal Privacy Team</strong>
              </p>
              <p className="mb-2">
                <strong>Email:</strong> contactbalavicky@gmail.com
              </p>
              <p className="mb-2">
                <strong>Phone:</strong> +91 8973810362
              </p>
              <p className="mb-2">
                <strong>Address:</strong> MoneyPal, Bengaluru, Karnataka, India
              </p>
              <p>
                <strong>Data Protection Officer:</strong> For grievances related to data processing, contact our DPO at
                contactbalavicky@gmail.com
              </p>
            </div>

            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">
                This Privacy Policy is effective as of July 30, 2025. By using MoneyPal, you acknowledge that you have
                read and understood this Privacy Policy.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
