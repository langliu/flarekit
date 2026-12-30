import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { usePrefs, useT } from '#/lib/prefs-context'

export default function LocaleSelect() {
  const { locale } = usePrefs()
  const t = useT()

  function setLocale(value: string) {
    document.cookie = `locale=${value}; path=/; max-age=31536000; samesite=lax`
    window.location.reload()
  }

  return (
    <Select
      items={[
        { value: 'en', label: 'EN' },
        { value: 'zh', label: '中文' },
      ]}
      value={locale}
      onValueChange={(value) => value && setLocale(value)}
    >
      <SelectTrigger
        aria-label={t('footer.language')}
        size='sm'
        className='border-transparent bg-transparent'
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent align='end'>
        <SelectItem value='en'>English</SelectItem>
        <SelectItem value='zh'>中文</SelectItem>
      </SelectContent>
    </Select>
  )
}
