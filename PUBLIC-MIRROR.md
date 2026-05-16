# Public Mirror Workflow

This directory is a generated public mirror of the private development repository.

Generated from:
- source repo: local private working tree
- export script: `scripts/export-public.ps1`
- intended public remote: https://github.com/Roloroma/DM2-VTT.git

Suggested publish steps:

```powershell
Set-Location "C:\Users\Roman\Desktop\Проект Стола для Ролеплея\dist-public"
git init
git checkout -b main
git add .
git commit -m "Initial public mirror"
git remote add origin https://github.com/Roloroma/DM2-VTT.git
git push -u origin main
```
