import { Link } from 'react-router-dom';
import { MapPin, ArrowLeft } from 'lucide-react';

const Section = ({ title, children }) => (
  <div className="mb-8">
    <h2 className="text-xl font-bold text-gray-900 mb-3">{title}</h2>
    <div className="text-gray-600 space-y-2 leading-relaxed">{children}</div>
  </div>
);

const PrivacyPolicy = () => (
  <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50">
    <div className="max-w-3xl mx-auto px-4 py-12">

      <div className="flex items-center gap-3 mb-8">
        <Link to="/get-started" className="flex items-center gap-2 text-orange-600 hover:text-orange-700 font-medium">
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 md:p-12">
        <div className="flex items-center gap-3 mb-2">
          <MapPin className="w-7 h-7 text-orange-600" />
          <span className="text-xl font-bold text-orange-600">GoToGuide</span>
        </div>
        <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Privacy Policy</h1>
        <p className="text-sm text-gray-400 mb-8">Last updated: April 2026</p>

        <Section title="1. Who We Are">
          <p>GoToGuide ("we", "us", "our") is a tour booking platform connecting tourists with local guides in Nepal. We are committed to protecting your personal information.</p>
          <p>Data controller: GoToGuide, Kathmandu, Nepal. Contact: <a href="mailto:privacy@gotoguide.com" className="text-orange-600 hover:underline">privacy@gotoguide.com</a></p>
        </Section>

        <Section title="2. Information We Collect">
          <p><strong>Account information:</strong> name, email address, phone number, profile photo, date of birth, city, country.</p>
          <p><strong>Guide-specific:</strong> government-issued ID, guide licence, certificates — collected only for verification and stored securely.</p>
          <p><strong>Booking data:</strong> tour bookings, payment method type (we do not store full card numbers), transaction references, booking history.</p>
          <p><strong>Communications:</strong> messages sent between tourists and guides through our messaging system.</p>
          <p><strong>Usage data:</strong> pages visited, device type, browser, IP address, access times — collected automatically via server logs.</p>
        </Section>

        <Section title="3. How We Use Your Information">
          <ul className="list-disc list-inside pl-4 space-y-1">
            <li>To create and manage your account</li>
            <li>To process bookings and payments</li>
            <li>To verify guide credentials and identity</li>
            <li>To send booking confirmations, receipts, and important service updates</li>
            <li>To display reviews and tour listings</li>
            <li>To detect fraud and ensure platform security</li>
            <li>To comply with legal obligations</li>
          </ul>
          <p>We do not use your data for advertising or sell it to third parties.</p>
        </Section>

        <Section title="4. Payment Information">
          <p>Payments are processed by Khalti, PayPal, and Stripe. These processors handle your payment credentials directly — GoToGuide only stores transaction reference IDs and amounts. Please review each processor's privacy policy for details on how they handle payment data.</p>
        </Section>

        <Section title="5. Sharing Your Information">
          <p>We share your information only in the following circumstances:</p>
          <ul className="list-disc list-inside pl-4 space-y-1">
            <li><strong>With guides you book:</strong> your name, phone number, and booking details are shared with your guide to facilitate the tour</li>
            <li><strong>With tourists who book you:</strong> guides' name, phone, and tour details are shared with tourists</li>
            <li><strong>Service providers:</strong> email delivery (Nodemailer), cloud storage for uploaded documents</li>
            <li><strong>Legal requirements:</strong> if required by law or to protect platform safety</li>
          </ul>
        </Section>

        <Section title="6. Data Retention">
          <p>We retain your account data for as long as your account is active. If you delete your account, personal data is anonymised within 30 days. Booking and financial records are retained for 7 years to comply with tax and accounting regulations.</p>
          <p>Guide verification documents are deleted within 90 days of account deletion.</p>
        </Section>

        <Section title="7. Your Rights">
          <p>You have the right to:</p>
          <ul className="list-disc list-inside pl-4 space-y-1">
            <li><strong>Access</strong> — request a copy of your personal data</li>
            <li><strong>Correction</strong> — update inaccurate information via your profile settings</li>
            <li><strong>Deletion</strong> — request account deletion (subject to retention requirements above)</li>
            <li><strong>Portability</strong> — receive your data in a machine-readable format</li>
            <li><strong>Objection</strong> — object to processing in certain circumstances</li>
          </ul>
          <p>To exercise any of these rights, email <a href="mailto:privacy@gotoguide.com" className="text-orange-600 hover:underline">privacy@gotoguide.com</a>. We will respond within 30 days.</p>
        </Section>

        <Section title="8. Security">
          <p>We protect your data using industry-standard measures including encrypted passwords (bcrypt), HTTPS for all communications, JWT-based authentication with expiry, and rate limiting on login attempts.</p>
          <p>Despite these measures, no system is completely secure. We encourage you to use a strong unique password and enable email verification.</p>
        </Section>

        <Section title="9. Cookies">
          <p>We use only essential session-related tokens stored in your browser's local storage. We do not use advertising cookies or third-party tracking cookies.</p>
        </Section>

        <Section title="10. Children's Privacy">
          <p>GoToGuide is not directed at children under 18. We do not knowingly collect personal data from minors. If you believe a minor has registered, please contact us immediately.</p>
        </Section>

        <Section title="11. Changes to This Policy">
          <p>We may update this Privacy Policy. Material changes will be notified by email at least 14 days before they take effect. Continued use of the Platform constitutes acceptance.</p>
        </Section>

        <Section title="12. Contact">
          <p>For privacy questions or requests: <a href="mailto:privacy@gotoguide.com" className="text-orange-600 hover:underline">privacy@gotoguide.com</a></p>
        </Section>
      </div>
    </div>
  </div>
);

export default PrivacyPolicy;