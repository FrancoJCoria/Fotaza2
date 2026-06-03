
// Validar formato de Email
export function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Validar Contraseña Segura
// Ejemplo: Mínimo 8 caracteres, al menos una letra y un número
export function isValidPassword(password) {
  const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/;
  return passwordRegex.test(password);
}

// Validar Nombre o Apellido (Solo letras y espacios, largo razonable)
export function isValidName(name) {
  if (!name || name.trim().length < 2 || name.length > 50) return false;
  const nameRegex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;
  return nameRegex.test(name);
}

// Validar campos obligatorios en masa
export function hasRequiredFields(body, fieldsArray) {
  for (const field of fieldsArray) {
    if (!body[field] || body[field].trim() === '') {
      return false;
    }
  }
  return true;
}