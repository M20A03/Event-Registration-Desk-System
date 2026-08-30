const dotenvResult = require("dotenv").config();
if (dotenvResult.error) {
  console.error("DEBUG: dotenv failed to load:", dotenvResult.error.message);
} else {
  console.log("DEBUG: dotenv loaded successfully. Database URL exists:", !!process.env.DATABASE_URL);
}

const express = require("express");
const path = require("path");
const session = require("express-session");

const db = require("./config/database");
const Registration = require("./models/Registration");
const registrationRoutes = require("./routes/registrationRoutes");
const adminRoutes = require("./routes/adminRoutes");
const {
  securityHeaders,
  geoAndLocale,
  botDetector
} = require("./middleware/guards");

const app = express();
const PORT = process.env.PORT || 3000;

// Trust reverse proxy (Vercel / Cloudflare / Nginx) for real IP and geo headers
app.set("trust proxy", 1);

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// 1. Enterprise Security & Gateway Middleware
app.use(securityHeaders);
app.use(geoAndLocale);
app.use(botDetector);

// 2. Request Parsers
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// 3. Optimized Static Asset Serving with Cache-Control
app.use(
  express.static(path.join(__dirname, "public"), {
    maxAge: process.env.NODE_ENV === "production" ? "7d" : 0,
    etag: true,
    lastModified: true
  })
);

// 4. Session Configuration
app.use(
  session({
    secret: process.env.SESSION_SECRET || "development-session-secret-change-in-production",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 8 // 8 hours
    }
  })
);

// 5. Global View Locals Middleware
app.use((req, res, next) => {
  res.locals.isAdmin = !!(req.session && req.session.isAdmin);
  res.locals.currentPath = req.path;
  next();
});

// 6. Uptime / Health Check Endpoint (DevOps/SRE)
app.get("/healthz", (req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    dbConnected: true
  });
});

// 7. Route Mounting
app.use("/", registrationRoutes);
app.use("/admin", adminRoutes);

// 8. 404 Not Found Handler
app.use((req, res) => {
  if (req.xhr || req.headers.accept?.includes("application/json")) {
    return res.status(404).json({ error: "not_found", message: "Resource not found." });
  }
  res.status(404).render("error", {
    title: "Page Not Found (404)",
    message: "The page or resource you are looking for does not exist."
  });
});

// 9. Centralized Error Boundary Handler
app.use((err, req, res, next) => {
  console.error("Global Error Boundary caught:", err);

  if (db.isDatabaseConnectionError(err)) {
    if (req.xhr || req.headers.accept?.includes("application/json")) {
      return res.status(503).json({
        error: "database_unavailable",
        message: "Database connection failed. Please check connection credentials."
      });
    }
    return res.status(503).render("error", {
      title: "Registration Temporarily Unavailable",
      message: "The database connection is experiencing difficulties. Please verify DATABASE_URL and credentials, then try again."
    });
  }

  // PostgreSQL unique constraint error (23505)
  if (err.code === "23505") {
    if (req.xhr || req.headers.accept?.includes("application/json")) {
      return res.status(409).json({
        error: "duplicate_record",
        message: "An attendee with this email or register number has already been registered."
      });
    }
    return res.status(409).render("error", {
      title: "Already Registered",
      message: "An attendee with this email address or registration number is already registered for this event."
    });
  }

  if (req.xhr || req.headers.accept?.includes("application/json")) {
    return res.status(500).json({
      error: "internal_server_error",
      message: "An unexpected error occurred. Please try again."
    });
  }

  res.status(500).render("error", {
    title: "Something went wrong",
    message: "An unexpected error occurred while processing your request. Please try again shortly."
  });
});

// Safe database initialization
Registration.ensureInitialized()
  .then(() => {
    console.log("Connected and migrated Supabase Postgres");
  })
  .catch((error) => {
    if (db.isDatabaseConnectionError(error)) {
      console.error("Failed to initialize database. Check DATABASE_URL, Supabase password, and DATABASE_SSL:", error.message);
      return;
    }
    console.error("Failed to initialize database:", error.message);
  });

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Event registration desk running at http://localhost:${PORT}`);
  });
}

module.exports = app;
