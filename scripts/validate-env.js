#!/usr/bin/env node

/**
 * Strict Environment Variable Validation Script
 * Verifies that all required infrastructure secrets and configs exist before build / deployment.
 * Fails fast with code 1 if critical variables are missing.
 */

require("dotenv").config();

const REQUIRED_VARS = [
  { key: "DATABASE_URL", description: "PostgreSQL / Supabase connection string" },
  { key: "SESSION_SECRET", description: "Cookie encryption key" },
  { key: "ADMIN_USERNAME", description: "Desk admin login username" },
  { key: "ADMIN_PASSWORD", description: "Desk admin login password" }
];

const OPTIONAL_VARS = [
  { key: "PORT", default: "3000" },
  { key: "DATABASE_SSL", default: "true" },
  { key: "SMTP_HOST", description: "Email server host" },
  { key: "SMTP_PORT", default: "587" },
  { key: "SMTP_USER", description: "Email auth username" },
  { key: "SMTP_PASS", description: "Email auth password" },
  { key: "SENDER_EMAIL", default: "Annual Tech Conference <no-reply@example.com>" },
  { key: "ORGANIZER_EMAIL", default: "organizer@example.com" }
];

console.log("\n🔍 Running Pre-Flight Environment Variable Verification...\n");

let missingCritical = 0;

REQUIRED_VARS.forEach(({ key, description }) => {
  const value = process.env[key];
  if (!value || value.trim() === "" || value.includes("your-password") || value.includes("replace-this")) {
    console.error(`❌ CRITICAL: Missing or placeholder value for required variable: ${key} (${description})`);
    missingCritical++;
  } else {
    console.log(`✅ [OK] ${key.padEnd(18)} : Configured (${key.includes("PASS") || key.includes("SECRET") || key.includes("URL") ? "••••••••" : value})`);
  }
});

OPTIONAL_VARS.forEach(({ key, default: defValue, description }) => {
  const value = process.env[key];
  if (!value) {
    console.log(`⚠️  [WARN] ${key.padEnd(16)} : Not set (will default to: "${defValue || 'disabled'}")`);
  } else {
    console.log(`✅ [OK] ${key.padEnd(18)} : Configured`);
  }
});

if (missingCritical > 0) {
  console.error(`\n🚨 BUILD FAILED: ${missingCritical} required environment variable(s) missing or invalid.\n`);
  process.exit(1);
} else {
  console.log(`\n✨ Environment verification passed successfully! Ready for build & execution.\n`);
  process.exit(0);
}
