import { capitalize, formatCurrency, formatPeriod } from '../../../shared/lib/formatters'
import type { Client, Fee } from '../../../shared/types'

interface ConfirmFeePaidModalProps {
  fee: Fee
  client: Client | null
  loading: boolean
  error: string | null
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmFeePaidModal({
  fee,
  client,
  loading,
  error,
  onConfirm,
  onCancel,
}: ConfirmFeePaidModalProps) {
  const clientName = client
    ? `${capitalize(client.name)} ${capitalize(client.surname)}`
    : `Socio #${fee.client}`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 w-full max-w-md p-6 space-y-5">
        <div className="flex items-center gap-3 text-emerald-600">
          <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-gray-900">Marcar cuota como pagada</h3>
        </div>

        <p className="text-sm text-gray-600">
          ¿Confirmás que la cuota de <strong className="text-gray-900">{clientName}</strong> del
          período <strong className="text-gray-900">{formatPeriod(fee.period)}</strong> por{' '}
          <strong className="text-gray-900">{formatCurrency(fee.total)}</strong> fue pagada?
        </p>

        {error && (
          <div className="bg-red-50 text-red-700 text-xs p-3 rounded-lg border border-red-200">
            {error}
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium py-2.5 rounded-xl text-sm transition"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5 rounded-xl text-sm transition disabled:opacity-50"
          >
            {loading ? 'Guardando...' : 'Sí, marcar pagada'}
          </button>
        </div>
      </div>
    </div>
  )
}
