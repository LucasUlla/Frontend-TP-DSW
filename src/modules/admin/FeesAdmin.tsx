import { useState, useEffect, useMemo, useCallback } from 'react'
import { getFees, getClients, updateFeePaid } from './admin.api'
import { getApiErrorMessage } from '../../shared/lib/api.Error'
import { capitalize, formatCurrency, formatPeriod } from '../../shared/lib/formatters'
import { SVG_XMLNS } from '../../shared/constants'
import AdminHeader from '../../shared/components/AdminHeader'
import SuccessBanner from '../../shared/components/SucessBanner'
import {
  AdminLoadingState,
  AdminErrorState,
  AdminEmptyState,
} from '../../shared/components/AdminStatusStates'
import GenerateFeesModal from './components/GenerateFeesModal'
import FeeDetailsModal from './components/FeeDetailsModal'
import ConfirmFeePaidModal from './components/ConfirmFeePaidModal'
import type { Client, Fee } from '../../shared/types'

const getCurrentPeriod = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export default function FeesAdmin() {
  const [fees, setFees] = useState<Fee[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [period, setPeriod] = useState(getCurrentPeriod)
  const [search, setSearch] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [isGenerateOpen, setIsGenerateOpen] = useState(false)
  const [detailFee, setDetailFee] = useState<Fee | null>(null)
  const [payTarget, setPayTarget] = useState<Fee | null>(null)
  const [payLoading, setPayLoading] = useState(false)
  const [payError, setPayError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    let ignore = false

    getClients()
      .then((res) => {
        if (!ignore) setClients(res.data.data || [])
      })
      .catch(() => {
        if (!ignore) setClients([])
      })

    return () => {
      ignore = true
    }
  }, [])

  useEffect(() => {
    let ignore = false

    setLoading(true)
    setError(null)

    getFees({ period })
      .then((res) => {
        if (!ignore) setFees(res.data.data || [])
      })
      .catch((err) => {
        if (!ignore) setError(getApiErrorMessage(err, 'No se pudieron cargar las cuotas.'))
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [period, reloadKey])

  const resolveClient = useCallback(
    (fee: Fee): Client | null => {
      if (typeof fee.client === 'object') return fee.client
      return clients.find((c) => c.id === fee.client) ?? null
    },
    [clients]
  )

  const filteredFees = useMemo(() => {
    const query = search.trim().toLowerCase()

    return [...fees]
      .filter((fee) => {
        if (!query) return true
        const client = resolveClient(fee)
        if (!client) return false
        const fullName = `${client.name ?? ''} ${client.surname ?? ''}`.toLowerCase()
        return fullName.includes(query) || (client.doc ?? '').includes(query)
      })
      .sort((a, b) => {
        const clientA = resolveClient(a)
        const clientB = resolveClient(b)
        const nameA = clientA ? `${clientA.surname ?? ''} ${clientA.name ?? ''}` : ''
        const nameB = clientB ? `${clientB.surname ?? ''} ${clientB.name ?? ''}` : ''
        return nameA.localeCompare(nameB)
      })
  }, [fees, search, resolveClient])

  const paidCount = filteredFees.filter((fee) => fee.paid).length
  const pendingCount = filteredFees.length - paidCount
  const totalAmount = filteredFees.reduce((sum, fee) => sum + fee.total, 0)

  const handleGenerated = (generatedPeriod: string, created: number, skipped: number) => {
    const createdText = `${created} ${created === 1 ? 'cuota generada' : 'cuotas generadas'}`
    const skippedText =
      skipped > 0 ? ` y ${skipped} ${skipped === 1 ? 'omitida' : 'omitidas'}` : ''
    setSuccessMessage(`Período ${formatPeriod(generatedPeriod)}: ${createdText}${skippedText}.`)
    setTimeout(() => setSuccessMessage(null), 6000)

    if (generatedPeriod === period) {
      setReloadKey((prev) => prev + 1)
    } else {
      setPeriod(generatedPeriod)
    }
  }

  const handleConfirmPaid = async () => {
    if (!payTarget) return

    setPayLoading(true)
    setPayError(null)

    try {
      await updateFeePaid(payTarget.id, true)
      setFees((prev) =>
        prev.map((fee) => (fee.id === payTarget.id ? { ...fee, paid: true } : fee))
      )
      setDetailFee((prev) =>
        prev && prev.id === payTarget.id ? { ...prev, paid: true } : prev
      )

      const client = resolveClient(payTarget)
      const clientName = client
        ? `${capitalize(client.name)} ${capitalize(client.surname)}`
        : `Socio #${payTarget.client}`
      setSuccessMessage(
        `La cuota de ${clientName} del período ${formatPeriod(payTarget.period)} fue marcada como pagada.`
      )
      setTimeout(() => setSuccessMessage(null), 6000)
      setPayTarget(null)
    } catch (err) {
      setPayError(getApiErrorMessage(err, 'No se pudo marcar la cuota como pagada.'))
    } finally {
      setPayLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <AdminHeader />

      <main className="max-w-6xl w-full mx-auto px-4 lg:px-8 py-8 flex-1 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Cuotas</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Generá las cuotas de un período para los socios y consultá su detalle
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsGenerateOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2.5 rounded-xl transition shadow-xs flex items-center gap-2 text-sm self-start sm:self-auto"
          >
            <svg
              xmlns={SVG_XMLNS}
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span>Generar cuotas</span>
          </button>
        </div>

        <SuccessBanner message={successMessage} onClose={() => setSuccessMessage(null)} />

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex flex-col sm:flex-row sm:items-end gap-3">
          <div>
            <label
              htmlFor="fee-period"
              className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1"
            >
              Período
            </label>
            <input
              id="fee-period"
              type="month"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
          </div>

          <div className="relative flex-1 w-full">
            <svg
              xmlns={SVG_XMLNS}
              className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
              />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar socio por nombre o DNI..."
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs font-semibold"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>

        {loading && <AdminLoadingState text="Cargando cuotas del período..." />}
        {error && !loading && (
          <AdminErrorState error={error} onRetry={() => setReloadKey((prev) => prev + 1)} />
        )}

        {!loading && !error && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs text-center">
                <span className="text-xs text-gray-500 block">Cuotas</span>
                <span className="text-lg font-bold text-gray-800">{filteredFees.length}</span>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs text-center">
                <span className="text-xs text-gray-500 block">Pagadas</span>
                <span className="text-lg font-bold text-emerald-700">{paidCount}</span>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs text-center">
                <span className="text-xs text-gray-500 block">Pendientes</span>
                <span className="text-lg font-bold text-amber-700">{pendingCount}</span>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs text-center">
                <span className="text-xs text-gray-500 block">Total del período</span>
                <span className="text-lg font-bold text-gray-800">
                  {formatCurrency(totalAmount)}
                </span>
              </div>
            </div>

            {filteredFees.length === 0 && (
              <AdminEmptyState
                title="No hay cuotas para mostrar"
                subtitle={
                  search
                    ? 'No hay socios que coincidan con la búsqueda en este período.'
                    : 'Usá "Generar cuotas" para generar las cuotas de este período.'
                }
              />
            )}

            {filteredFees.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-gray-600">
                    <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-3.5">Socio</th>
                        <th className="px-6 py-3.5">Período</th>
                        <th className="px-6 py-3.5 text-right">Base</th>
                        <th className="px-6 py-3.5 text-right">Cursos</th>
                        <th className="px-6 py-3.5 text-right">Total</th>
                        <th className="px-6 py-3.5">Estado</th>
                        <th className="px-6 py-3.5 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {filteredFees.map((fee) => {
                        const client = resolveClient(fee)

                        return (
                          <tr
                            key={fee.id}
                            onClick={() => setDetailFee(fee)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                setDetailFee(fee)
                              }
                            }}
                            tabIndex={0}
                            aria-label={`Ver detalle de la cuota de ${
                              client ? `${client.name} ${client.surname}` : 'socio'
                            }`}
                            className="cursor-pointer hover:bg-blue-50/60 focus:bg-blue-50/60 focus:outline-none transition"
                          >
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm shrink-0">
                                  {client?.name ? client.name.charAt(0).toUpperCase() : '?'}
                                </div>
                                <div>
                                  <span className="font-semibold text-gray-900 block">
                                    {client
                                      ? `${capitalize(client.name)} ${capitalize(client.surname)}`
                                      : `Socio #${fee.client}`}
                                  </span>
                                  {client?.doc && (
                                    <span className="text-xs text-gray-400">DNI {client.doc}</span>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className="px-6 py-4">{formatPeriod(fee.period)}</td>

                            <td className="px-6 py-4 text-right">
                              {formatCurrency(fee.base_amount)}
                            </td>

                            <td className="px-6 py-4 text-right">
                              {formatCurrency(fee.courses_amount)}
                            </td>

                            <td className="px-6 py-4 text-right font-semibold text-gray-900">
                              {formatCurrency(fee.total)}
                            </td>

                            <td className="px-6 py-4">
                              <span
                                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                                  fee.paid
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-amber-100 text-amber-700'
                                }`}
                              >
                                {fee.paid ? 'Pagada' : 'Pendiente'}
                              </span>
                            </td>

                            <td className="px-6 py-4 text-right">
                              <div className="inline-flex items-center gap-2">
                                {!fee.paid && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setPayError(null)
                                      setPayTarget(fee)
                                    }}
                                    className="text-emerald-700 hover:text-emerald-900 font-medium text-xs bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 rounded-md transition"
                                  >
                                    Marcar pagada
                                  </button>
                                )}
                                <span className="text-xs font-medium text-blue-700">
                                  Ver detalle ›
                                </span>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="px-6 py-3 bg-gray-50 border-t border-gray-200 text-xs text-gray-500 flex items-center justify-between">
                  <span>
                    Mostrando <strong>{filteredFees.length}</strong> de{' '}
                    <strong>{fees.length}</strong> cuotas
                  </span>
                  <span>Período {formatPeriod(period)}</span>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <GenerateFeesModal
        isOpen={isGenerateOpen}
        defaultPeriod={period}
        clients={clients}
        onClose={() => setIsGenerateOpen(false)}
        onFinished={handleGenerated}
      />

      <FeeDetailsModal
        fee={detailFee}
        clients={clients}
        onClose={() => setDetailFee(null)}
      />

      {payTarget && (
        <ConfirmFeePaidModal
          fee={payTarget}
          client={resolveClient(payTarget)}
          loading={payLoading}
          error={payError}
          onConfirm={handleConfirmPaid}
          onCancel={() => {
            setPayTarget(null)
            setPayError(null)
          }}
        />
      )}
    </div>
  )
}
