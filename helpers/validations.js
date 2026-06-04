
// helpers/validations.js


export function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}


export function isValidPassword(password) {
  const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/;
  return passwordRegex.test(password);
}


export function validateSignupData(body) {
  const { nombre, email, password, confirmPassword } = body;

  // 1. Validar campos obligatorios vacíos
  if (!nombre?.trim() || !email?.trim() || !password?.trim() || !confirmPassword?.trim()) {
    return "Todos los campos son obligatorios y no deben contener solo espacios.";
  }

  // 2. Validar formato de email
  if (!isValidEmail(email.trim())) {
    return "El formato del correo electrónico no es válido.";
  }

  // 3. Validar fortaleza de la contraseña
  if (!isValidPassword(password.trim())) {
    return "La contraseña debe tener al menos 8 caracteres, incluyendo letras y números.";
  }

  // 4. Validar que las contraseñas coincidan
  if (password.trim() !== confirmPassword.trim()) {
    return "Las contraseñas ingresadas no coinciden.";
  }

  return null; // No hay errores
}