import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <Link href="/onboarding/step-1">
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Onboarding
            </Button>
          </Link>
        </div>

        <Card className="bg-card">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-bold text-foreground">Privacy Policy</CardTitle>
            <p className="text-muted-foreground">Last updated: July 30, 2025</p>
          </CardHeader>
          <CardContent className="space-y-8">
            <section>
              <h2 className="text-2xl font-semibold mb-4 text-foreground">1. Introduction</h2>
              <p className="text-foreground leading-relaxed mb-4">
                MoneyPal ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains
                how we collect, use, disclose, and safeguard your information when you use our financial management
                application and related services (the "Service").
              </p>
              <p className="text-foreground leading-relaxed">
                By using our Service, you agree to the collection and use of information in accordance with this policy.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4 text-foreground">2. Information We Collect</h2>

              <div className="mb-6">
                <h3 className="text-xl font-medium mb-3 text-foreground">2.1 Personal Information</h3>
                <p className="text-foreground leading-relaxed mb-3">
                  We collect the following personal information when you register for our Service:
                </p>
                <ul className="list-disc list-inside text-foreground space-y-2 ml-4">
                  <li>Full name</li>
                  <li>Email address</li>
                  <li>Phone number (optional, for WhatsApp notifications)</li>
                </ul>
              </div>

              <div className="mb-6">
                <h3 className="text-xl font-medium mb-3 text-foreground">2.2 Financial Data</h3>
                <p className="text-foreground leading-relaxed mb-3">
                  With your explicit consent, we access and process:
                </p>
                <ul className="list-disc list-inside text-foreground space-y-2 ml-4">
                  <li>Transaction emails from your email account (read-only access)</li>
                  <li>Bank statements and UPI transaction notifications</li>
                  <li>Shopping receipts and payment confirmations</li>
                  <li>Financial goals and budget preferences you set in the app</li>
                </ul>
              </div>

              <div>
                <h3 className="text-xl font-medium mb-3 text-foreground">2.3 Usage Data</h3>
                <p className="text-foreground leading-relaxed">
                  We automatically collect information about how you use our Service, including app interactions,
                  feature usage, and technical data such as device information and IP address.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4 text-foreground">3. How We Use Your Information</h2>
              <p className="text-foreground leading-relaxed mb-3">We use your information to:</p>
              <ul className="list-disc list-inside text-foreground space-y-2 ml-4">
                <li>Provide and maintain our financial management services</li>
                <li>Analyze your spending patterns and categorize transactions</li>
                <li>Send you budget alerts and goal progress notifications</li>
                <li>Improve our Service and develop new features</li>
                <li>Communicate with you about your account and our services</li>
                <li>Comply with legal obligations and prevent fraud</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4 text-foreground">4. Data Security</h2>
              <p className="text-foreground leading-relaxed mb-3">
                We implement industry-standard security measures to protect your information:
              </p>
              <ul className="list-disc list-inside text-foreground space-y-2 ml-4">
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
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4 text-foreground">5. Data Sharing and Disclosure</h2>
              <p className="text-foreground leading-relaxed mb-3">
                We do not sell, trade, or rent your personal information to third parties.
              </p>
              <p className="text-foreground leading-relaxed mb-3">
                We may share your information only in the following limited circumstances:
              </p>
              <ul className="list-disc list-inside text-foreground space-y-2 ml-4">
                <li>With your explicit consent</li>
                <li>To comply with legal obligations or court orders</li>
                <li>To protect our rights, property, or safety, or that of our users</li>
                <li>
                  With trusted service providers who assist in operating our Service (under strict confidentiality
                  agreements)
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4 text-foreground">6. Data Retention and Location</h2>

              <div className="mb-6">
                <h3 className="text-xl font-medium mb-3 text-foreground">6.1 Data Retention</h3>
                <p className="text-foreground leading-relaxed">
                  We retain your personal information only as long as necessary to provide our services and comply with
                  legal obligations. You can request deletion of your data at any time.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-medium mb-3 text-foreground">6.2 Data Location</h3>
                <p className="text-foreground leading-relaxed">
                  Your data is stored on secure servers located in India, in compliance with Indian data protection
                  laws.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4 text-foreground">7. Your Rights</h2>
              <p className="text-foreground leading-relaxed mb-3">
                Under Indian data protection laws, you have the right to:
              </p>
              <ul className="list-disc list-inside text-foreground space-y-2 ml-4">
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
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4 text-foreground">8. Email Access and Permissions</h2>
              <p className="text-foreground leading-relaxed mb-3">
                Our Service requires read-only access to your email to identify financial transactions. Here's what you
                should know:
              </p>
              <ul className="list-disc list-inside text-foreground space-y-2 ml-4">
                <li>We only scan for transaction-related emails (bank statements, UPI notifications, receipts)</li>
                <li>We do not read personal emails, drafts, or non-financial content</li>
                <li>You can revoke email access at any time through your account settings</li>
                <li>We use OAuth 2.0 for secure authentication - we never store your email password</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4 text-foreground">9. Cookies and Tracking</h2>
              <p className="text-foreground leading-relaxed mb-3">
                We use cookies and similar technologies to improve your experience:
              </p>
              <ul className="list-disc list-inside text-foreground space-y-2 ml-4 mb-3">
                <li>Essential cookies for app functionality</li>
                <li>Analytics cookies to understand usage patterns</li>
                <li>Preference cookies to remember your settings</li>
              </ul>
              <p className="text-foreground leading-relaxed">
                You can control cookie preferences through your browser settings.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4 text-foreground">10. Third-Party Services</h2>
              <p className="text-foreground leading-relaxed mb-3">
                Our Service may integrate with third-party services for enhanced functionality. These integrations are
                subject to their respective privacy policies:
              </p>
              <ul className="list-disc list-inside text-foreground space-y-2 ml-4">
                <li>Email providers (Gmail, Outlook) for transaction data access</li>
                <li>Cloud infrastructure providers for secure data storage</li>
                <li>Analytics services for app improvement</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4 text-foreground">11. Children's Privacy</h2>
              <p className="text-foreground leading-relaxed">
                Our Service is not intended for children under 18 years of age. We do not knowingly collect personal
                information from children under 18. If you become aware that a child has provided us with personal
                information, please contact us immediately.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4 text-foreground">12. Changes to This Privacy Policy</h2>
              <p className="text-foreground leading-relaxed mb-3">
                We may update this Privacy Policy from time to time. We will notify you of any changes by:
              </p>
              <ul className="list-disc list-inside text-foreground space-y-2 ml-4 mb-3">
                <li>Posting the new Privacy Policy on this page</li>
                <li>Sending you an email notification</li>
                <li>Providing an in-app notification</li>
              </ul>
              <p className="text-foreground leading-relaxed">
                Changes become effective immediately upon posting unless otherwise specified.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4 text-foreground">13. Compliance</h2>
              <p className="text-foreground leading-relaxed mb-3">
                MoneyPal complies with applicable Indian data protection laws, including:
              </p>
              <ul className="list-disc list-inside text-foreground space-y-2 ml-4">
                <li>Digital Personal Data Protection Act, 2023 (DPDP Act)</li>
                <li>Information Technology Act, 2000</li>
                <li>Reserve Bank of India guidelines for financial data handling</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4 text-foreground">14. Contact Us</h2>
              <p className="text-foreground leading-relaxed mb-4">
                If you have any questions about this Privacy Policy or our data practices, please contact us:
              </p>
              <div className="bg-muted p-4 rounded-lg space-y-2">
                <p className="text-foreground">
                  <strong>MoneyPal Privacy Team</strong>
                </p>
                <p className="text-foreground">Email: contactbalavicky@gmail.com</p>
                <p className="text-foreground">Phone: +91 8973810362</p>
                <p className="text-foreground">Address: MoneyPal, Bengaluru, Karnataka, India</p>
                <p className="text-foreground">
                  <strong>Data Protection Officer:</strong> For grievances related to data processing, contact our DPO
                  at contactbalavicky@gmail.com
                </p>
              </div>
            </section>

            <section className="border-t pt-6">
              <p className="text-foreground leading-relaxed font-medium text-center">
                This Privacy Policy is effective as of July 30, 2025. By using MoneyPal, you acknowledge that you have
                read and understood this Privacy Policy.
              </p>
            </section>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
