import subprocess
import sys
import os

def main():
    env = {**os.environ, "PORT": "8000"}
    backend_proc = subprocess.Popen([sys.executable, "main.py"], env=env)
    frontend_proc = subprocess.Popen(["npx", "vite", "--port=3000", "--host=0.0.0.0"])

    try:
        backend_proc.wait()
        frontend_proc.wait()
    except KeyboardInterrupt:
        backend_proc.terminate()
        frontend_proc.terminate()

if __name__ == "__main__":
    main()
