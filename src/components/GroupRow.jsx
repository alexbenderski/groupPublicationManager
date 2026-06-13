import { useState, useEffect } from 'react'
import { differenceInSeconds, formatDistanceToNow } from 'date-fns'
import { ru } from 'date-fns/locale'
import { ExternalLink, Trash2, Clock, CheckCircle2, AlertCircle, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { updateGroup, deleteGroup } from '@/lib/firebase'

function EditableField({
  value,
  placeholder,
  isEditing,
  editValue,
  onStartEdit,
  onChange,
  onSave,
  onKeyDown,
  type = 'text',
  className = ''
}) {
  if (isEditing) {
    return (
      <Input
        type={type}
        value={editValue}
        className={`h-8 text-sm ${className}`}
        placeholder={placeholder}
        autoFocus
        onChange={onChange}
        onBlur={onSave}
        onKeyDown={onKeyDown}
      />
    )
  }
  return (
    <span
      className={`block cursor-pointer rounded px-1 py-0.5 text-sm hover:bg-slate-100 transition-colors ${
        value ? 'text-slate-700' : 'text-slate-400 italic'
      } ${className}`}
      onClick={onStartEdit}
      title="Нажмите для редактирования"
    >
      {value || placeholder}
    </span>
  )
}

function formatCooldownRemaining(secondsRemaining) {
  const h = Math.floor(secondsRemaining / 3600)
  const m = Math.floor((secondsRemaining % 3600) / 60)
  const s = secondsRemaining % 60
  if (h > 0) return `${h}ч ${String(m).padStart(2, '0')}м`
  if (m > 0) return `${m}м ${String(s).padStart(2, '0')}с`
  return `${s}с`
}

export default function GroupRow({ group, isGlobalBlocked, onPublishClick }) {
  const [now, setNow] = useState(() => new Date())
  const [editing, setEditing] = useState({})

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const lastPostedAt = group.lastPostedAt?.toDate?.() ?? null
  const cooldownHours = group.cooldownHours ?? 24
  const cooldownSeconds = cooldownHours * 3600

  const secondsElapsed = lastPostedAt
    ? Math.max(0, differenceInSeconds(now, lastPostedAt))
    : Infinity

  const secondsRemaining = Math.max(0, cooldownSeconds - secondsElapsed)
  const isGroupBlocked = secondsRemaining > 0 && lastPostedAt !== null

  const startEdit = (field, value) => setEditing((e) => ({ ...e, [field]: value }))
  const cancelEdit = (field) => setEditing((e) => { const n = { ...e }; delete n[field]; return n })

  const saveField = async (field) => {
    const value = editing[field]
    if (value === undefined) return
    let update = { [field]: value }
    if (field === 'cooldownHours') {
      const parsed = parseFloat(value)
      update = { cooldownHours: isNaN(parsed) ? 24 : parsed }
    }
    if (field === 'members') {
      const parsed = parseFloat(value)
      update = { members: value === '' || isNaN(parsed) ? null : parsed }
    }
    await updateGroup(group.id, update)
    cancelEdit(field)
  }

  const handleKeyDown = (e, field) => {
    if (e.key === 'Enter') saveField(field)
    if (e.key === 'Escape') cancelEdit(field)
  }

  const handleForcePublish = () => {
    onPublishClick(group, true)
  }

  const canPublish = !isGroupBlocked && !isGlobalBlocked

  // Publication type indicator — shows which type was used during the active cooldown
  const activeType = isGroupBlocked ? (group.lastPublishType ?? null) : null

  return (
    <tr className="group/row border-b border-slate-100 hover:bg-slate-50/70 transition-colors">
      {/* Status indicator */}
      <td className="w-10 py-3 pl-4">
        <div className="flex items-center justify-center">
          {isGroupBlocked ? (
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-red-100">
              <AlertCircle className="h-4 w-4 text-red-500" />
            </div>
          ) : (
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-green-100">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
            </div>
          )}
        </div>
      </td>

      {/* Group Name */}
      <td className="py-3 pl-2 pr-4 min-w-35">
        <EditableField
          value={group.name}
          placeholder="Название группы"
          isEditing={editing['name'] !== undefined}
          editValue={editing['name'] ?? ''}
          onStartEdit={() => startEdit('name', group.name ?? '')}
          onChange={(e) => setEditing((prev) => ({ ...prev, name: e.target.value }))}
          onSave={() => saveField('name')}
          onKeyDown={(e) => handleKeyDown(e, 'name')}
          className="font-medium"
        />
      </td>

      {/* Group Link */}
      <td className="py-3 px-4 min-w-40">
        <div className="flex items-center gap-1">
          <EditableField
            value={group.link}
            placeholder="Ссылка на группу"
            isEditing={editing['link'] !== undefined}
            editValue={editing['link'] ?? ''}
            onStartEdit={() => startEdit('link', group.link ?? '')}
            onChange={(e) => setEditing((prev) => ({ ...prev, link: e.target.value }))}
            onSave={() => saveField('link')}
            onKeyDown={(e) => handleKeyDown(e, 'link')}
            className="flex-1"
          />
          {group.link && (
            <a
              href={group.link}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 text-slate-400 hover:text-blue-500 transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </td>

      {/* My Post Link */}
      <td className="py-3 px-4 min-w-40">
        <div className="flex items-center gap-1">
          <EditableField
            value={group.myPostLink}
            placeholder="Ссылка на мой пост"
            isEditing={editing['myPostLink'] !== undefined}
            editValue={editing['myPostLink'] ?? ''}
            onStartEdit={() => startEdit('myPostLink', group.myPostLink ?? '')}
            onChange={(e) => setEditing((prev) => ({ ...prev, myPostLink: e.target.value }))}
            onSave={() => saveField('myPostLink')}
            onKeyDown={(e) => handleKeyDown(e, 'myPostLink')}
            className="flex-1"
          />
          {group.myPostLink && (
            <a
              href={group.myPostLink}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 text-slate-400 hover:text-blue-500 transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </td>

      {/* Members */}
      <td className="py-3 px-4 w-28">
        {editing['members'] !== undefined ? (
          <Input
            type="number"
            step="any"
            min="0"
            value={editing['members']}
            className="h-8 w-24 text-sm"
            autoFocus
            onChange={(e) => setEditing((prev) => ({ ...prev, members: e.target.value }))}
            onBlur={() => saveField('members')}
            onKeyDown={(e) => handleKeyDown(e, 'members')}
          />
        ) : (
          <span
            className={`cursor-pointer rounded px-1 py-0.5 text-sm hover:bg-slate-100 transition-colors ${
              group.members != null ? 'text-slate-700' : 'text-slate-400 italic'
            }`}
            onClick={() => startEdit('members', group.members != null ? String(group.members) : '')}
          >
            {group.members != null ? Number(group.members).toLocaleString() : '—'}
          </span>
        )}
      </td>

      {/* Cooldown setting */}
      <td className="py-3 px-4 w-28">
        {editing['cooldownHours'] !== undefined ? (
          <div className="flex items-center gap-1">
            <Input
              type="number"
              min="0.1"
              step="0.5"
              value={editing['cooldownHours']}
              className="h-8 w-20 text-center text-sm"
              autoFocus
              onChange={(e) => setEditing((prev) => ({ ...prev, cooldownHours: e.target.value }))}
              onBlur={() => saveField('cooldownHours')}
              onKeyDown={(e) => handleKeyDown(e, 'cooldownHours')}
            />
            <span className="text-xs text-slate-500">ч</span>
          </div>
        ) : (
          <span
            className="cursor-pointer rounded px-1 py-0.5 text-sm text-slate-600 hover:bg-slate-100 transition-colors"
            onClick={() => startEdit('cooldownHours', String(cooldownHours))}
          >
            {cooldownHours}ч
          </span>
        )}
      </td>

      {/* Timer / countdown */}
      <td className="py-3 px-4 w-36">
        {isGroupBlocked ? (
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0 text-red-400" />
            <span className="font-mono text-sm font-medium text-red-600">
              {formatCooldownRemaining(secondsRemaining)}
            </span>
          </div>
        ) : lastPostedAt ? (
          <Badge variant="success" className="text-xs">Готово</Badge>
        ) : (
          <Badge variant="secondary" className="text-xs">Не публиковалось</Badge>
        )}
        {lastPostedAt && (
          <p className="mt-0.5 text-xs text-slate-400">
            {formatDistanceToNow(lastPostedAt, { addSuffix: true, locale: ru })}
          </p>
        )}
      </td>

      {/* Publication type indicator */}
      <td className="py-3 px-4 w-32">
        <div className="flex flex-col gap-1">
          <span
            className={`rounded px-1.5 py-0.5 text-xs font-medium transition-colors ${
              activeType === 'workers'
                ? 'bg-indigo-100 text-indigo-700'
                : 'bg-slate-100 text-slate-400'
            }`}
          >
            Сотрудники
          </span>
          <span
            className={`rounded px-1.5 py-0.5 text-xs font-medium transition-colors ${
              activeType === 'clients'
                ? 'bg-teal-100 text-teal-700'
                : 'bg-slate-100 text-slate-400'
            }`}
          >
            Клиенты
          </span>
        </div>
      </td>

      {/* Publish + Force buttons */}
      <td className="py-3 px-4 w-44">
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant={canPublish ? 'default' : 'outline'}
            disabled={isGlobalBlocked || isGroupBlocked}
            onClick={() => onPublishClick(group)}
            className="flex-1"
            title={
              isGlobalBlocked
                ? 'Глобальный кулдаун активен'
                : isGroupBlocked
                ? `Подождите ${formatCooldownRemaining(secondsRemaining)}`
                : 'Опубликовать'
            }
          >
            {isGlobalBlocked ? (
              <><Clock className="h-3.5 w-3.5" /> Стоп</>
            ) : isGroupBlocked ? (
              <><Clock className="h-3.5 w-3.5" /> Ждать</>
            ) : (
              'Опубликовать'
            )}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={handleForcePublish}
            title="Форс: открыть ссылку группы (без кулдауна)"
            className="shrink-0 text-amber-500 hover:text-amber-600 hover:bg-amber-50"
          >
            <Zap className="h-4 w-4" />
          </Button>
        </div>
      </td>

      {/* Delete */}
      <td className="py-3 pr-4 w-10">
        <button
          className="opacity-0 group-hover/row:opacity-100 text-slate-300 hover:text-red-400 transition-all"
          onClick={() => {
            if (window.confirm(`Удалить группу "${group.name}"?`)) deleteGroup(group.id)
          }}
          title="Удалить группу"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </td>
    </tr>
  )
}
