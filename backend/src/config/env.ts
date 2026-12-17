import "dotenv/config";

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 5000),
  isProd: process.env.NODE_ENV === "production",
  clientUrl: required("CLIENT_URL", "http://localhost:5173"),
  mongoUri: process.env.MONGODB_URI ?? "",
  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  smtp: {
    host: process.env.SMTP_HOST ?? "",
    port: Number(process.env.SMTP_PORT ?? 587),
    user: process.env.SMTP_USER ?? "",
    pass: process.env.SMTP_PASS ?? "",
    from: process.env.EMAIL_FROM ?? "CollabHub <no-reply@collabhub.local>",
  },
};

if (env.isProd && env.jwtSecret === "change-me") {
  throw new Error("Set a real JWT_SECRET in production");
}

if (env.isProd) {
  const url = new URL(env.clientUrl);
  if (
    url.protocol !== "https:" ||
    url.origin !== env.clientUrl ||
    env.jwtSecret.length < 32 ||
    !env.mongoUri ||
    !env.smtp.host ||
    !process.env.EMAIL_FROM
  )
    throw Error(
      "Production needs HTTPS CLIENT_URL, strong JWT_SECRET, MongoDB and SMTP",
    );
}
