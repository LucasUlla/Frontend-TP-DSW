import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { generateFees } from '../admin.api'
import { getApiErrorMessage } from '../../../shared/lib/api.Error'
import { capitalize } from '../../../shared/lib/formatters'
import type { Client, FeeGenerationResult } from '../../../shared/types'

interface GenerateFeesModalProps {
  isOpen: boolean
  defaultPeriod: string
  clients: Client[]
  onClose: () => void
  onFinished: (period: string, created: number, skipped: number) => void
}

export default function GenerateFeesModal({
  isOpen,
  defaultPeriod,
  clients,
  onClose,
  onFinished,
}: GenerateFeesModalProps) {
  const [period, setPeriod] = useState(defaultPeriod)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<FeeGenerationResult[] | null>(null)
  const wasOpen = useRef(false)

  useEffect(() => {
    // Solo reiniciamos al abrir el modal, no cuando cambia el período por detrás
    // mientras se muestra el resultado de la generación.
    if (isOpen && !wasOpen.current) {
      setPeriod(defaultPeriod)
      setLoading(false)
      setError(null)
      setResults(null)
    }
    wasOpen.current = isOpen
  }, [isOpen, defaultPeriod])

  if (!isOpen) return null

  const clientLabel = (clientId: number) => {
    const client = clients.find((c) => c.id === clientId)
    return client
      ? `${capitalize(client.name)} ${capitalize(client.surname)}`
      : `Socio #${clientId}`
  }

  const handleGenerate = async (event: FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    setResults(null)

    try {
      const res = await generateFees(period)
      const data = res.data.data || []
      const created = data.filter((r) => r.status === 'created').length
      setResults(data)
      onFinished(period, created, data.length - created)
    } catch (err) {
      setError(getApiErrorMessage(err, 'No se pudieron generar las cuotas.'))
    } finally {
      setLoading(false)
    }
  }

  const createdCount = results?.filter((r) => r.status === 'created').length ?? 0
  const skippedResults = results?.filter((r) => r.status === 'skipped') ?? []

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 w-full max-w-lg p-6 space-y-5 my-8">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              $
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Generar Cuotas</h3>
              <p className="text-xs text-gray-500">
                Genera la cuota del período para todos los socios
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 rounded-lg p-1.5 hover:bg-gray-100 transition"
          >
            ✕
          </button>
        </div>

        {results === null ? (
          <form onSubmit={handleGenerate} className="space-y-4" noValidate>
            {error && (
              <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg border border-red-200">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Período *</label>
              <input
                type="month"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                required
                className="w-full border border-gray-200 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              />
            </div>

            <p className="text-xs text-gray-500">
              Se genera una cuota por socio. Los socios que ya tengan cuota en ese período, o que
              estén inscriptos a un deporte sin precio, se omiten y se informan al finalizar.
            </p>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium py-2.5 rounded-xl text-sm transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading || !period}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-xl text-sm transition disabled:opacity-50"
              >
                {loading ? 'Generando...' : 'Generar cuotas'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div
              className={`rounded-xl border p-4 text-sm ${
                createdCount > 0
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              <p className="font-semibold">
                {createdCount > 0
                  ? `Se generaron ${createdCount} ${createdCount === 1 ? 'cuota' : 'cuotas'}.`
                  : 'No se generó ninguna cuota nueva.'}
              </p>
              {skippedResults.length > 0 && (
                <p className="text-xs mt-1">
                  {skippedResults.length}{' '}
                  {skippedResults.length === 1 ? 'socio omitido' : 'socios omitidos'}.
                </p>
              )}
            </div>

            {skippedResults.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-2">
                  Socios omitidos
                </h4>
                <div className="max-h-56 overflow-y-auto border border-gray-200 rounded-xl divide-y divide-gray-100">
                  {skippedResults.map((result) => (
                    <div key={result.clientId} className="px-4 py-3 text-sm">
                      <p className="font-medium text-gray-900">
                        {clientLabel(result.clientId)}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">{result.reason}</p>
                    </div>
                  ))}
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
        )}
      </div>
    </div>
  )
}
