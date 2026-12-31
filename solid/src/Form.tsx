import { For, createSignal, onSettled } from 'solid-js'
import type { JSX } from '@solidjs/web'

interface Field<Key> {
  readonly key: Key
  readonly label: string
  readonly type?: 'text' | 'password' | 'checkbox' | undefined
}

export const Form = <Key extends string>(props: {
  id: string
  fields: ReadonlyArray<Field<Key>>
  submit?: string | undefined
  validate?: ((data: Record<Key, string>) => boolean) | undefined
  onSubmit: (data: Record<Key, string>) => void
  children?: never
}): JSX.Element => {
  const [ready, setReady] = createSignal<boolean>(false)
  const [submitted, setSubmitted] = createSignal<boolean>(false)
  let formRef: HTMLFormElement | undefined
  const inputElement = (key: Key): HTMLInputElement =>
    formRef?.elements.namedItem(key) as HTMLInputElement
  const getFormData = (): Record<Key, string> => {
    const data: Partial<Record<Key, string>> = {}
    for (const { key, type } of props.fields) {
      if (type === 'checkbox') {
        data[key] = inputElement(key).checked ? key : ''
      } else {
        data[key] = inputElement(key).value
      }
    }
    return data as Record<Key, string>
  }
  const isValid = (data: Record<Key, string>): boolean =>
    props.validate == null || props.validate(data)
  const onInput = (): void => {
    setReady(isValid(getFormData()))
  }
  const onSubmitForm = (e: Event): void => {
    e.preventDefault()
    if (submitted()) return
    const data = getFormData()
    const valid = isValid(data)
    setReady(valid)
    if (!valid) return
    setSubmitted(true)
    for (const { key, type } of props.fields) {
      if (type !== 'password') continue
      inputElement(key).value = ''
    }
    props.onSubmit(data)
  }
  onSettled(onInput)
  return (
    <form id={props.id} onSubmit={onSubmitForm} ref={e => (formRef = e)}>
      <table>
        <tbody>
          <For each={props.fields}>
            {field => {
              const id = `${props.id}-${field.key}`
              return (
                <tr>
                  {field.type === 'checkbox' ? (
                    <td class="openpgp-column-wide" colspan={2}>
                      <label>
                        <input
                          id={id}
                          type={field.type}
                          name={field.key}
                          disabled={submitted()}
                          onInput={onInput}
                        />
                        {field.label}
                      </label>
                    </td>
                  ) : (
                    <>
                      <th>
                        <label for={id}>{field.label}</label>
                      </th>
                      <td class="openpgp-column-wide">
                        <input
                          id={id}
                          type={field.type ?? 'text'}
                          name={field.key}
                          disabled={submitted()}
                          onInput={onInput}
                        />
                      </td>
                    </>
                  )}
                </tr>
              )
            }}
          </For>
        </tbody>
      </table>
      <div>
        <input
          type="submit"
          value={props.submit ?? 'submit'}
          disabled={submitted() || !ready()}
        />
      </div>
    </form>
  )
}
