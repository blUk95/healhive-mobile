#!/bin/bash
set -euxo pipefail

echo "🧰 Post-clone script starting in: $(pwd)"
ls -la

# --- Install JS deps (needed for RN bundling) ---
if [ -f yarn.lock ]; then
  echo "📦 Installing JS deps with yarn"
  yarn install --frozen-lockfile
elif [ -f package-lock.json ]; then
  echo "📦 Installing JS deps with npm ci"
  npm ci
else
  echo "📦 No lockfile found; running npm i"
  npm i
fi

# --- CocoaPods setup ---
echo "📁 cd ios"
cd ios

if command -v pod >/dev/null 2>&1; then
  echo "✅ CocoaPods present: $(pod --version)"
else
  echo "⬇️ Installing CocoaPods"
  brew update || true
  brew install cocoapods || {
    echo "brew failed; trying user gem install"
    gem install --user-install cocoapods
    export PATH="$HOME/.gem/ruby/$(ruby -e 'print RUBY_VERSION[/[0-9]+\.[0-9]+/]')/bin:$PATH"
  }
  echo "✅ CocoaPods now: $(pod --version)"
fi

echo "🔄 pod repo update (ok if slow)"
pod repo update || true

echo "📚 pod install --repo-update"
pod install --verbose --repo-update

# Verify xcconfig exists (fail early if not)
test -f "Pods/Target Support Files/Pods-HealingJourneyTracker/Pods-HealingJourneyTracker.release.xcconfig"
echo "✅ xcconfig present"

# Show Pods for debugging
ls -la Pods || true
