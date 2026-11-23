// Supported platforms (CMS-F07 Q3). "Other" is a plain URL and shows as "Website" on the site.
export const SOCIAL_PLATFORMS = [
  { label: 'Facebook', value: 'facebook' },
  { label: 'Instagram', value: 'instagram' },
  { label: 'LinkedIn', value: 'linkedin' },
  { label: 'X', value: 'x' },
  { label: 'YouTube', value: 'youtube' },
  { label: 'GitHub', value: 'github' },
  { label: 'Other (URL only)', value: 'other' },
]

// The public footer shows the platform name, and "Other" as "Website".
export const socialLabel = (platform: string) =>
  platform === 'other'
    ? 'Website'
    : (SOCIAL_PLATFORMS.find((option) => option.value === platform)?.label ?? 'Website')
