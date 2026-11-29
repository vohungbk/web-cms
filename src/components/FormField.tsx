import { useId, type ComponentProps, type ReactNode } from 'react'

type FieldOwnProps = { label: string; error?: string }
type FormFieldProps = Omit<ComponentProps<'input'>, 'aria-invalid' | 'aria-describedby'> &
  FieldOwnProps
type TextAreaFieldProps = Omit<ComponentProps<'textarea'>, 'aria-invalid' | 'aria-describedby'> &
  FieldOwnProps

// Alert icon of the Figma Contact field errors: 20 px, error/700, inside the control on the right.
function ErrorIcon({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`pointer-events-none absolute right-4 size-5 text-error-700 ${className}`}
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="8" y2="12" />
      <line x1="12" x2="12.01" y1="16" y2="16" />
    </svg>
  )
}

const CONTROL =
  'block w-full rounded-control border bg-white px-4 text-base leading-[1.625rem] text-text-900'

// Label, control and error of one field. The label is linked by `htmlFor`. The error is linked to
// the control and announced when it appears (PUB-F10-S06). Focus ring: global rule.
function Field({
  label,
  error,
  id,
  className,
  base,
  iconTop,
  children,
}: FieldOwnProps & {
  id?: string
  className: string
  base: string
  iconTop: string
  children: (props: {
    id: string
    className: string
    'aria-invalid'?: true
    'aria-describedby'?: string
  }) => ReactNode
}) {
  const generatedId = useId()
  const controlId = id ?? generatedId
  const errorId = `${controlId}-error`

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={controlId} className="text-sm leading-5 font-medium text-text-900">
        {label}
      </label>
      <div className="relative">
        {children({
          id: controlId,
          'aria-invalid': error ? true : undefined,
          'aria-describedby': error ? errorId : undefined,
          className: `${base} ${CONTROL} ${error ? 'border-error-700 pr-11' : 'border-border-300'} ${className}`,
        })}
        {error && <ErrorIcon className={iconTop} />}
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-sm leading-[1.3125rem] text-error-700">
          {error}
        </p>
      )}
    </div>
  )
}

// Text field of the Figma Contact form: 14/20 medium label, 48 px input with radius 8 and a 1 px
// border that turns error/700 with an error, and 14/21 error text 8 px below. A required field
// keeps the native `required` attribute, which assistive technology reads. The Figma form has no
// asterisk: it says "All fields are required." once, so the mark is not visual.
export function FormField({ label, error, id, className = '', ...input }: FormFieldProps) {
  return (
    <Field label={label} error={error} id={id} className={className} base="h-12" iconTop="top-3.5">
      {(control) => <input {...input} {...control} />}
    </Field>
  )
}

// Message field of the Figma Contact form: same label and border, 120 px high with padding 12 / 16.
export function TextAreaField({
  label,
  error,
  id,
  className = '',
  ...textarea
}: TextAreaFieldProps) {
  return (
    <Field
      label={label}
      error={error}
      id={id}
      className={className}
      base="min-h-30 py-3"
      iconTop="top-3"
    >
      {(control) => <textarea {...textarea} {...control} />}
    </Field>
  )
}
