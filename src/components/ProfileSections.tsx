import type { ReactNode } from 'react'

import { SECTION_HEADING } from '@/components/HomeSections'
import { experiencePeriod, keepCompleteGroups, sortExperience } from '@/lib/profile-blocks'
import type { Page } from '@/payload-types'

type Block = NonNullable<Page['layout']>[number]
type BlockOf<T extends Block['blockType']> = Extract<Block, { blockType: T }>

function ProfileSection({
  type,
  heading,
  children,
}: {
  type: 'skills' | 'experience'
  heading: string
  children: ReactNode
}) {
  return (
    <section data-block-type={type} className="flex flex-col gap-6 py-8 tablet:py-12">
      <h2 className={SECTION_HEADING}>{heading}</h2>
      {children}
    </section>
  )
}

// Skills of the Profile page (PRT-F02-S01): named groups, each with its skill names as tags. Long
// lists wrap, so the page never scrolls sideways (PRT-F02-S03-AC03). With nothing to show there is
// no block at all (PRT-F02-S03-AC04).
export function Skills({ block }: { block: BlockOf<'skills'> }) {
  const groups = keepCompleteGroups(block.groups)
  if (groups.length === 0) return null
  return (
    <ProfileSection type="skills" heading={block.heading?.trim() || 'Skills'}>
      <ul className="flex flex-col gap-6">
        {groups.map((group) => (
          <li key={group.id} className="flex flex-col gap-3">
            <h3 className="text-xl leading-7 font-semibold">{group.name}</h3>
            <ul className="flex flex-wrap gap-2">
              {group.skills.map((skill) => (
                <li
                  key={skill.id}
                  className="rounded-control bg-primary-50 px-3 py-1 text-base leading-6 font-medium text-primary-700 [overflow-wrap:anywhere]"
                >
                  {skill.name}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </ProfileSection>
  )
}

// Work experience of the Profile page (PRT-F02-S02): newest first, each entry with its role, the
// organization, the period and the description.
export function Experience({ block }: { block: BlockOf<'experience'> }) {
  const entries = sortExperience(block.entries)
  if (entries.length === 0) return null
  return (
    <ProfileSection type="experience" heading={block.heading?.trim() || 'Experience'}>
      <ol className="flex flex-col gap-8">
        {entries.map((entry) => (
          <li key={entry.id} className="flex flex-col gap-2 [overflow-wrap:anywhere]">
            <h3 className="text-xl leading-7 font-semibold">{entry.role}</h3>
            <p className="text-base leading-6 font-medium text-text-900">{entry.organization}</p>
            <p className="text-sm leading-[1.3125rem] text-text-600">{experiencePeriod(entry)}</p>
            <p className="text-base leading-[1.625rem] text-text-600">{entry.description}</p>
          </li>
        ))}
      </ol>
    </ProfileSection>
  )
}
