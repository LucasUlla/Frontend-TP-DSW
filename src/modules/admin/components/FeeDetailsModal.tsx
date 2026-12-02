import { capitalize, formatCurrency, formatPeriod } from '../../../shared/lib/formatters'
import type { Client, Fee } from '../../../shared/types'

interface FeeDetailsModalProps {
  fee: Fee | null
  clients: Client[]
  onClose: () => void
}

export default function FeeDetailsModal({ fee, clients, onClose }: FeeDetailsModalProps) {
  if (!fee) return null

  const client: Client | null =
    typeof fee.client === 'object'
      ? fee.client
      : clients.find((c) => c.id === fee.client) ?? null

  const details = fee.details ?? []

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 w-full max-w-lg p-6 space-y-5 my-8">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Detalle de la Cuota</h3>
            <p className="text-xs text-gray-500">
              Período {formatPeriod(fee.period)}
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

        <div className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-gray-900">
              {client ? `${capitalize(client.name)} ${capitalize(client.surname)}` : 'Socio'}
            </p>
            {client?.doc && <p className="text-xs text-gray-500">DNI {client.doc}</p>}
          </div>
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
              fee.paid
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-amber-100 text-amber-700'
            }`}
          >
            {fee.paid ? 'Pagada' : 'Pendiente'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white border border-gray-200 rounded-xl p-3 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Base
            </p>
            <p className="font-semibold text-gray-900 text-sm mt-1">
              {formatCurrency(fee.base_amount)}
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-3 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Cursos
            </p>
            <p className="font-semibold text-gray-900 text-sm mt-1">
              {formatCurrency(fee.courses_amount)}
            </p>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-600">
              Total
            </p>
            <p className="font-bold text-blue-800 text-sm mt-1">
              {formatCurrency(fee.total)}
            </p>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-gray-700 mb-2">Conceptos</h4>
          {details.length === 0 ? (
            <p className="text-sm text-gray-500 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3">
              Esta cuota no tiene el desglose de conceptos.
            </p>
          ) : (
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-sm text-gray-600">
                <tbody className="divide-y divide-gray-100">
                  {details.map((detail, index) => (
                    <tr key={`${detail.concept}-${index}`}>
                      <td className="px-4 py-2.5">{detail.concept}</td>
                      <td className="px-4 py-2.5 text-right font-medium text-gray-900">
                        {formatCurrency(detail.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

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
