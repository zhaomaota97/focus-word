#!/usr/bin/env python3
import os
import runpy
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
os.environ.setdefault('SHANBEI_DATA_SOURCE', 'local')
os.environ.setdefault('SHANBEI_LOCAL_ROOT', str(ROOT / 'local-data'))
if (ROOT / '.local' / 'postgres.json').is_file():
    os.environ.setdefault('SHANBEI_DB_ENGINE', 'postgresql')
    subprocess.run([sys.executable, str(ROOT / 'tools' / 'postgres_cluster.py'), 'ensure'], check=False)
else:
    os.environ.setdefault('SHANBEI_LOCAL_DB', str(ROOT / 'local-data' / 'shanbei-local.db'))
runpy.run_path(str(ROOT / 'tools' / 'shanbay_server.py'), run_name='__main__')
