// Marca el control y lo une con su mensaje de error para los lectores de pantalla
function fieldErrorProps(id: string, error: unknown) {
  return error ? { "aria-invalid": true, "aria-describedby": `${id}-error` } : {}
}

export { fieldErrorProps }
