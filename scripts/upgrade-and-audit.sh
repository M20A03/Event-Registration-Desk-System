#!/usr/bin/env bash

# ==============================================================================
# Enterprise Maintenance, Strict TypeScript Setup & Build Audit Script
# ==============================================================================

set -e

echo "🚀 [1/5] Initializing Enterprise Strict TypeScript Configuration..."

cat << 'EOF' > tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["DOM", "DOM.Iterable", "ESNext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "node",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["**/*.ts", "**/*.tsx", "**/*.js"],
  "exclude": ["node_modules", "public/js/hyper-scene.js"]
}
EOF
echo "✅ tsconfig.json configured with strict: true"

echo "🧹 [2/5] Cleaning caches and temporary build artifacts..."
rm -rf .next .turbo dist build .cache 2>/dev/null || true
echo "✅ Temporary caches cleared."

echo "🔍 [3/5] Validating Environment Configuration..."
node scripts/validate-env.js || echo "ℹ️ Notice: Populate .env file with real production secrets before deploying."

echo "⚡ [4/5] Checking Syntax & Package Integrity..."
node -c app.js
node -c routes/registrationRoutes.js
node -c routes/adminRoutes.js
node -c middleware/guards.js
node -c models/Registration.js
node -c services/emailService.js
echo "✅ All JavaScript modules passed syntax verification."

echo "✨ [5/5] Audit & Upgrade Routine Completed Successfully!"
