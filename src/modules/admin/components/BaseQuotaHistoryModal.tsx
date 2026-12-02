import { useEffect, useState } from 'react'
import { getBaseQuotas } from '../admin.api'
import { getApiErrorMessage } from '../../../shared/lib/api.Error'
import { formatCurrency, formatDate } from '../../../shared/lib/formatters'
import type { BaseQuota } from '../../../shared/types'

interface BaseQuotaHistoryModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function BaseQuotaHistoryModal({
  isOpen,
  onClose,
}: BaseQuotaHistoryModalProps) {
  const [quotas, setQuotas] = useState<BaseQuota[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!isOpen) return undefined

    let ignore = false
    setLoading(true)
    setError(null)

    getBaseQuotas()
      .then((res) => {
        if (ignore) return
        const sorted = [...(res.data.data || [])].sort((a, b) => {
          const timeDiff =
            new Date(b.creation_date).getTime() - new Date(a.creation_date).getTime()
          return timeDiff !== 0 ? timeDiff : b.id - a.id
        })
        setQuotas(sorted)
      })
      .catch((err) => {
        if (!ignore) {
          setError(getApiErrorMessage(err, 'No se pudo cargar el historial de cuotas base.'))
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [isOpen, reloadKey])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 w-full max-w-lg p-6 space-y-5 my-8">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Historial de Cuotas Base</h3>
            <p className="text-xs text-gray-500">
              {quotas.length} {quotas.length === 1 ? 'registro' : 'registros'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 rounded-lg p-1.5 hover:bg-gray-100 transition"
          >
            ✕
          </button>
        </div>

        {loading && (
          <p className="text-sm text-gray-500 text-center py-6">
            Cargando historial de cuotas base...
          </p>
        )}

        {error && !loading && (
          <div className="bg-red-50 text-red-700 text-sm p-4 rounded-lg border border-red-200 text-center">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((prev) => prev + 1)}
              className="mt-3 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-lg transition"
            >
              Reintentar
            </button>
          </div>
        )}

        {!loading && !error && quotas.length === 0 && (
          <p className="text-sm text-gray-500 text-center py-6">
            Todavía no se registró ninguna cuota base.
          </p>
        )}

        {!loading && !error && quotas.length > 0 && (
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600">
                <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">ID</th>
                    <th className="px-4 py-3">Cuota base</th>
                    <th className="px-4 py-3">Fecha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {quotas.map((quota, index) => (
                    <tr key={quota.id} className={index === 0 ? 'bg-amber-50/60' : ''}>
                      <td className="px-4 py-3 font-mono text-gray-500 text-xs sm:text-sm">
                        #{quota.id}
                      </td>
                      <td className="px-4 py-3 font-semibold text-gray-900">
                        {formatCurrency(quota.value)}
                        {index === 0 && (
                          <span className="ml-2 text-[10px] font-bold uppercase text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">
                            Vigente
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">{formatDate(quota.creation_date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium py-2.5 rounded-xl text-sm transition"
        >
          Cerrar
        </button>
      </div>
    </div>
  )
}
