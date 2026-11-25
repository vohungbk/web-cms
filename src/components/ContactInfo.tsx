import type { ReactNode } from 'react'

import { CONTACT_DETAILS_COPY as COPY } from '@/lib/contact-page'
import { socialLabel } from '@/lib/social-platforms'

type SocialLink = { platform: string; url: string }

// Icons of the Figma Contact frames: 20 px, 1.8 px stroke, primary-600.
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

const MAIL = (
  <>
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m22 7-10 7L2 7" />
  </>
)
const PHONE = (
  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
)
const SOCIAL_ICONS: Record<string, ReactNode> = {
  linkedin: (
    <>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </>
  ),
  instagram: (
    <>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17.5 6.5h.01" />
    </>
  ),
  facebook: <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />,
}
// Platforms without an icon in the design show a plain link icon.
const LINK_ICON = (
  <>
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
  </>
)

// The link keeps the 29 px line of the design, and a pseudo-element makes its tap area 44 px high.
const VALUE_LINK =
  'relative text-[1.125rem] leading-[1.8125rem] text-primary-600 before:absolute before:inset-x-0 before:-inset-y-2 hover:underline'

function Method({
  icon,
  label,
  note,
  children,
}: {
  icon: ReactNode
  label: string
  note?: string
  children: ReactNode
}) {
  return (
    <div className="flex gap-4">
      <span
        aria-hidden="true"
        className="flex size-11 shrink-0 items-center justify-center rounded-control bg-primary-50 text-primary-600"
      >
        <Icon>{icon}</Icon>
      </span>
      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="text-sm leading-5 font-medium text-text-900">{label}</p>
        {children}
        {note && <p className="text-sm leading-[1.3125rem] text-text-600">{note}</p>}
      </div>
    </div>
  )
}

// Left column of the Figma Contact frames (PUB-F06-S01, R5): the email, phone and social links of
// Site Settings. Each part shows only when it has a value. The page decides whether the column is
// drawn at all.
export function ContactInfo({
  email,
  phone,
  socialLinks,
}: {
  email: string | null
  phone: string | null
  socialLinks: SocialLink[]
}) {
  return (
    <div data-testid="contact-details" className="flex flex-col gap-8 desktop:pt-2">
      <div className="flex flex-col gap-3">
        <h2 className="text-2xl leading-[1.9375rem] font-semibold">{COPY.heading}</h2>
        <p className="text-base leading-[1.625rem] text-text-600">{COPY.text}</p>
      </div>
      {email && (
        <Method icon={MAIL} label={COPY.emailLabel} note={COPY.emailNote}>
          <a href={`mailto:${email}`} className={`${VALUE_LINK} break-all`}>
            {email}
          </a>
        </Method>
      )}
      {phone && (
        <Method icon={PHONE} label={COPY.phoneLabel}>
          <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className={VALUE_LINK}>
            {phone}
          </a>
        </Method>
      )}
      {socialLinks.length > 0 && (
        <div className="flex flex-col gap-4">
          <h3 className="text-sm leading-5 font-medium text-text-900">{COPY.socialHeading}</h3>
          <ul className="flex flex-wrap gap-3">
            {socialLinks.map(({ platform, url }, index) => (
              <li key={`${platform}-${index}`}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={socialLabel(platform)}
                  className="flex size-11 items-center justify-center rounded-control border border-border-200 text-primary-600 hover:bg-surface-50"
                >
                  <Icon>{SOCIAL_ICONS[platform] ?? LINK_ICON}</Icon>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
