import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { getApiErrorMessage } from '../../../shared/lib/api.Error'
import { capitalize, formatCurrency, formatDate } from '../../../shared/lib/formatters'
import type { Price, Sport } from '../../../shared/types'

interface PriceFormData {
  sport: number
  value: number
}

interface PriceFormModalProps {
  isOpen: boolean
  sports: Sport[]
  defaultSportId: number | null
  pricesBySport: Map<number, Price[]>
  onClose: () => void
  onSubmitPrice: (sportId: number, value: number) => Promise<void>
}

export default function PriceFormModal({
  isOpen,
  sports,
  defaultSportId,
  pricesBySport,
  onClose,
  onSubmitPrice,
}: PriceFormModalProps) {
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<PriceFormData>()

  useEffect(() => {
    if (!isOpen) return
    setServerError(null)
    reset({
      sport: (defaultSportId ?? '') as unknown as number,
      value: undefined,
    })
  }, [isOpen, defaultSportId, reset])

  const selectedSportId = Number(watch('sport'))
  const selectedSport = sports.find((s) => s.id === selectedSportId)
  const currentPrice = selectedSportId
    ? pricesBySport.get(selectedSportId)?.[0]
    : undefined

  if (!isOpen) return null

  const onSubmit = async (data: PriceFormData) => {
    setServerError(null)
    try {
      await onSubmitPrice(Number(data.sport), Number(data.value))
      reset()
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Error al registrar el precio.'))
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 w-full max-w-md p-6 space-y-5 my-8">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              $
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Nuevo Precio</h3>
              <p className="text-xs text-gray-500">
                Asignale un precio vigente a un deporte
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

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {serverError && (
            <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg border border-red-200">
              {serverError}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Deporte *</label>
            <select
              className={`w-full border rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:ring-2 transition ${
                errors.sport
                  ? 'border-red-500 focus:ring-red-400'
                  : 'border-gray-200 focus:ring-blue-500'
              }`}
              {...register('sport', { required: 'Seleccioná un deporte', valueAsNumber: true })}
            >
              <option value="" disabled>
                Seleccionar...
              </option>
              {sports.map((s) => (
                <option key={s.id} value={s.id}>
                  {capitalize(s.name)}
                </option>
              ))}
            </select>
            {errors.sport && <p className="text-red-600 text-xs mt-1">{errors.sport.message}</p>}
          </div>

          {selectedSport && (
            <div className="bg-blue-50 border border-blue-100 rounded-lg px-3.5 py-3 text-sm text-blue-800">
              {currentPrice ? (
                <>
                  Precio vigente de <strong>{capitalize(selectedSport.name)}</strong>:{' '}
                  <strong>{formatCurrency(currentPrice.value)}</strong>
                  <span className="block text-xs text-blue-600 mt-0.5">
                    Actualizado el {formatDate(currentPrice.modification_date)}
                  </span>
                </>
              ) : (
                <>
                  <strong>{capitalize(selectedSport.name)}</strong> todavía no tiene un precio
                  registrado.
                </>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Precio *</label>
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Ej: 10000"
              className={`w-full border rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:ring-2 transition ${
                errors.value
                  ? 'border-red-500 focus:ring-red-400'
                  : 'border-gray-200 focus:ring-blue-500'
              }`}
              {...register('value', {
                required: 'El precio es obligatorio',
                valueAsNumber: true,
                validate: (value) => value > 0 || 'El precio debe ser mayor a 0',
              })}
            />
            {errors.value && <p className="text-red-600 text-xs mt-1">{errors.value.message}</p>}
          </div>

          <p className="text-xs text-gray-500">
            Al guardar, este precio pasa a ser el vigente. El historial de precios anteriores se
            conserva.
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
              disabled={isSubmitting}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-xl text-sm transition disabled:opacity-50"
            >
              {isSubmitting ? 'Guardando...' : 'Registrar Precio'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
