#!/usr/bin/env python3
"""Build and validate the FolioMark skill ZIP for Agensi upload."""

import argparse
import re
import stat
import zipfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SKILL_DIR = ROOT / "skills" / "foliomark"
PACKAGE_FILES = {
    "SKILL.md": SKILL_DIR / "SKILL.md",
    "app/main.py": ROOT / "main.py",
    "app/requirements.txt": ROOT / "requirements.txt",
}
SKILL_NAME = re.compile(r"^name:\s*([a-z0-9]+(?:-[a-z0-9]+)*)\s*$", re.MULTILINE)
SKILL_DESCRIPTION = re.compile(r'^description:\s*"([^"]+)"\s*$', re.MULTILINE)


def validate_skill_markdown(content):
    match = re.match(r"\A---\r?\n(.*?)\r?\n---(?:\r?\n|\Z)", content, re.DOTALL)
    if not match:
        raise ValueError("SKILL.md must start with YAML frontmatter.")
    frontmatter = match.group(1)
    if not SKILL_NAME.search(frontmatter):
        raise ValueError("SKILL.md frontmatter must include a valid name.")
    if not SKILL_DESCRIPTION.search(frontmatter):
        raise ValueError("SKILL.md frontmatter must include a quoted description.")


def validate_archive(archive_path):
    with zipfile.ZipFile(archive_path) as archive:
        names = archive.namelist()
        if names != list(PACKAGE_FILES):
            raise ValueError(
                "Unexpected ZIP layout; expected exactly: "
                + ", ".join(PACKAGE_FILES)
            )
        validate_skill_markdown(archive.read("SKILL.md").decode("utf-8"))
        for archive_name in ("app/main.py", "app/requirements.txt"):
            if not archive.read(archive_name):
                raise ValueError(f"{archive_name} must not be empty.")


def build_archive(output_path):
    missing = [str(path) for path in PACKAGE_FILES.values() if not path.is_file()]
    if missing:
        raise FileNotFoundError("Required package files are missing: " + ", ".join(missing))

    validate_skill_markdown(PACKAGE_FILES["SKILL.md"].read_text(encoding="utf-8"))
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(output_path, "w") as archive:
        for archive_name, source_path in PACKAGE_FILES.items():
            info = zipfile.ZipInfo(archive_name, date_time=(2020, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            archive.writestr(
                info,
                source_path.read_bytes(),
                compress_type=zipfile.ZIP_DEFLATED,
                compresslevel=9,
            )
    validate_archive(output_path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--output",
        type=Path,
        default=ROOT / "dist" / "foliomark-agensi-skill.zip",
        help="ZIP output path (default: dist/foliomark-agensi-skill.zip)",
    )
    args = parser.parse_args()
    build_archive(args.output)
    print(f"Built and validated {args.output}")


if __name__ == "__main__":
    main()
