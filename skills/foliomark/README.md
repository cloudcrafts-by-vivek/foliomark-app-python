# FolioMark Agensi skill package

Build the uploadable ZIP from the repository root:

```powershell
python scripts\build_agensi_skill.py
```

The archive is written to `dist\foliomark-agensi-skill.zip`. Its root contains `SKILL.md`, with the Python service and its requirements under `app\`. The build script checks the required frontmatter and archive layout. The package intentionally excludes the web frontend and does not include credentials.

Run the focused packaging test with:

```powershell
python -m unittest discover -s tests
```

This packages the existing Gemini-backed API; it does not integrate an Agensi-specific tool or remove the `GEMINI_API_KEY` requirement. Confirm the target platform's tool names, local-server access, and secret configuration in Agensi before listing or using the skill.
