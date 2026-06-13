import { useState } from 'react'
import { Copy, Check, History } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { TEXT_VARIANTS } from '@/lib/textVariants'
import { recordPublish } from '@/lib/firebase'

export default function PublishModal({ group, open, onClose }) {
  const [copiedId, setCopiedId] = useState(null)

  if (!group) return null

  const lastUsedVariantId = group.lastUsedVariantId ?? null

  const handleCopy = async (variant) => {
    if (variant.id === lastUsedVariantId) return // blocked – used last time

    try {
      await navigator.clipboard.writeText(variant.text)
    } catch {
      // fallback for environments without clipboard API
      const el = document.createElement('textarea')
      el.value = variant.text
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
    }

    // Show copied feedback briefly
    setCopiedId(variant.id)

    // Open the group link in a new tab
    if (group.link) {
      window.open(group.link, '_blank', 'noopener,noreferrer')
    }

    // Record in Firestore
    await recordPublish(group.id, variant.id)

    // Close modal after a short delay so the user sees the checkmark
    setTimeout(() => {
      setCopiedId(null)
      onClose()
    }, 600)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-xl">Варианты текста</DialogTitle>
          <DialogDescription>
            Выберите вариант для публикации в группе{' '}
            <span className="font-semibold text-slate-700">{group.name}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 mt-2">
          {TEXT_VARIANTS.map((variant) => {
            const isLastUsed = variant.id === lastUsedVariantId
            const isCopied = copiedId === variant.id

            return (
              <div
                key={variant.id}
                className={`rounded-lg border p-4 transition-all ${
                  isLastUsed
                    ? 'border-amber-200 bg-amber-50'
                    : 'border-slate-200 bg-white hover:border-blue-200 hover:bg-blue-50/30'
                }`}
              >
                {/* Variant header */}
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    {variant.label}
                  </span>
                  {isLastUsed && (
                    <Badge variant="warning" className="flex items-center gap-1 shrink-0">
                      <History className="h-3 w-3" />
                      Использовано в прошлый раз
                    </Badge>
                  )}
                </div>

                {/* Variant text */}
                <p className="mb-3 text-sm leading-relaxed text-slate-700">{variant.text}</p>

                {/* Copy button */}
                <Button
                  size="sm"
                  variant={isLastUsed ? 'secondary' : isCopied ? 'success' : 'outline'}
                  disabled={isLastUsed}
                  onClick={() => handleCopy(variant)}
                  className="w-full"
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Скопировано!
                    </>
                  ) : isLastUsed ? (
                    <>
                      <History className="h-3.5 w-3.5" />
                      Уже использовался
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Скопировать
                    </>
                  )}
                </Button>
              </div>
            )
          })}
        </div>
      </DialogContent>
    </Dialog>
  )
}
