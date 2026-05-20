# Push to GitHub

Codex cannot write `.git` inside this workspace, so this helper clones the GitHub repository into `/private/tmp`, syncs this project into that temporary checkout, then pushes from there.

Run:

```bash
zsh /Users/worapat.hno/Documents/Codex/2026-05-18/you-are-an-expert-full-stack/push-github.command
```

If GitHub asks for login:

- Username: your GitHub username
- Password: use a GitHub Personal Access Token, not your GitHub account password
- Token permissions: include `repo` and `workflow`, because this project pushes `.github/workflows/build-android-apk.yml`

If you see `refusing to allow a Personal Access Token to create or update workflow`, create a new token or edit the existing token so it includes the `workflow` scope, then run the command again.

Repository:

```text
https://github.com/nokhamworapat/quickmemo-calendar
```

If Codex GitHub connector push is preferred, install or configure the GitHub App so it has repository write access for `nokhamworapat/quickmemo-calendar`.
