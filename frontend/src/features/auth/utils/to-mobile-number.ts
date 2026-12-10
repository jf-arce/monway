// En Argentina un celular en formato internacional lleva un 9 después del +54, y casi
// nadie lo escribe. El campo es para celulares, así que se agrega si falta.
function toMobileNumber(phone: string) {
  return phone.replace(/^\+54(?!9)(\d{10})$/, "+549$1")
}

export { toMobileNumber }
