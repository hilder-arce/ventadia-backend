/**
 * Validación de variables de entorno en arranque.
 * Falla rápido si falta algo crítico, en lugar de arrancar roto.
 */
export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const required = ['MONGODB_URI', 'JWT_SECRET'];
  for (const key of required) {
    const value = config[key];
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(`Variable de entorno obligatoria no definida: ${key}`);
    }
  }
  const uri = config.MONGODB_URI as string;
  if (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://')) {
    throw new Error('MONGODB_URI debe empezar por mongodb:// o mongodb+srv://');
  }
  const secret = config.JWT_SECRET as string;
  if (secret.length < 32) {
    throw new Error('JWT_SECRET debe tener al menos 32 caracteres');
  }
  if (secret.includes('<') || secret.includes('>')) {
    throw new Error('JWT_SECRET no debe contener placeholders (<...>)');
  }
  if (config.PORT !== undefined) {
    const port = Number(config.PORT);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('PORT debe ser un entero entre 1 y 65535');
    }
  }
  return config;
}
