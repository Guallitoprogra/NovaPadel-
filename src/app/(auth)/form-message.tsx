const messages: Record<string, string> = {
  unavailable: "El acceso estará disponible pronto. Puedes seguir conociendo Nova Pádel mientras lo preparamos.",
  credentials: "No pudimos iniciar sesión. Revisa tu correo y contraseña y confirma que verificaste tu correo.",
  details: "Revisa los datos del formulario e inténtalo de nuevo.",
  password: "Usa entre 12 y 128 caracteres y asegúrate de escribir la misma contraseña en ambos campos.",
  signup: "No pudimos completar la solicitud. Intenta de nuevo o recupera el acceso si ya tienes una cuenta.",
  "invalid-link": "Este enlace no es válido o ha vencido. Solicita uno nuevo e inténtalo de nuevo.",
  "password-update": "No pudimos actualizar tu contraseña. Solicita un enlace nuevo e inténtalo de nuevo.",
  profile: "No pudimos guardar tu perfil. Intenta de nuevo más tarde.",
  signout: "No pudimos cerrar la sesión. Intenta de nuevo.",
  "check-email": "Revisa tu correo. Si la solicitud puede completarse, recibirás un enlace para verificar tu cuenta antes de reservar.",
  "reset-requested": "Si ese correo tiene una cuenta, recibirás un enlace para recuperar tu acceso.",
  "password-updated": "Tu contraseña se actualizó. Inicia sesión con tu nueva contraseña.",
  "profile-updated": "Tu perfil se ha guardado.",
};

export function FormMessage({ error, success }: { error?: string; success?: string }) {
  const message = messages[error ?? success ?? ""];
  if (!message) return null;
  return <p className="form-message" role={error ? "alert" : "status"}>{message}</p>;
}

export function AccessUnavailable({ available }: { available: boolean }) {
  return available ? null : <FormMessage error="unavailable" />;
}
