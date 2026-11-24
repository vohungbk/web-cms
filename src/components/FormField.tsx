import { useId, type ComponentProps } from 'react'

type FormFieldProps = Omit<ComponentProps<'input'>, 'aria-invalid' | 'aria-describedby'> & {
  label: string
  error?: string
}

// Text field of the Figma Contact form: 14/20 medium label, 48 px input with radius 8 and a 1 px
// border that turns error/700 with an error, and 14/21 error text 8 px below. The label is linked
// by `htmlFor`. A required field keeps the native `required` attribute, which assistive technology
// reads. The error is linked to the input and announced when it appears (PUB-F10-S06). The Figma
// form has no asterisk: it says "All fields are required." once, so the mark is not visual.
// Focus ring: global rule.
export function FormField({ label, error, id, className = '', ...input }: FormFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-sm leading-5 font-medium text-text-900">
        {label}
      </label>
      <input
        {...input}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`h-12 w-full rounded-control border bg-white px-4 text-base leading-[1.625rem] text-text-900 ${
          error ? 'border-error-700' : 'border-border-300'
        } ${className}`}
      />
      {error && (
        <p id={errorId} role="alert" className="text-sm leading-[1.3125rem] text-error-700">
          {error}
        </p>
      )}
    </div>
  )
}
