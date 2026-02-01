import sys
from pathlib import Path

# Add inventory-service folder to PYTHONPATH so "import app" works
BASE_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BASE_DIR))
