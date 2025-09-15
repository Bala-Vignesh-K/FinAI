import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Check } from "lucide-react"
import Link from "next/link"

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background p-2 sm:p-4 pt-12">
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
            <CardTitle className="text-2xl sm:text-3xl font-bold text-money-green-600 dark:text-money-green-400">
              Privacy Policy
            </CardTitle>
            <p className="text-sm sm:text-base text-muted-foreground">Last updated: August 4, 2025</p>
          </CardHeader>
          <CardContent className="prose prose-gray dark:prose-invert max-w-none px-3 sm:px-6 text-sm sm:text-base">
            {/* The Highlights Section */}
            <div className="bg-money-green-50 dark:bg-money-green-900/20 p-3 sm:p-6 rounded-lg mb-6 sm:mb-8">
              <h2 className="text-xl sm:text-2xl font-bold text-money-green-600 dark:text-money-green-400 mb-3 sm:mb-4">
                The Highlights
              </h2>
              <p className="mb-4 sm:mb-6 text-xs sm:text-base text-gray-700 dark:text-gray-300">
                Your time is valuable, but so is your data. If you skip reading the entire privacy policy, here are the
                key points:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                <div className="flex items-start space-x-2 sm:space-x-3">
                  <Check className="h-4 w-4 sm:h-5 sm:w-5 text-money-green-600 dark:text-money-green-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-sm sm:text-base text-money-green-600 dark:text-money-green-400 mb-1 sm:mb-2">
                      Only Financial Data Stored
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                      We only store transaction details from financial emails like bank alerts and UPI notifications. We
                      never store entire emails or personal content.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-2 sm:space-x-3">
                  <Check className="h-4 w-4 sm:h-5 sm:w-5 text-money-green-600 dark:text-money-green-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-sm sm:text-base text-money-green-600 dark:text-money-green-400 mb-1 sm:mb-2">
                      Data Stays in India
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                      Your financial data is stored on secure servers in India, compliant with all local regulations.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-2 sm:space-x-3">
                  <Check className="h-4 w-4 sm:h-5 sm:w-5 text-money-green-600 dark:text-money-green-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-sm sm:text-base text-money-green-600 dark:text-money-green-400 mb-1 sm:mb-2">
                      Never Sold
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                      We never sell, trade, or rent your personal financial information to third parties. Period.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-2 sm:space-x-3">
                  <Check className="h-4 w-4 sm:h-5 sm:w-5 text-money-green-600 dark:text-money-green-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-sm sm:text-base text-money-green-600 dark:text-money-green-400 mb-1 sm:mb-2">
                      You Control Your Data
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                      Delete your data anytime, export it in common formats, or choose which accounts to connect.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <h2 className="text-xl sm:text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-3 sm:mb-4">
              1. Introduction
            </h2>
            <p className="mb-3 sm:mb-4">
              MoneyPal, operated by UnMay Global Private Limited ("we," "our," or "us") is committed to protecting your
              privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when
              you use our financial management application and related services (the "Service").
            </p>

            <p className="mb-3 sm:mb-4">
              <strong>About MoneyPal:</strong> We're a bootstrapped startup founded by Bala and Mouni from IIT Madras,
              building the financial coach we always wanted. We're funded by our own savings and your trust, not by
              selling your data.
            </p>

            <p className="mb-4 sm:mb-6">
              By using our Service, you agree to the collection and use of information in accordance with this policy.
            </p>

            <h2 className="text-xl sm:text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-3 sm:mb-4">
              2. Information We Collect
            </h2>

            <h3 className="text-lg sm:text-xl font-semibold mb-2 sm:mb-3">2.1 Personal Information</h3>
            <p className="mb-2 sm:mb-3">
              We collect the following personal information when you register for our Service:
            </p>
            <ul className="list-disc pl-4 sm:pl-6 mb-3 sm:mb-4">
              <li>Full name</li>
              <li>Email address</li>
              <li>Phone number (optional, for WhatsApp notifications)</li>
            </ul>

            <h3 className="text-lg sm:text-xl font-semibold mb-2 sm:mb-3">2.2 Financial Data (Email Analysis)</h3>
            <p className="mb-2 sm:mb-3">
              With your explicit consent, we access your email to identify financial transactions. However, we only
              extract and store specific transaction details from financial emails:
            </p>

            <h4 className="text-base sm:text-lg font-semibold mb-2 sm:mb-3">What We Store:</h4>
            <p className="mb-2 sm:mb-3">
              <strong>Important:</strong> We never store entire emails. We only extract and store transaction details
              such as:
            </p>
            <ul className="list-disc pl-4 sm:pl-6 mb-3 sm:mb-4">
              <li>Transaction amounts, dates, and merchant names from bank alerts</li>
              <li>Payment details from UPI notifications (PhonePe, Google Pay, Paytm, etc.)</li>
              <li>Purchase amounts and dates from credit card statements</li>
              <li>
                Order values and merchant details from e-commerce receipts (Amazon, Flipkart, Swiggy, Zomato, etc.)
              </li>
              <li>Investment amounts and fund details from investment confirmations</li>
              <li>Premium amounts from insurance receipts</li>
              <li>Bill amounts and due dates from utility confirmations</li>
            </ul>

            <h4 className="text-base sm:text-lg font-semibold mb-2 sm:mb-3">What We Never Store:</h4>
            <ul className="list-disc pl-4 sm:pl-6 mb-3 sm:mb-4">
              <li>Entire emails or email content</li>
              <li>Personal emails from friends, family, or colleagues</li>
              <li>Work-related emails</li>
              <li>Social media notifications</li>
              <li>Draft emails or sent emails</li>
              <li>Any non-financial content</li>
            </ul>

            <p className="mb-4 sm:mb-6">
              <strong>Data Minimization:</strong> We access your email to identify financial transactions, but we only
              extract and store the essential transaction details listed above. The entire email content is never stored
              in our systems.
            </p>

            <h3 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">2.3 AI Analysis Data</h3>
            <p className="mb-3">
              Our AI companions (MoneyPal, GoalsPal, and InsightsPal) analyze your stored financial data to provide
              personalized insights:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>
                <strong>MoneyPal AI:</strong> Analyzes spending patterns to answer tax, investment, and budgeting
                questions
              </li>
              <li>
                <strong>GoalsPal:</strong> Uses your income and expenses to create realistic financial goal plans
              </li>
              <li>
                <strong>InsightsPal:</strong> Identifies spending trends and provides actionable recommendations
              </li>
            </ul>

            <h4 className="text-lg font-semibold mb-3">AI Technology</h4>
            <p className="mb-6">
              Our AI companions are powered by OpenAI's GPT-4o-mini model. Your financial data is analyzed securely
              through OpenAI's API to generate personalized insights, with all data transmission encrypted and subject
              to strict usage policies.
            </p>

            <h3 className="text-xl font-semibold mb-3">2.4 Usage Data</h3>
            <p className="mb-6">
              We automatically collect information about how you use our Service, including app interactions, feature
              usage, and technical data such as device information and IP address.
            </p>

            <h3 className="text-xl font-semibold mb-3">Information We Collect</h3>
            <p className="mb-3">
              In addition to the details mentioned above, MoneyPal may collect the following categories of personal
              information:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>
                <strong>Identity Information:</strong> Name, email address, phone number, and account identifiers for
                login and verification purposes.
              </li>
              <li>
                <strong>Financial Data:</strong> Transaction details, merchant names, amounts, and other payment-related
                data extracted from user-provided sources (such as Gmail access or uploaded documents).
              </li>
              <li>
                <strong>Device and Technical Data:</strong> IP address, device type, operating system, and app usage
                statistics to maintain and improve our services.
              </li>
              <li>
                <strong>Location Data:</strong> If you enable location services, we may collect location coordinates for
                fraud detection and personalized insights.
              </li>
            </ul>

            <h4 className="text-lg font-semibold mb-3">Purpose of Collection:</h4>
            <p className="mb-6">
              We collect and process this information to provide you with financial tracking, insights, budgeting tools,
              fraud detection, and customer support, and to comply with applicable laws and regulations.
            </p>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              3. How We Use Your Information
            </h2>
            <p className="mb-3">We use your stored financial information to:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Automatically categorize your transactions (Food, Transport, Shopping, etc.)</li>
              <li>Provide personalized financial insights through our AI companions</li>
              <li>Send you budget alerts and goal progress notifications</li>
              <li>Generate spending reports and trend analysis</li>
              <li>Improve our Service and develop new features</li>
              <li>Communicate with you about your account and our services</li>
              <li>Comply with legal obligations and prevent fraud</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">Transaction Categorization</h3>
            <p className="mb-6">
              We use AI to automatically categorize your stored financial transactions into categories like Food &
              Dining, Transportation, Shopping, Entertainment, Bills & Utilities, Healthcare, and more. This helps you
              understand your spending patterns without manual entry.
            </p>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              4. Your Data Control & Rights
            </h2>

            <h3 className="text-xl font-semibold mb-3">4.1 Granular Permissions</h3>
            <p className="mb-4">You have full control over your data and can choose which email accounts to connect.</p>

            <h3 className="text-xl font-semibold mb-3">4.2 Data Export & Portability</h3>
            <p className="mb-4">
              You have the right to export your personal data in a commonly used format for transfer to another service
              provider.
            </p>

            <h3 className="text-xl font-semibold mb-3">4.3 Selective Data Deletion</h3>
            <p className="mb-3">You can delete specific types of data while keeping others:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Delete transaction history for specific time periods</li>
              <li>Remove data from particular banks or accounts</li>
              <li>Clear AI conversation history while keeping financial data</li>
              <li>Complete account deletion with data purge within 30 days</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">4.4 Your Legal Rights</h3>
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

            <h3 className="text-xl font-semibold mb-3">Your Rights Under Applicable Indian Law</h3>
            <p className="mb-3">
              As per the Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal
              Data or Information) Rules, 2011, and the Digital Personal Data Protection Act, 2023, you have the right
              to:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Access the personal data we hold about you.</li>
              <li>Request correction of any inaccurate or incomplete information.</li>
              <li>Request erasure of your personal data where applicable.</li>
              <li>Withdraw consent for processing your personal data at any time (this may limit some features).</li>
              <li>Lodge a complaint with our Grievance Officer regarding any concerns with our data practices.</li>
            </ul>
            <p className="mb-6">To exercise these rights, please email us at bala.vignesh@unmay.in.</p>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              5. Data Security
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
                in India
              </li>
              <li>
                <strong>Access Controls:</strong> Only 2 team members (founders) can access user data, with full audit
                logs
              </li>
              <li>
                <strong>Regular Audits:</strong> We conduct monthly security audits and vulnerability assessments
              </li>
              <li>
                <strong>OAuth 2.0:</strong> We use industry-standard OAuth for email authentication
              </li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">Data Storage Location</h3>
            <p className="mb-6">
              All personal and financial data is stored securely on Supabase servers physically located in Mumbai,
              India. We do not transfer your personal data outside India. This ensures compliance with Reserve Bank of
              India (RBI) guidelines for fintechs handling financial data.
            </p>

            <h3 className="text-xl font-semibold mb-3">Security Measures</h3>
            <p className="mb-6">
              We implement industry-standard encryption, access controls, and monitoring tools to protect your data from
              unauthorized access, alteration, or disclosure. All financial data is encrypted at rest and in transit.
              Access to sensitive personal data is restricted to authorized personnel only and is subject to audit
              logging.
            </p>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              6. Team Access & Transparency
            </h2>

            <h3 className="text-xl font-semibold mb-3">Who Can Access Your Data</h3>
            <p className="mb-3">As a small, bootstrapped startup, we maintain strict access controls:</p>
            <ul className="list-disc pl-6 mb-6">
              <li>
                <strong>Founders only:</strong> Only Bala and Mouni can access user data for support and development
              </li>
              <li>
                <strong>No third-party access:</strong> We don't share access with investors, advisors, or external
                parties
              </li>
              <li>
                <strong>Audit logs:</strong> Every data access is logged with timestamp and reason
              </li>
              <li>
                <strong>Purpose limitation:</strong> Data is accessed only for bug fixes, feature development, or user
                support
              </li>
            </ul>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              7. Third-Party Services
            </h2>
            <p className="mb-3">Our Service uses the following third-party services to provide our features:</p>

            <h3 className="text-xl font-semibold mb-3">AI Analysis</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>OpenAI GPT-4o-mini (Financial insights and AI chat)</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">Infrastructure</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>Supabase (Database and data storage)</li>
              <li>Vercel (Application hosting)</li>
            </ul>

            <p className="mb-6">
              All third-party services are subject to their respective privacy policies and our strict data sharing
              agreements. Your financial data shared with these services is encrypted and used only for providing
              MoneyPal's features.
            </p>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              8. Data Sharing and Disclosure
            </h2>
            <p className="mb-3">We do not sell, trade, or rent your personal information to third parties.</p>
            <p className="mb-3">We may share your information only in the following limited circumstances:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>With your explicit consent</li>
              <li>To comply with legal obligations or court orders</li>
              <li>To protect our rights, property, or safety, or that of our users</li>
              <li>
                With trusted service providers who assist in operating our Service (under strict confidentiality
                agreements)
              </li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">Acquisition Clause</h3>
            <p className="mb-6">
              If UnMay Global Private Limited is acquired or merges with another company, we will notify you at least 30
              days before your data is transferred. You'll have the option to delete your data before the transfer or
              opt-out of the acquisition.
            </p>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              9. Data Retention
            </h2>
            <p className="mb-3">We retain different types of data for specific periods:</p>
            <ul className="list-disc pl-6 mb-6">
              <li>
                <strong>Transaction Data:</strong> Retained for 7 years (as per Indian financial regulations)
              </li>
              <li>
                <strong>Personal Information:</strong> Retained until account deletion
              </li>
              <li>
                <strong>AI Conversation History:</strong> Retained for 2 years or until manually deleted
              </li>
              <li>
                <strong>Usage Analytics:</strong> Anonymized and retained for 3 years
              </li>
              <li>
                <strong>Support Communications:</strong> Retained for 1 year after resolution
              </li>
            </ul>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              10. Email Access and Permissions
            </h2>
            <p className="mb-3">
              Our Service requires access to your email to identify financial transactions. Here's what you should know:
            </p>
            <ul className="list-disc pl-6 mb-6">
              <li>
                We access your email to identify financial transactions, but only extract and store transaction details
              </li>
              <li>
                We never store entire emails - only specific transaction information like amounts, dates, and merchant
                names
              </li>
              <li>Personal emails, work emails, and non-financial content are never stored</li>
              <li>You can revoke email access at any time through your account settings</li>
              <li>We use OAuth 2.0 for secure authentication - we never store your email password</li>
              <li>All stored financial data is encrypted on secure servers in India</li>
            </ul>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              11. Incident Response
            </h2>
            <p className="mb-3">In the unlikely event of a data breach or security incident:</p>
            <ul className="list-disc pl-6 mb-6">
              <li>We will notify affected users within 72 hours</li>
              <li>We will report to relevant authorities as required by law</li>
              <li>We will provide clear information about what data was affected</li>
              <li>We will implement additional security measures to prevent future incidents</li>
            </ul>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              12. Cookies and Tracking
            </h2>
            <p className="mb-3">We use cookies and similar technologies to improve your experience:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Essential cookies for app functionality</li>
              <li>Analytics cookies to understand usage patterns (anonymized)</li>
              <li>Preference cookies to remember your settings</li>
            </ul>
            <p className="mb-6">You can control cookie preferences through your browser settings.</p>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              13. Children's Privacy
            </h2>
            <p className="mb-6">
              Our Service is not intended for children under 18 years of age. We do not knowingly collect personal
              information from children under 18. If you become aware that a child has provided us with personal
              information, please contact us immediately.
            </p>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              14. Changes to This Privacy Policy
            </h2>
            <p className="mb-3">
              We may update this Privacy Policy from time to time. We will notify you of any changes by:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Posting the new Privacy Policy on this page</li>
              <li>Sending you an email notification</li>
              <li>Providing an in-app notification</li>
              <li>Highlighting changes in our "What's New" section</li>
            </ul>
            <p className="mb-6">Changes become effective immediately upon posting unless otherwise specified.</p>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              15. Compliance
            </h2>
            <p className="mb-3">
              UnMay Global Private Limited complies with applicable Indian data protection laws, including:
            </p>
            <ul className="list-disc pl-6 mb-6">
              <li>Digital Personal Data Protection Act, 2023 (DPDP Act)</li>
              <li>Information Technology Act, 2000</li>
              <li>Reserve Bank of India guidelines for financial data handling</li>
              <li>Payment and Settlement Systems Act, 2007</li>
            </ul>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              16. Grievance Redressal
            </h2>
            <p className="mb-3">
              In compliance with Indian IT Act SPDI Rules and DPDP Act requirements, we have appointed a Grievance
              Officer to address any complaints or concerns you may have regarding the processing of your personal data.
            </p>
            <div className="bg-money-green-50 dark:bg-money-green-900/20 p-4 rounded-lg mb-6">
              <p className="mb-2">
                <strong>Grievance Officer:</strong> Bala Vignesh K
              </p>
              <p className="mb-2">
                <strong>Email:</strong> bala.vignesh@unmay.in
              </p>
              <p>
                <strong>Response Time:</strong> Within 15 business days from the date of receipt of your grievance.
              </p>
            </div>

            <h2 className="text-2xl font-semibold text-money-green-600 dark:text-money-green-400 mb-4">
              17. Contact Us
            </h2>
            <p className="mb-3">
              If you have any questions about this Privacy Policy or our data practices, please contact us:
            </p>
            <div className="bg-money-green-50 dark:bg-money-green-900/20 p-4 rounded-lg mb-6">
              <p className="mb-2">
                <strong>UnMay Global Private Limited - Privacy Team</strong>
              </p>
              <p className="mb-2">
                <strong>Email:</strong> bala.vignesh@unmay.in
              </p>
              <p className="mb-2">
                <strong>Phone:</strong> +91 8973810362
              </p>
              <p>
                <strong>Address:</strong> UnMay Global Private Limited, Bengaluru, Karnataka, India
              </p>
            </div>

            <div className="bg-gray-50 dark:bg-gray-800 p-3 sm:p-4 rounded-lg">
              <p className="text-xs sm:text-sm text-muted-foreground">
                This Privacy Policy is effective as of August 4, 2025. By using MoneyPal, you acknowledge that you have
                read and understood this Privacy Policy.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
