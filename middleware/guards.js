/**
 * Enterprise Express Security & Gateway Middleware Suite
 * Handles Security Headers, Geo-Routing, Bot Detection,
 * Rate Limiting, and Session Authentication Guards.
 */

// Simple in-memory sliding window rate limiter
const rateLimitBuckets = new Map();

function rateLimit(options = {}) {
  const windowMs = options.windowMs || 60000; // 1 minute
  const max = options.max || 30; // max requests per window
  const message = options.message || "Too many requests. Please try again later.";

  return (req, res, next) => {
    const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown";
    const key = `${req.path}:${ip}`;
    const now = Date.now();

    let record = rateLimitBuckets.get(key);
    if (!record || now - record.startTime > windowMs) {
      record = { count: 1, startTime: now };
      rateLimitBuckets.set(key, record);
    } else {
      record.count += 1;
    }

    // Clean up memory periodically
    if (rateLimitBuckets.size > 5000) {
      for (const [k, v] of rateLimitBuckets.entries()) {
        if (now - v.startTime > windowMs) {
          rateLimitBuckets.delete(k);
        }
      }
    }

    if (record.count > max) {
      res.setHeader("Retry-After", Math.ceil((record.startTime + windowMs - now) / 1000));
      if (req.xhr || req.headers.accept?.includes("application/json")) {
        return res.status(429).json({ error: "rate_limited", message });
      }
      return res.status(429).render("error", {
        title: "Rate Limit Exceeded",
        message
      });
    }

    return next();
  };
}

// Bot Crawler Detector
function botDetector(req, res, next) {
  const userAgent = req.headers["user-agent"] || "";
  const botPatterns = [
    /googlebot/i,
    /bingbot/i,
    /yandexbot/i,
    /duckduckbot/i,
    /baiduspider/i,
    /slurp/i,
    /twitterbot/i,
    /facebookexternalhit/i,
    /linkedinbot/i,
    /whatsapp/i,
    /applebot/i
  ];

  req.isBot = botPatterns.some((pattern) => pattern.test(userAgent));
  res.locals.isBot = req.isBot;
  next();
}

// Geo & Locale Extractor
function geoAndLocale(req, res, next) {
  const country =
    req.headers["cf-ipcountry"] ||
    req.headers["x-country-code"] ||
    req.headers["x-vercel-ip-country"] ||
    "IN"; // default to India given the college context

  const acceptLang = req.headers["accept-language"] || "en";
  const primaryLang = acceptLang.split(",")[0].trim().split(";")[0];

  req.geo = {
    country: String(country).toUpperCase(),
    ip: req.headers["x-forwarded-for"] || req.socket.remoteAddress || "127.0.0.1"
  };
  req.locale = primaryLang;

  res.locals.geo = req.geo;
  res.locals.locale = req.locale;
  next();
}

// Enterprise Security Headers
function securityHeaders(req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()"
  );

  // Content Security Policy allowing local assets, inline theme script, and external fonts
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: https:",
    "connect-src 'self'",
    "frame-ancestors 'self'"
  ].join("; ");

  res.setHeader("Content-Security-Policy", csp);

  if (process.env.NODE_ENV === "production") {
    res.setHeader(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains; preload"
    );
  }

  next();
}

// Admin Auth Guard with returnTo support
function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) {
    return next();
  }

  const returnUrl = req.originalUrl || "/admin";
  return res.redirect(`/admin/login?returnTo=${encodeURIComponent(returnUrl)}`);
}

module.exports = {
  rateLimit,
  botDetector,
  geoAndLocale,
  securityHeaders,
  requireAdmin
};
