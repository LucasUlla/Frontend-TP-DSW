import { capitalize, formatCurrency, formatDate } from '../../../shared/lib/formatters'
import type { Price, Sport } from '../../../shared/types'

interface PriceHistoryModalProps {
  isOpen: boolean
  sport: Sport | null
  prices: Price[]
  onClose: () => void
}

export default function PriceHistoryModal({
  isOpen,
  sport,
  prices,
  onClose,
}: PriceHistoryModalProps) {
  if (!isOpen || !sport) return null

  const sortedPrices = [...prices].sort((a, b) => {
    const timeDiff =
      new Date(b.modification_date).getTime() - new Date(a.modification_date).getTime()
    return timeDiff !== 0 ? timeDiff : b.id - a.id
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 w-full max-w-lg p-6 space-y-5 my-8">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Historial de Precios</h3>
            <p className="text-xs text-gray-500">
              {capitalize(sport.name)} · {sortedPrices.length}{' '}
              {sortedPrices.length === 1 ? 'registro' : 'registros'}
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

        {sortedPrices.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-6">
            Este deporte todavía no tiene precios registrados.
          </p>
        ) : (
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600">
                <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">ID</th>
                    <th className="px-4 py-3">Precio</th>
                    <th className="px-4 py-3">Fecha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {sortedPrices.map((price, index) => (
                    <tr key={price.id} className={index === 0 ? 'bg-blue-50/50' : ''}>
                      <td className="px-4 py-3 font-mono text-gray-500 text-xs sm:text-sm">
                        #{price.id}
                      </td>
                      <td className="px-4 py-3 font-semibold text-gray-900">
                        {formatCurrency(price.value)}
                        {index === 0 && (
                          <span className="ml-2 text-[10px] font-bold uppercase text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">
                            Vigente
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">{formatDate(price.modification_date)}</td>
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
