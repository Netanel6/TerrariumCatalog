#!/usr/bin/env bash
# Renames the app target, scheme, Xcode project and bundle identifier.
# Usage: scripts/rename_app.sh NewName com.company.newname
# Run from the repository root with a clean working tree. It regenerates the committed
# Xcode project when xcodegen is installed. Review git diff before committing.
set -euo pipefail

OLD_NAME="iOSStarter"
OLD_BUNDLE="com.example.iosstarter"
FILES=(project.yml .github/workflows/ci.yml .github/workflows/testflight.yml)

if [ $# -ne 2 ]; then
  echo "Usage: $0 NewName com.company.newname" >&2
  exit 2
fi
NEW_NAME="$1"
NEW_BUNDLE="$2"

if [[ ! "$NEW_NAME" =~ ^[A-Za-z][A-Za-z0-9]*$ ]]; then
  echo "NewName must start with a letter and contain only letters and digits." >&2
  exit 2
fi
if [[ ! "$NEW_BUNDLE" =~ ^[A-Za-z][A-Za-z0-9-]*(\.[A-Za-z0-9-]+)+$ ]]; then
  echo "Bundle identifier must look like com.company.app (letters, digits, hyphens)." >&2
  exit 2
fi
if [ ! -f project.yml ]; then
  echo "Run this script from the repository root." >&2
  exit 1
fi
if [ -n "$(git status --porcelain)" ]; then
  echo "Working tree is not clean. Commit or stash your changes first." >&2
  exit 1
fi

for f in "${FILES[@]}"; do
  perl -pi -e "s/\Q$OLD_NAME\E/$NEW_NAME/g; s/\Q$OLD_BUNDLE\E/$NEW_BUNDLE/g" "$f"
done

# The committed project is named after the target, so replace it with a freshly generated one.
if [ -d "$OLD_NAME.xcodeproj" ]; then
  git rm -r -q "$OLD_NAME.xcodeproj"
fi
if command -v xcodegen >/dev/null 2>&1; then
  xcodegen generate
  git add "$NEW_NAME.xcodeproj"
  echo "Regenerated and staged $NEW_NAME.xcodeproj."
else
  echo "xcodegen is not installed. Install it, run: xcodegen generate, then git add $NEW_NAME.xcodeproj"
fi
echo "Updated ${FILES[*]} to $NEW_NAME and $NEW_BUNDLE. Review git diff before committing."
echo "Package names (StarterCore, CatalogFeature, SettingsFeature, DesignSystem) are not changed."
