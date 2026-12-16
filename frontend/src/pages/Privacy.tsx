import { useSite } from '@/hooks/useContent';
import { usePageTitle } from '@/hooks/usePageTitle';
import { PageHero } from '@/components/common/PageHero';

const sections = [
  ['Information we collect', 'When you send a booking enquiry we collect the details you enter: your name, phone number, chosen service, event date, event location and any message. If you contact us by phone, WhatsApp or Instagram, that platform’s own privacy terms also apply.'],
  ['How we use it', 'We use your details only to respond to your enquiry, confirm availability and arrange your appointment. We do not sell your information.'],
  ['Storage and retention', 'Enquiries are stored securely and kept only as long as needed to manage your booking and our business records.'],
  ['Sharing', 'Your information is not shared with third parties except where needed to operate this website or where required by law.'],
  ['Your choices', 'You may ask us to access, correct or delete the information you have sent us by contacting us using the details below.'],
  ['Cookies and analytics', 'This website does not currently use advertising cookies. If analytics are added in future, this policy will be updated.'],
];

export default function Privacy() {
  usePageTitle('Privacy Policy');
  const site = useSite();
  return (
    <>
      <PageHero eyebrow="Legal" title="Privacy Policy" text={`Last updated ${site.privacyUpdated}`} />
      <section className="section container-luxe max-w-3xl">
        <div className="space-y-10">
          {sections.map(([h, t]) => (
            <div key={h}>
              <h2 className="display-md !text-2xl">{h}</h2>
              <p className="mt-3 text-charcoal-soft">{t}</p>
            </div>
          ))}
          <div>
            <h2 className="display-md !text-2xl">Contact</h2>
            <p className="mt-3 text-charcoal-soft">Questions about this policy: call {site.phone.display}{site.email ? ` or email ${site.email}` : ''}.</p>
          </div>
        </div>
      </section>
    </>
  );
}
