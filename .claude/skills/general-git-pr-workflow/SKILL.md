---
name: general-git-pr-workflow
description: Generic git branch, draft PR and merge workflow for any repository. Use when creating a branch, pushing, or opening or updating a pull request.
---

# Git and PR workflow (general)

Works in any repo. Project-specific values (default branch, attribution lines, reviewers) come from the project's own instructions.

## Branches
- Branch from the default branch (`main`). Do not commit to it directly.
- Use a prefixed branch name (for example `claude/<topic>`), unless the project says otherwise.
- Push with `git push -u origin <branch>`. Retry network errors with backoff.
- If a push is rejected because the remote has commits you lack, do not force-push. Fetch, merge, push again, and tell the owner.

## Pull requests
- Open PRs as drafts.
- Start from the repo's PR template if one exists. Keep its headings, and skip sections that ask for secrets or unrelated details.
- Check the open PR list first, so you do not open a second PR for the same branch.
- Do not merge without the owner's explicit approval. Ask with a decision card or a short question.
- Squash-merge when the repo uses it.

## Repo hygiene
- Keep backups, exports and local data files out of the repo. Use a folder outside the repo.
- Never commit secrets, keys, service account files, `.env*` files or signing material. Check with `git status` before each commit.

## Before you report
- List the checks you ran and the ones you did not, with the reason.
