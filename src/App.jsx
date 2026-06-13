import { useState, useEffect } from 'react'
import { Plus, RefreshCw, Users, Layers, Search, X } from 'lucide-react'
import { differenceInSeconds } from 'date-fns'

import GlobalCooldownBanner from '@/components/GlobalCooldownBanner'
import GroupRow from '@/components/GroupRow'
import PublishModal from '@/components/PublishModal'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

import {
  subscribeToGroups,
  subscribeToGlobalSettings,
  subscribeToVariants,
  seedVariantsIfEmpty,
  addGroup,
} from '@/lib/firebase'
import { SEED_VARIANTS } from '@/lib/textVariants'

export default function App() {
  const [groups, setGroups]               = useState([])
  const [variants, setVariants]           = useState([])
  const [globalSettings, setGlobalSettings] = useState(null)
  const [loadingGroups, setLoadingGroups] = useState(true)
  const [selectedGroup, setSelectedGroup] = useState(null)
  const [modalOpen, setModalOpen]         = useState(false)
  const [forceMode, setForceMode]         = useState(false)
  const [membersFilter, setMembersFilter] = useState('')
  const [langFilter, setLangFilter]       = useState('all') // 'all' | 'hebrew' | 'russian'

  useEffect(() => {
    const unsub = subscribeToGroups((data) => {
      setGroups(data)
      setLoadingGroups(false)
    })
    return unsub
  }, [])

  useEffect(() => {
    const unsub = subscribeToGlobalSettings((data) => setGlobalSettings(data))
    return unsub
  }, [])

  useEffect(() => {
    const unsub = subscribeToVariants((data) => setVariants(data))
    return unsub
  }, [])

  // Seed variants into Firestore once if collection is empty
  useEffect(() => {
    seedVariantsIfEmpty(SEED_VARIANTS)
  }, [])

  const globalCooldownMinutes = globalSettings?.globalCooldownMinutes ?? 3
  const globalLastPostedAt    = globalSettings?.globalLastPostedAt?.toDate?.() ?? null
  const globalSecondsElapsed  = globalLastPostedAt
    ? Math.max(0, differenceInSeconds(new Date(), globalLastPostedAt))
    : Infinity
  const isGlobalBlocked =
    globalLastPostedAt !== null && globalSecondsElapsed < globalCooldownMinutes * 60

  const handlePublishClick = (group, force = false) => {
    setSelectedGroup(group)
    setForceMode(force)
    setModalOpen(true)
  }

  const handleAddGroup = async () => {
    await addGroup({ name: 'Новая группа', link: '', myPostLink: '', cooldownHours: 24 })
  }

  function detectLanguage(text) {
    if (!text) return 'other'
    const heb = (text.match(/[\u0590-\u05FF]/g) || []).length
    const rus = (text.match(/[\u0400-\u04FF]/g) || []).length
    if (heb > rus) return 'hebrew'
    if (rus > heb) return 'russian'
    return 'other'
  }

  const filteredGroups = groups
    .filter((g) => {
      if (!membersFilter.trim()) return true
      return (g.members ?? '').toLowerCase().includes(membersFilter.trim().toLowerCase())
    })
    .filter((g) => {
      if (langFilter === 'all') return true
      return detectLanguage(g.name) === langFilter
    })

  const readyCount = groups.filter((g) => {
    const lpa = g.lastPostedAt?.toDate?.() ?? null
    if (!lpa) return true
    return differenceInSeconds(new Date(), lpa) >= (g.cooldownHours ?? 24) * 3600
  }).length
  const waitingCount = groups.length - readyCount

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500 shadow-sm">
                <Layers className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900 leading-none">
                  Group Publication Manager
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">Управление публикациями в группах</p>
              </div>
            </div>
            <Button onClick={handleAddGroup} size="sm">
              <Plus className="h-4 w-4" />
              Добавить группу
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-5">
        {globalSettings !== null && (
          <GlobalCooldownBanner settings={globalSettings} onSettingsChange={() => {}} />
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Card className="border-slate-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100">
                  <Users className="h-4 w-4 text-blue-500" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Всего групп</p>
                  <p className="text-xl font-bold text-slate-900">{groups.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100">
                  <div className="h-3 w-3 rounded-full bg-green-500" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Готовы к публикации</p>
                  <p className="text-xl font-bold text-slate-900">{readyCount}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 col-span-2 sm:col-span-1">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100">
                  <div className="h-3 w-3 rounded-full bg-amber-500" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">На кулдауне</p>
                  <p className="text-xl font-bold text-slate-900">{waitingCount}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Groups table */}
        <Card className="border-slate-200 overflow-hidden">
          {/* Filter bar */}
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 bg-slate-50/60 px-4 py-3">
            {/* Members filter */}
            <div className="relative flex-1 min-w-36 max-w-56">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Участники…"
                value={membersFilter}
                onChange={(e) => setMembersFilter(e.target.value)}
                className="h-8 w-full rounded-md border border-slate-200 bg-white pl-8 pr-7 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              {membersFilter && (
                <button
                  onClick={() => setMembersFilter('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Language filter */}
            <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-white p-0.5">
              {[
                { key: 'all',     label: 'Все' },
                { key: 'hebrew',  label: 'Иврит' },
                { key: 'russian', label: 'Русский' },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setLangFilter(key)}
                  className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                    langFilter === key
                      ? 'bg-blue-500 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Active filter count */}
            {(membersFilter || langFilter !== 'all') && (
              <span className="text-xs text-slate-400">
                {filteredGroups.length} из {groups.length}
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            {loadingGroups ? (
              <div className="flex items-center justify-center gap-2 py-16 text-slate-400">
                <RefreshCw className="h-5 w-5 animate-spin" />
                <span className="text-sm">Загрузка данных…</span>
              </div>
            ) : groups.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                <Users className="h-10 w-10 mb-3 opacity-30" />
                <p className="text-sm font-medium">Групп пока нет</p>
                <p className="text-xs mt-1">Нажмите «Добавить группу» чтобы начать</p>
                <Button onClick={handleAddGroup} size="sm" variant="outline" className="mt-4">
                  <Plus className="h-4 w-4" />
                  Добавить первую группу
                </Button>
              </div>
            ) : filteredGroups.length === 0 && groups.length > 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                <Search className="h-8 w-8 mb-2 opacity-30" />
                <p className="text-sm font-medium">Ничего не найдено</p>
                <button
                  onClick={() => { setMembersFilter(''); setLangFilter('all') }}
                  className="mt-2 text-xs text-blue-500 hover:underline"
                >
                  Сбросить фильтры
                </button>
              </div>
            ) : (
              <table className="w-full table-auto text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="py-2.5 pl-4 w-10" />
                    <th className="py-2.5 pl-2 pr-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Группа</th>
                    <th className="py-2.5 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Ссылка на группу</th>
                    <th className="py-2.5 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Мой пост</th>
                    <th className="py-2.5 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Участники</th>
                    <th className="py-2.5 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Кулдаун</th>
                    <th className="py-2.5 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Таймер</th>
                    <th className="py-2.5 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Тип публикации</th>
                    <th className="py-2.5 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Действие</th>
                    <th className="py-2.5 pr-4 w-10" />
                  </tr>
                </thead>
                <tbody>
                  {filteredGroups.map((group) => (
                    <GroupRow
                      key={group.id}
                      group={group}
                      isGlobalBlocked={isGlobalBlocked}
                      onPublishClick={handlePublishClick}
                    />
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Card>

        <p className="text-center text-xs text-slate-400">
          Нажмите на любое поле в таблице, чтобы отредактировать его
        </p>
      </main>

      <PublishModal
        group={selectedGroup}
        variants={variants}
        open={modalOpen}
        forceMode={forceMode}
        onClose={() => {
          setModalOpen(false)
          setSelectedGroup(null)
          setForceMode(false)
        }}
      />
    </div>
  )
}
