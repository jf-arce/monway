import { DELETE_PAYMENT_METHOD } from "@/features/payment-methods/constants"
import { ApiError } from "@/lib/api-client"

const deleteError = (error: unknown) =>
  error instanceof ApiError && error.status === 409 ? DELETE_PAYMENT_METHOD.inUse : DELETE_PAYMENT_METHOD.failed

export { deleteError }
