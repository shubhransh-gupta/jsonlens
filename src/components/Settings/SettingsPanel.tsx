import type { Settings } from '../../types'
import { Button } from '../common/Button'

interface SettingsPanelProps {
  settings: Settings
  onUpdate: (partial: Partial<Settings>) => void
  onClose: () => void
}

export function SettingsPanel({ settings, onUpdate, onClose }: SettingsPanelProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md glass rounded-xl p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-zinc-200">Settings</h2>
          <button type="button" onClick={onClose} className="text-zinc-500 hover:text-zinc-300">✕</button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs text-zinc-500 uppercase tracking-wider">Theme</label>
            <div className="flex gap-2 mt-2">
              {(['dark', 'light', 'system'] as const).map((t) => (
                <Button
                  key={t}
                  variant={settings.theme === t ? 'accent' : 'default'}
                  onClick={() => onUpdate({ theme: t })}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-zinc-500 uppercase tracking-wider">Indentation</label>
            <div className="flex gap-2 mt-2">
              {([2, 4, 'tab'] as const).map((ind) => (
                <Button
                  key={String(ind)}
                  variant={settings.indent === ind ? 'accent' : 'default'}
                  onClick={() => onUpdate({ indent: ind })}
                >
                  {ind === 'tab' ? 'Tabs' : `${ind} spaces`}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-zinc-500 uppercase tracking-wider">Line Wrap</label>
            <div className="flex gap-2 mt-2">
              <Button
                variant={settings.wrap ? 'accent' : 'default'}
                onClick={() => onUpdate({ wrap: true })}
              >
                On
              </Button>
              <Button
                variant={!settings.wrap ? 'accent' : 'default'}
                onClick={() => onUpdate({ wrap: false })}
              >
                Off
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-white/5 text-xs text-zinc-500">
          🔒 Your JSON stays in your browser. No accounts. No uploads. No tracking.
        </div>
      </div>
    </div>
  )
}
