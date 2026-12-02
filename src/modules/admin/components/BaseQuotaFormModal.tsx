import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { getApiErrorMessage } from '../../../shared/lib/api.Error'
import { formatCurrency } from '../../../shared/lib/formatters'

interface BaseQuotaFormData {
  value: number
}

interface BaseQuotaFormModalProps {
  isOpen: boolean
  currentValue: number | null
  onClose: () => void
  onSubmitBaseQuota: (value: number) => Promise<void>
}

export default function BaseQuotaFormModal({
  isOpen,
  currentValue,
  onClose,
  onSubmitBaseQuota,
}: BaseQuotaFormModalProps) {
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BaseQuotaFormData>()

  useEffect(() => {
    if (!isOpen) return
    setServerError(null)
    reset({ value: undefined })
  }, [isOpen, reset])

  if (!isOpen) return null

  const onSubmit = async (data: BaseQuotaFormData) => {
    setServerError(null)
    try {
      await onSubmitBaseQuota(Number(data.value))
      reset()
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Error al actualizar la cuota base.'))
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 w-full max-w-md p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              ✎
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Modificar Cuota Base</h3>
              <p className="text-xs text-gray-500">Actualizá el valor base de las cuotas</p>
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

          <div className="bg-amber-50 border border-amber-100 rounded-lg px-3.5 py-3 text-sm text-amber-800">
            {currentValue !== null ? (
              <>
                Cuota base vigente: <strong>{formatCurrency(currentValue)}</strong>
              </>
            ) : (
              'Todavía no hay una cuota base definida.'
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nueva cuota base *
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Ej: 5000"
              className={`w-full border rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:ring-2 transition ${
                errors.value
                  ? 'border-red-500 focus:ring-red-400'
                  : 'border-gray-200 focus:ring-blue-500'
              }`}
              {...register('value', {
                required: 'La cuota base es obligatoria',
                valueAsNumber: true,
                validate: (value) => value > 0 || 'La cuota base debe ser mayor a 0',
              })}
            />
            {errors.value && <p className="text-red-600 text-xs mt-1">{errors.value.message}</p>}
          </div>

          <p className="text-xs text-gray-500">
            Al guardar se registra un nuevo valor vigente. Las cuotas ya generadas no se modifican.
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
              className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-medium py-2.5 rounded-xl text-sm transition disabled:opacity-50"
            >
              {isSubmitting ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
