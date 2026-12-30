import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
BUILD_SCRIPT = ROOT / "scripts" / "build_agensi_skill.py"
EXPECTED_ENTRIES = ["SKILL.md", "app/main.py", "app/requirements.txt"]


class BuildAgensiSkillTests(unittest.TestCase):
    def test_build_produces_valid_reproducible_skill_zip(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            archive_path = Path(temp_dir) / "foliomark-skill.zip"
            command = [sys.executable, str(BUILD_SCRIPT), "--output", str(archive_path)]

            subprocess.run(command, cwd=ROOT, check=True, capture_output=True, text=True)
            first_build = archive_path.read_bytes()
            subprocess.run(command, cwd=ROOT, check=True, capture_output=True, text=True)
            self.assertEqual(archive_path.read_bytes(), first_build)

            with zipfile.ZipFile(archive_path) as archive:
                self.assertEqual(archive.namelist(), EXPECTED_ENTRIES)
                skill_markdown = archive.read("SKILL.md").decode("utf-8")
                self.assertRegex(skill_markdown, r"\A---\r?\n")
                self.assertIn("name: foliomark-document-summary", skill_markdown)
                self.assertRegex(
                    skill_markdown,
                    r'(?m)^description: ".+"\r?$',
                    msg=skill_markdown,
                )
                self.assertIn("GEMINI_API_KEY", skill_markdown)
                self.assertIn("GEMINI_API_KEY", archive.read("app/main.py").decode("utf-8"))
                self.assertTrue(archive.read("app/requirements.txt"))


if __name__ == "__main__":
    unittest.main()
