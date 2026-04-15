import { Link } from 'react-router-dom';
import { MapPin, ArrowLeft } from 'lucide-react';

const Section = ({ title, children }) => (
  <div className="mb-8">
    <h2 className="text-xl font-bold text-gray-900 mb-3">{title}</h2>
    <div className="text-gray-600 space-y-2 leading-relaxed">{children}</div>
  </div>
);

const TermsOfService = () => (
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
        <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Terms of Service</h1>
        <p className="text-sm text-gray-400 mb-8">Last updated: April 2026</p>

        <Section title="1. Acceptance of Terms">
          <p>By accessing or using GoToGuide ("the Platform"), you agree to be bound by these Terms of Service. If you do not agree, you may not use the Platform.</p>
          <p>These terms apply to all users including Tourists, Guides, and Administrators.</p>
        </Section>

        <Section title="2. Eligibility">
          <p>You must be at least 18 years old to register and use GoToGuide. By creating an account you confirm you meet this requirement.</p>
          <p>Guides must additionally pass identity verification and document review by our admin team before they can list tours.</p>
        </Section>

        <Section title="3. User Accounts">
          <p><strong>Accuracy:</strong> You must provide accurate, current, and complete information during registration and keep it up to date.</p>
          <p><strong>Security:</strong> You are responsible for maintaining the confidentiality of your password. Notify us immediately at support@gotoguide.com if you suspect unauthorised access.</p>
          <p><strong>One account per person:</strong> Creating multiple accounts to circumvent suspensions or restrictions is prohibited.</p>
        </Section>

        <Section title="4. Booking & Payments">
          <p><strong>Tourists:</strong> When you book a tour you agree to pay the stated price plus any applicable fees. Payments are processed securely via Khalti, PayPal, or Stripe.</p>
          <p><strong>Cancellation policy:</strong></p>
          <ul className="list-disc list-inside pl-4 space-y-1">
            <li>More than 72 hours before tour start — full refund</li>
            <li>48–72 hours before tour start — 50% refund</li>
            <li>Less than 48 hours before tour start — no refund</li>
            <li>Guide cancellation — 100% refund to tourist, 10% fine applied to guide</li>
          </ul>
          <p><strong>Platform fee:</strong> GoToGuide charges a 15% platform fee on all completed bookings. Guides receive 85% of the booking amount.</p>
        </Section>

        <Section title="5. Guide Responsibilities">
          <p>Guides must: hold all legally required permits, licences, and insurance for the tours they offer; provide accurate tour descriptions; maintain professional conduct at all times; and complete tours as described unless prevented by genuine safety concerns or force majeure.</p>
          <p>Guides must not: misrepresent their qualifications; accept payments outside the platform; or discriminate against tourists based on race, gender, religion, nationality, or disability.</p>
        </Section>

        <Section title="6. Tourist Responsibilities">
          <p>Tourists must: follow guide instructions during tours; respect local laws and customs; arrive on time; and disclose any physical limitations that may affect tour participation.</p>
          <p>GoToGuide is not liable for injury, loss, or damage arising from tourist failure to follow guide instructions or from pre-existing health conditions not disclosed before booking.</p>
        </Section>

        <Section title="7. Prohibited Conduct">
          <p>All users are prohibited from:</p>
          <ul className="list-disc list-inside pl-4 space-y-1">
            <li>Posting false, misleading, or fraudulent content</li>
            <li>Harassing, threatening, or abusing other users</li>
            <li>Attempting to hack, scrape, or disrupt the Platform</li>
            <li>Using the Platform for any illegal purpose</li>
            <li>Circumventing the payment system or charging tourists off-platform</li>
          </ul>
        </Section>

        <Section title="8. Reviews & Content">
          <p>Reviews must be honest and based on actual experiences. Fake, incentivised, or defamatory reviews are prohibited and may result in account suspension.</p>
          <p>By submitting content (reviews, photos, tour descriptions) you grant GoToGuide a non-exclusive, royalty-free licence to display that content on the Platform.</p>
        </Section>

        <Section title="9. Account Suspension & Termination">
          <p>GoToGuide may suspend or terminate accounts that violate these Terms. Upon suspension:</p>
          <ul className="list-disc list-inside pl-4 space-y-1">
            <li>Tourist accounts: all pending bookings are cancelled and refunded where applicable</li>
            <li>Guide accounts: all active tours are deactivated and pending bookings cancelled with full refund to tourists</li>
          </ul>
          <p>To appeal a suspension, contact support@gotoguide.com within 30 days.</p>
        </Section>

        <Section title="10. Limitation of Liability">
          <p>GoToGuide is a marketplace connecting tourists and guides. We do not operate tours ourselves and are not liable for personal injury, property damage, or any loss arising from a tour booking beyond the amount paid to the Platform.</p>
          <p>Our maximum liability to any user in any twelve-month period shall not exceed the total platform fees paid by that user in that period.</p>
        </Section>

        <Section title="11. Dispute Resolution">
          <p>Any dispute arising from use of the Platform will first be subject to good-faith negotiation. If unresolved within 30 days, disputes shall be settled by binding arbitration under the laws of Nepal.</p>
        </Section>

        <Section title="12. Changes to Terms">
          <p>We may update these Terms at any time. Continued use of the Platform after changes constitutes acceptance. Material changes will be communicated by email.</p>
        </Section>

        <Section title="13. Contact">
          <p>For questions about these Terms, contact us at <a href="mailto:support@gotoguide.com" className="text-orange-600 hover:underline">support@gotoguide.com</a></p>
        </Section>
      </div>
    </div>
  </div>
);

export default TermsOfService;