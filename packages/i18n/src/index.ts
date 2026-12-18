export function i18n(messages: Record<string, Record<string, string>>, fallback: string) {
  function read(locale: string, key: string) {
    const dict = Object.hasOwn(messages, locale) ? messages[locale] : undefined
    return dict && Object.hasOwn(dict, key) ? dict[key] : undefined
  }
  return (locale: string, key: string) =>
    read(locale, key) ?? read(locale.split('-')[0], key) ?? read(fallback, key) ?? key
}
