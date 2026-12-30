import { useCallback, useState } from 'preact/hooks'

interface Field<Key> {
  readonly key: Key
  readonly label: string
  readonly type?: 'text' | 'password' | 'checkbox' | undefined
}

export const Form = <Key extends string>(
  props: preact.RenderableProps<{
    id: string
    fields: ReadonlyArray<Field<Key>>
    submit?: string | undefined
    validate?: ((data: Record<Key, string>) => boolean) | undefined
    onSubmit: (data: Record<Key, string>) => void
    children?: never
  }>
): preact.VNode => {
  const { fields, validate, onSubmit } = props
  const [submitted, setSubmitted] = useState(false)
  const [formData, setFormData] = useState<Record<Key, string>>(() => {
    const data = {} as Record<Key, string>
    for (const { key } of fields) {
      data[key] = ''
    }
    return data
  })
  const ready = validate == null || validate(formData)
  const handleInput = useCallback(
    (key: Key, getValue = true) =>
      (e: InputEvent): void => {
        const target = e.currentTarget as HTMLInputElement
        const value = getValue ? target.value : target.checked ? key : ''
        setFormData(prev => ({ ...prev, [key]: value }))
      },
    [setFormData]
  )
  const onSubmitForm = useCallback(
    (e: Event): void => {
      e.preventDefault()
      if (submitted || !ready) return
      setSubmitted(true)
      setFormData(prev => {
        const next = { ...prev }
        for (const { key, type } of fields) {
          if (type === 'password') next[key] = ''
        }
        return next
      })
      onSubmit(formData)
    },
    [fields, onSubmit, submitted, ready, formData]
  )
  return (
    <form id={props.id} onSubmit={onSubmitForm}>
      <table>
        <tbody>
          {fields.map(field => {
            const id = `${props.id}-${field.key}`
            return (
              <tr key={field.key}>
                {field.type === 'checkbox' ? (
                  <td className="openpgp-column-wide" colspan={2}>
                    <label>
                      <input
                        id={id}
                        type="checkbox"
                        name={field.key}
                        checked={formData[field.key] !== ''}
                        disabled={submitted}
                        onInput={handleInput(field.key, false)}
                      />
                      {field.label}
                    </label>
                  </td>
                ) : (
                  <>
                    <th>
                      <label htmlFor={id}>{field.label}</label>
                    </th>
                    <td className="openpgp-column-wide">
                      {field.type === 'password' ? (
                        <input
                          id={id}
                          type="password"
                          name={field.key}
                          value={formData[field.key]}
                          disabled={submitted}
                          onInput={handleInput(field.key)}
                        />
                      ) : (
                        <input
                          id={id}
                          type={field.type ?? 'text'}
                          name={field.key}
                          value={formData[field.key]}
                          disabled={submitted}
                          onInput={handleInput(field.key)}
                        />
                      )}
                    </td>
                  </>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
      <div>
        <input
          type="submit"
          value={props.submit ?? 'submit'}
          disabled={submitted || !ready}
        />
      </div>
    </form>
  )
}
