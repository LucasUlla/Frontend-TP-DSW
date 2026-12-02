import { useState, useEffect, useMemo } from 'react'
import axios from 'axios'
import {
  getSports,
  getPrices,
  createPrice,
  getCurrentBaseQuota,
  createBaseQuota,
} from './admin.api'
import { getApiErrorMessage } from '../../shared/lib/api.Error'
import { capitalize, formatCurrency, formatDate } from '../../shared/lib/formatters'
import { SVG_XMLNS } from '../../shared/constants'
import AdminHeader from '../../shared/components/AdminHeader'
import SuccessBanner from '../../shared/components/SucessBanner'
import {
  AdminLoadingState,
  AdminErrorState,
  AdminEmptyState,
} from '../../shared/components/AdminStatusStates'
import PriceFormModal from './components/PriceFormModal'
import BaseQuotaFormModal from './components/BaseQuotaFormModal'
import BaseQuotaHistoryModal from './components/BaseQuotaHistoryModal'
import PriceHistoryModal from './components/PriceHistoryModal'
import type { BaseQuota, Price, Sport } from '../../shared/types'

const fetchCurrentBaseQuota = () =>
  getCurrentBaseQuota()
    .then((res) => res.data.data)
    .catch((err) => {
      if (axios.isAxiosError(err) && err.response?.status === 404) return null
      throw err
    })

export default function PricesAdmin() {
  const [sports, setSports] = useState<Sport[]>([])
  const [prices, setPrices] = useState<Price[]>([])
  const [baseQuota, setBaseQuota] = useState<BaseQuota | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const [isPriceOpen, setIsPriceOpen] = useState(false)
  const [defaultSportId, setDefaultSportId] = useState<number | null>(null)
  const [historySport, setHistorySport] = useState<Sport | null>(null)
  const [isBaseQuotaOpen, setIsBaseQuotaOpen] = useState(false)
  const [isBaseQuotaHistoryOpen, setIsBaseQuotaHistoryOpen] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const fetchData = () => {
    setLoading(true)
    setError(null)
    Promise.all([getSports(), getPrices(), fetchCurrentBaseQuota()])
      .then(([sportsRes, pricesRes, currentBaseQuota]) => {
        setSports(sportsRes.data.data || [])
        setPrices(pricesRes.data.data || [])
        setBaseQuota(currentBaseQuota)
      })
      .catch((err) => setError(getApiErrorMessage(err, 'No se pudieron cargar los precios.')))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    let ignore = false

    Promise.all([getSports(), getPrices(), fetchCurrentBaseQuota()])
      .then(([sportsRes, pricesRes, currentBaseQuota]) => {
        if (ignore) return
        setSports(sportsRes.data.data || [])
        setPrices(pricesRes.data.data || [])
        setBaseQuota(currentBaseQuota)
      })
      .catch((err) => {
        if (!ignore) {
          setError(getApiErrorMessage(err, 'No se pudieron cargar los precios.'))
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [])

  const pricesBySport = useMemo(() => {
    const map = new Map<number, Price[]>()
    prices.forEach((price) => {
      const sportId = price.sport?.id
      if (!sportId) return
      const list = map.get(sportId) ?? []
      list.push(price)
      map.set(sportId, list)
    })
    map.forEach((list) => {
      list.sort((a, b) => {
        const timeDiff =
          new Date(b.modification_date).getTime() - new Date(a.modification_date).getTime()
        return timeDiff !== 0 ? timeDiff : b.id - a.id
      })
    })
    return map
  }, [prices])

  const filteredSports = useMemo(() => {
    const query = search.trim().toLowerCase()
    const list = query ? sports.filter((s) => s.name.toLowerCase().includes(query)) : [...sports]
    return list.sort((a, b) => a.name.localeCompare(b.name))
  }, [sports, search])

  const sportsWithPrice = useMemo(
    () => sports.filter((s) => (pricesBySport.get(s.id)?.length ?? 0) > 0).length,
    [sports, pricesBySport]
  )

  const handleOpenNewPrice = (sportId: number | null) => {
    setDefaultSportId(sportId)
    setIsPriceOpen(true)
  }

  const handleSubmitPrice = async (sportId: number, value: number) => {
    const res = await createPrice({ sport: sportId, value })
    const sport = sports.find((s) => s.id === sportId)
    const created: Price = { ...res.data.data, sport: sport ?? res.data.data.sport }
    setPrices((prev) => [...prev, created])
    setIsPriceOpen(false)
    setDefaultSportId(null)
    setSuccessMessage(
      `Se registró un precio de ${formatCurrency(value)} para ${capitalize(
        sport?.name ?? 'el deporte'
      )}.`
    )
    setTimeout(() => setSuccessMessage(null), 4000)
  }

  const handleSubmitBaseQuota = async (value: number) => {
    const res = await createBaseQuota(value)
    setBaseQuota(res.data.data)
    setIsBaseQuotaOpen(false)
    setSuccessMessage(`La cuota base fue actualizada a ${formatCurrency(value)}.`)
    setTimeout(() => setSuccessMessage(null), 4000)
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <AdminHeader />

      <main className="max-w-6xl w-full mx-auto px-4 lg:px-8 py-8 flex-1 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Precios y Tarifas</h1>
          </div>

          <div className="flex items-center gap-3">

            <button
              type="button"
              onClick={() => handleOpenNewPrice(null)}
              disabled={sports.length === 0}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2.5 rounded-xl transition shadow-xs flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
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
              <span>Nuevo Precio</span>
            </button>
          </div>
        </div>

        <SuccessBanner message={successMessage} onClose={() => setSuccessMessage(null)} />

        {loading && <AdminLoadingState text="Cargando precios y cuota base..." />}
        {error && !loading && <AdminErrorState error={error} onRetry={fetchData} />}

        {!loading && !error && (
          <>
            <section className="bg-white p-6 rounded-xl border border-gray-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xl font-bold shrink-0">
                  $
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Cuota base vigente
                  </p>
                  <p className="text-2xl font-bold text-gray-900 mt-0.5">
                    {baseQuota ? formatCurrency(baseQuota.value) : 'Sin definir'}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {baseQuota
                      ? `Actualizada el ${formatDate(baseQuota.creation_date)}`
                      : 'Todavía no se registró una cuota base.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setIsBaseQuotaHistoryOpen(true)}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium px-4 py-2.5 rounded-xl transition text-sm"
                >
                  Ver historial
                </button>

                <button
                  type="button"
                  onClick={() => setIsBaseQuotaOpen(true)}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-medium px-4 py-2.5 rounded-xl transition text-sm"
                >
                  Modificar cuota base
                </button>
              </div>
            </section>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex items-center justify-between">
              <div className="relative flex-1">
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
                  placeholder="Buscar deporte por nombre..."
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

            {sports.length === 0 && (
              <AdminEmptyState
                title="No hay deportes registrados"
                subtitle="Registrá un deporte desde la sección Deportes para poder asignarle un precio."
              />
            )}

            {sports.length > 0 && filteredSports.length === 0 && (
              <AdminEmptyState
                title="No se encontraron deportes"
                subtitle="Probá con otro término de búsqueda."
              />
            )}

            {filteredSports.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-gray-600">
                    <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-3.5">Deporte</th>
                        <th className="px-6 py-3.5">Precio vigente</th>
                        <th className="px-6 py-3.5">Última actualización</th>
                        <th className="px-6 py-3.5 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {filteredSports.map((sport) => {
                        const sportPrices = pricesBySport.get(sport.id) ?? []
                        const currentPrice = sportPrices[0]

                        return (
                          <tr key={sport.id} className="hover:bg-gray-50/80 transition">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm shrink-0">
                                  {sport.name ? sport.name.charAt(0).toUpperCase() : '?'}
                                </div>
                                <div>
                                  <span className="font-semibold text-gray-900 text-base block">
                                    {capitalize(sport.name)}
                                  </span>
                                  <span className="font-mono text-gray-400 text-xs">
                                    #{sport.id}
                                  </span>
                                </div>
                              </div>
                            </td>

                            <td className="px-6 py-4">
                              {currentPrice ? (
                                <span className="font-semibold text-gray-900">
                                  {formatCurrency(currentPrice.value)}
                                </span>
                              ) : (
                                <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2 py-1 rounded-md">
                                  Sin precio
                                </span>
                              )}
                            </td>

                            <td className="px-6 py-4">
                              {currentPrice ? (
                                formatDate(currentPrice.modification_date)
                              ) : (
                                <span className="text-gray-400">—</span>
                              )}
                            </td>

                            <td className="px-6 py-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleOpenNewPrice(sport.id)}
                                  className="text-blue-700 hover:text-blue-900 font-medium text-xs bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-md transition"
                                >
                                  {currentPrice ? 'Cambiar precio' : 'Asignar precio'}
                                </button>

                                {sportPrices.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => setHistorySport(sport)}
                                    className="text-gray-600 hover:text-gray-800 font-medium text-xs bg-gray-100 hover:bg-gray-200 px-2.5 py-1.5 rounded-md transition"
                                  >
                                    Historial ({sportPrices.length})
                                  </button>
                                )}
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
                    Mostrando <strong>{filteredSports.length}</strong> de{' '}
                    <strong>{sports.length}</strong> deportes
                  </span>
                  <span>
                    <strong>{sportsWithPrice}</strong> con precio vigente
                  </span>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <PriceFormModal
        isOpen={isPriceOpen}
        sports={sports}
        defaultSportId={defaultSportId}
        pricesBySport={pricesBySport}
        onClose={() => {
          setIsPriceOpen(false)
          setDefaultSportId(null)
        }}
        onSubmitPrice={handleSubmitPrice}
      />

      <BaseQuotaFormModal
        isOpen={isBaseQuotaOpen}
        currentValue={baseQuota?.value ?? null}
        onClose={() => setIsBaseQuotaOpen(false)}
        onSubmitBaseQuota={handleSubmitBaseQuota}
      />

      <BaseQuotaHistoryModal
        isOpen={isBaseQuotaHistoryOpen}
        onClose={() => setIsBaseQuotaHistoryOpen(false)}
      />

      <PriceHistoryModal
        isOpen={Boolean(historySport)}
        sport={historySport}
        prices={historySport ? pricesBySport.get(historySport.id) ?? [] : []}
        onClose={() => setHistorySport(null)}
      />
    </div>
  )
}
