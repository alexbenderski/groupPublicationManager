import { useState, useEffect } from 'react'
import { differenceInSeconds } from 'date-fns'
import { Clock, CheckCircle2, AlertCircle, Settings } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { updateGlobalSettings } from '@/lib/firebase'

function formatCountdown(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function GlobalCooldownBanner({ settings, onSettingsChange }) {
  const [now, setNow] = useState(() => new Date())
  const [editingCooldown, setEditingCooldown] = useState(false)
  const [cooldownInput, setCooldownInput] = useState('')

  // Tick every second to update countdown
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const globalCooldownMinutes = settings?.globalCooldownMinutes ?? 3
  const globalLastPostedAt = settings?.globalLastPostedAt?.toDate?.() ?? null

  const secondsElapsed = globalLastPostedAt
    ? Math.max(0, differenceInSeconds(now, globalLastPostedAt))
    : Infinity

  const cooldownSeconds = globalCooldownMinutes * 60
  const secondsRemaining = Math.max(0, cooldownSeconds - secondsElapsed)
  const isGlobalBlocked = secondsRemaining > 0 && globalLastPostedAt !== null

  const handleSaveCooldown = async () => {
    const val = parseInt(cooldownInput, 10)
    if (!isNaN(val) && val > 0) {
      await updateGlobalSettings({ globalCooldownMinutes: val })
      onSettingsChange?.()
    }
    setEditingCooldown(false)
  }

  return (
    <Card
      className={`transition-all duration-500 ${
        isGlobalBlocked
          ? 'border-red-200 bg-red-50 shadow-red-100 shadow-md'
          : 'border-green-200 bg-green-50 shadow-green-100 shadow-md'
      }`}
    >
      <CardContent className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Status indicator */}
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                isGlobalBlocked ? 'bg-red-100' : 'bg-green-100'
              }`}
            >
              {isGlobalBlocked ? (
                <AlertCircle className="h-5 w-5 text-red-500" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-green-500" />
              )}
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                Глобальный статус
              </p>
              <p
                className={`text-lg font-bold ${
                  isGlobalBlocked ? 'text-red-600' : 'text-green-600'
                }`}
              >
                {isGlobalBlocked ? 'Ожидание' : 'Можно публиковать'}
              </p>
            </div>
          </div>

          {/* Countdown */}
          {isGlobalBlocked && (
            <div className="flex items-center gap-2 rounded-lg bg-red-100 px-4 py-2">
              <Clock className="h-4 w-4 text-red-500" />
              <span className="font-mono text-xl font-bold text-red-600">
                {formatCountdown(secondsRemaining)}
              </span>
            </div>
          )}

          {/* Cooldown setting */}
          <div className="flex items-center gap-2">
            {editingCooldown ? (
              <>
                <Input
                  type="number"
                  min="1"
                  max="120"
                  className="h-8 w-20 text-center text-sm"
                  value={cooldownInput}
                  onChange={(e) => setCooldownInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveCooldown()}
                  autoFocus
                />
                <span className="text-sm text-slate-500">мин</span>
                <Button size="sm" onClick={handleSaveCooldown}>
                  Сохранить
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setEditingCooldown(false)}>
                  Отмена
                </Button>
              </>
            ) : (
              <button
                className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm text-slate-600 hover:bg-white/60 transition-colors"
                onClick={() => {
                  setCooldownInput(String(globalCooldownMinutes))
                  setEditingCooldown(true)
                }}
              >
                <Settings className="h-3.5 w-3.5" />
                Кулдаун: {globalCooldownMinutes} мин
              </button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
