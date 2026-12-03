
// helpers/validations.js

const PG_INT_MAX = 2147483647;

export function parsePositiveInt(value) {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= 1 && value <= PG_INT_MAX ? value : null;
  }
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) && parsed >= 1 && parsed <= PG_INT_MAX ? parsed : null;
}

export function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function isValidUsername(username) {
  return /^[a-zA-Z0-9_.-]{1,30}$/.test(username);
}

export function isValidPassword(password) {
  const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)\S{8,72}$/;
  return passwordRegex.test(password);
}

export function validateSignupData(body) {
  const safeBody = body && typeof body === 'object' ? body : {};
  const name = typeof safeBody.name === 'string' ? safeBody.name.trim() : '';
  const username = typeof safeBody.username === 'string' ? safeBody.username.trim() : '';
  const email = typeof safeBody.email === 'string' ? safeBody.email.trim() : '';
  const password = typeof safeBody.password === 'string' ? safeBody.password.trim() : '';
  const confirmPassword = typeof safeBody.confirmPassword === 'string' ? safeBody.confirmPassword.trim() : '';

  // 1. Validar campos obligatorios vacíos
  if (!name || !username || !email || !password || !confirmPassword) {
    return "Todos los campos son obligatorios y no deben contener solo espacios.";
  }

  // 2. Validar longitudes y formato de username
  if (name.length > 100) {
    return "El nombre completo no puede superar los 100 caracteres.";
  }

  if (!isValidUsername(username)) {
    return "El nombre de usuario debe tener entre 1 y 30 caracteres (solo letras, números, puntos y guiones).";
  }

  // 3. Validar formato y longitud de email
  if (email.length > 255 || !isValidEmail(email)) {
    return "El formato del correo electrónico no es válido.";
  }

  // 4. Validar fortaleza de la contraseña
  if (!isValidPassword(password)) {
    return "La contraseña debe tener entre 8 y 72 caracteres, sin espacios, incluyendo letras y números.";
  }

  // 5. Validar que las contraseñas coincidan
  if (password !== confirmPassword) {
    return "Las contraseñas ingresadas no coinciden.";
  }

  return null; // No hay errores
}
