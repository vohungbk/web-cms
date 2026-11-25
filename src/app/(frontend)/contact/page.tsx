import { PageIntro } from '@/components/AboutSections'
import { ContactForm } from '@/components/ContactForm'
import { ContactInfo } from '@/components/ContactInfo'
import { BAND_INNER } from '@/components/HomeSections'
import { CONTACT_INTRO } from '@/lib/contact-page'
import { getSiteSettings } from '@/lib/site-settings'

// Safety net. Saving Site Settings also refreshes every public page at once
// (src/hooks/revalidate-site-settings.ts).
export const revalidate = 60

// Contact of the Figma Contact frames (PUB-F06). The form is always there. The details column
// shows what Site Settings has, and with no email, phone or social link it is left out (E7).
export default async function ContactPage() {
  const { contactEmail, contactPhone, socialLinks } = await getSiteSettings()
  const hasDetails = Boolean(contactEmail || contactPhone || socialLinks.length > 0)

  return (
    <main>
      <PageIntro {...CONTACT_INTRO} bottom="pb-12 tablet:pb-16 desktop:pb-14" />
      <section className="px-4 pb-12 tablet:px-6 tablet:pb-16 desktop:px-10 desktop:pb-20">
        <div
          className={`${BAND_INNER} grid items-start gap-10 ${
            hasDetails
              ? 'tablet:grid-cols-[minmax(0,323fr)_minmax(0,373fr)] tablet:gap-6 desktop:grid-cols-[486px_588px] desktop:gap-[126px]'
              : 'desktop:mx-0 desktop:max-w-[588px]'
          }`}
        >
          {hasDetails && (
            <ContactInfo email={contactEmail} phone={contactPhone} socialLinks={socialLinks} />
          )}
          <ContactForm />
        </div>
      </section>
    </main>
  )
}
