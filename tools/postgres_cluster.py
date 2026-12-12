#!/usr/bin/env python3
from __future__ import annotations
import argparse,json,subprocess,sys,time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
CONFIG=ROOT/'.local'/'postgres.json'

def cfg():
    if not CONFIG.is_file(): raise SystemExit('missing .local/postgres.json')
    return json.loads(CONFIG.read_text(encoding='utf-8'))

def cmd(name,c):
    cl=c.get('cluster') or {}
    if name=='status':
        return subprocess.call([cl['pg_ctl'],'-D',cl['data_dir'],'status'])
    if name=='start':
        port=int(c['port'])
        return subprocess.call([cl['pg_ctl'],'-D',cl['data_dir'],'-o',f'-p {port}','-l',cl['log'],'start'])
    if name=='stop':
        return subprocess.call([cl['pg_ctl'],'-D',cl['data_dir'],'-m','fast','stop'])
    raise SystemExit(name)

def main():
    p=argparse.ArgumentParser(); p.add_argument('action',choices=['start','stop','status','ensure']); a=p.parse_args()
    c=cfg()
    if a.action=='ensure':
        result=cmd('status',c)
        if result!=0:
            result=cmd('start',c)
        return result
    return cmd(a.action,c)
if __name__=='__main__': raise SystemExit(main())