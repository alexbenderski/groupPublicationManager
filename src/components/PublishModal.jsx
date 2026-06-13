import { useState } from 'react'
import { Copy, Check, History, Pencil, Trash2, Plus, X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  recordPublish,
  addVariant,
  updateVariant,
  deleteVariant,
} from '@/lib/firebase'

const TYPE_META = {
  workers: { label: 'Поиск сотрудников', color: 'bg-indigo-50 border-indigo-200', headerColor: 'text-indigo-700 bg-indigo-50 border-indigo-200', dot: 'bg-indigo-400' },
  clients: { label: 'Поиск клиентов',    color: 'bg-teal-50 border-teal-200',     headerColor: 'text-teal-700 bg-teal-50 border-teal-200',     dot: 'bg-teal-400'   },
}

export default function PublishModal({ group, variants = [], open, onClose, forceMode = false }) {
  const [copiedId, setCopiedId]     = useState(null)
  const [editingId, setEditingId]   = useState(null)
  const [editForm, setEditForm]     = useState({ label: '', text: '' })
  const [addingType, setAddingType] = useState(null)
  const [addForm, setAddForm]       = useState({ label: '', text: '' })

  if (!group) return null

  const lastUsedVariantId = group.lastUsedVariantId ?? null
  const workers = variants.filter((v) => v.type === 'workers')
  const clients = variants.filter((v) => v.type === 'clients')

  // ── Copy ──────────────────────────────────────────────────────────────────
  const handleCopy = async (variant) => {
    // In force mode all variants are allowed; in normal mode block last used
    if (!forceMode && variant.id === lastUsedVariantId) return

    try {
      await navigator.clipboard.writeText(variant.text)
    } catch {
      const el = document.createElement('textarea')
      el.value = variant.text
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
    }

    if (group.link) window.open(group.link, '_blank', 'noopener,noreferrer')

    // Force mode: only open link, do NOT update timestamps or cooldowns
    if (!forceMode) {
      await recordPublish(group.id, variant.id, variant.type)
    }

    setCopiedId(variant.id)
    setTimeout(() => {
      setCopiedId(null)
      onClose()
    }, 700)
  }

  // ── Edit ──────────────────────────────────────────────────────────────────
  const startEdit = (variant) => {
    setEditingId(variant.id)
    setEditForm({ label: variant.label, text: variant.text })
    setAddingType(null)
  }

  const saveEdit = async () => {
    if (!editingId) return
    await updateVariant(editingId, { label: editForm.label, text: editForm.text })
    setEditingId(null)
  }

  const cancelEdit = () => setEditingId(null)

  // ── Add ───────────────────────────────────────────────────────────────────
  const startAdd = (type) => {
    setAddingType(type)
    setAddForm({ label: '', text: '' })
    setEditingId(null)
  }

  const saveAdd = async () => {
    if (!addForm.text.trim()) return
    await addVariant({
      label: addForm.label || 'Новый вариант',
      text: addForm.text,
      type: addingType,
      order: Date.now(),
    })
    setAddingType(null)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Удалить этот вариант?')) return
    await deleteVariant(id)
    if (editingId === id) setEditingId(null)
  }

  // ── Section renderer ──────────────────────────────────────────────────────
  const renderSection = (type, list) => {
    const meta = TYPE_META[type]
    return (
      <div key={type} className="mb-5">
        {/* Section header */}
        <div className={`flex items-center gap-2 rounded-md border px-3 py-1.5 mb-3 ${meta.headerColor}`}>
          <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
          <span className="text-xs font-bold uppercase tracking-widest">{meta.label}</span>
        </div>

        {/* Variant cards */}
        <div className="space-y-2">
          {list.length === 0 && addingType !== type && (
            <p className="text-xs text-slate-400 px-1">Нет вариантов. Добавьте первый.</p>
          )}

          {list.map((variant) => {
            const isLastUsed = variant.id === lastUsedVariantId
            const isCopied   = copiedId === variant.id
            const isEditing  = editingId === variant.id

            return (
              <div
                key={variant.id}
                className={`rounded-lg border p-3 transition-all ${
                  isLastUsed
                    ? 'border-amber-200 bg-amber-50'
                    : `border-slate-200 ${meta.color} hover:border-opacity-80`
                }`}
              >
                {isEditing ? (
                  /* ── Edit mode ── */
                  <div className="space-y-2">
                    <Input
                      value={editForm.label}
                      placeholder="Название варианта"
                      className="h-8 text-sm"
                      onChange={(e) => setEditForm((f) => ({ ...f, label: e.target.value }))}
                      onKeyDown={(e) => { if (e.key === 'Escape') cancelEdit() }}
                    />
                    <textarea
                      value={editForm.text}
                      rows={4}
                      placeholder="Текст варианта…"
                      className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
                      onChange={(e) => setEditForm((f) => ({ ...f, text: e.target.value }))}
                    />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={saveEdit}>
                        <Check className="h-3.5 w-3.5" /> Сохранить
                      </Button>
                      <Button size="sm" variant="ghost" onClick={cancelEdit}>
                        <X className="h-3.5 w-3.5" /> Отмена
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* ── Display mode ── */
                  <>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">{variant.label}</span>
                      <div className="flex items-center gap-1">
                        {isLastUsed && (
                          <Badge variant="warning" className="flex items-center gap-1 text-xs shrink-0">
                            <History className="h-3 w-3" />
                            Использовано в прошлый раз
                          </Badge>
                        )}
                        <button
                          onClick={() => startEdit(variant)}
                          className="text-slate-400 hover:text-slate-600 transition-colors"
                          title="Редактировать"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(variant.id)}
                          className="text-slate-400 hover:text-red-500 transition-colors"
                          title="Удалить"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="mb-2.5 text-sm leading-relaxed text-slate-700">{variant.text}</p>

                    <Button
                      size="sm"
                      variant={isCopied ? 'success' : isLastUsed && !forceMode ? 'secondary' : 'outline'}
                      disabled={isLastUsed && !forceMode}
                      onClick={() => handleCopy(variant)}
                      className="w-full"
                    >
                      {isCopied ? (
                        <><Check className="h-3.5 w-3.5" /> Скопировано!</>
                      ) : isLastUsed && !forceMode ? (
                        <><History className="h-3.5 w-3.5" /> Уже использовался</>
                      ) : (
                        <><Copy className="h-3.5 w-3.5" /> Скопировать</>
                      )}
                    </Button>
                  </>
                )}
              </div>
            )
          })}

          {/* Inline add form */}
          {addingType === type && (
            <div className="rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-3 space-y-2">
              <Input
                value={addForm.label}
                placeholder="Название варианта"
                className="h-8 text-sm"
                autoFocus
                onChange={(e) => setAddForm((f) => ({ ...f, label: e.target.value }))}
              />
              <textarea
                value={addForm.text}
                rows={3}
                placeholder="Текст варианта…"
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
                onChange={(e) => setAddForm((f) => ({ ...f, text: e.target.value }))}
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={saveAdd} disabled={!addForm.text.trim()}>
                  <Check className="h-3.5 w-3.5" /> Добавить
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setAddingType(null)}>
                  <X className="h-3.5 w-3.5" /> Отмена
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Add button */}
        {addingType !== type && (
          <button
            onClick={() => startAdd(type)}
            className="mt-2 flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            Добавить вариант
          </button>
        )}
      </div>
    )
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent className="max-w-2xl">
        {/* Fixed header */}
        <DialogHeader className="shrink-0">
          <DialogTitle className="text-xl flex items-center gap-2">
            Варианты текста
            {forceMode && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                ⚡ Форс-режим
              </span>
            )}
          </DialogTitle>
          <DialogDescription>
            {forceMode
              ? <>Форс-режим — кулдаун <span className="font-semibold text-amber-600">не обновляется</span>. Группа: <span className="font-semibold text-slate-700">{group.name}</span></>
              : <>Выберите вариант для публикации в группе <span className="font-semibold text-slate-700">{group.name}</span></>
            }
          </DialogDescription>
        </DialogHeader>

        {/* Scrollable content */}
        <div className="overflow-y-auto flex-1 pr-1 mt-3">
          {variants.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-8">Загрузка вариантов…</p>
          ) : (
            <>
              {renderSection('workers', workers)}
              {renderSection('clients', clients)}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
