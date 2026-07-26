import subprocess
import sys
import time
import webbrowser
import os

def main():
    print("===================================================")
    print("  DocuMind AI - Enterprise Edition Launcher (VS Code)")
    print("===================================================")
    print("\nStarting services in the background...\n")

    processes = []
    
    # Get the absolute path of the directory containing this script
    SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

    try:
        # 1. Start FastAPI Backend
        print("Starting FastAPI Backend...")
        backend_proc = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "backend.app:app", "--reload"],
            cwd=SCRIPT_DIR,
            stdout=sys.stdout,
            stderr=sys.stderr
        )
        processes.append(("FastAPI", backend_proc))

        # 2. Start React Frontend (Vite)
        print("Starting React Frontend (Vite)...")
        frontend_proc = subprocess.Popen(
            ["npm", "run", "dev"],
            cwd=os.path.join(SCRIPT_DIR, "frontend"),
            shell=True,
            stdout=sys.stdout,
            stderr=sys.stderr
        )
        processes.append(("React Vite", frontend_proc))

        print("\nServices are starting up! Waiting 4 seconds before opening browser...")
        time.sleep(4)

        # Open browser to Vite server
        print("Opening application in your default browser...")
        webbrowser.open("http://localhost:5173")

        print("\n===================================================")
        print("DocuMind AI is running! Press the 'Stop' square button")
        print("in VS Code (top right) to kill the servers.")
        print("===================================================\n")

        # Keep the main thread alive so it doesn't immediately exit
        # and so VS Code's "Stop" button can kill the subprocesses.
        while True:
            time.sleep(1)

    except KeyboardInterrupt:
        print("\nShutting down services...")
    finally:
        for name, proc in processes:
            print(f"Terminating {name}...")
            proc.kill()
        print("Shutdown complete.")

if __name__ == "__main__":
    main()
