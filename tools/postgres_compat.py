from __future__ import annotations
import json
import os
import re
from pathlib import Path
from typing import Any
import psycopg

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CONFIG = ROOT / '.local' / 'postgres.json'

PRIMARY_KEYS = {
    'book_items': ['book_id','vocabulary_id'],
    'books': ['id'],
    'checkins': ['id'],
    'collections': ['user_id','vocabulary_id','book_type'],
    'daily_items': ['user_id','book_id','learning_date','vocabulary_id'],
    'exam_api_records': ['article_id','method','path_key'],
    'exam_articles': ['id'],
    'exam_user_state': ['article_id'],
    'exam_web_assets': ['source_url'],
    'exam_web_pages': ['article_id'],
    'learning_items': ['user_id','book_id','vocabulary_id'],
    'library_ai': ['vocabulary_id'],
    'library_ai_answers': ['question_id'],
    'library_assets': ['source_url'],
    'library_book_coverage': ['book_id','vocabulary_id'],
    'library_detail_coverage': ['kind','vocabulary_id','dictionary_id'],
    'library_dictionaries': ['id'],
    'library_film_examples': ['vocabulary_id'],
    'library_frequencies': ['book_id','vocabulary_id'],
    'library_notes': ['vocabulary_id'],
    'library_vocab_details': ['vocabulary_id','dictionary_id','kind'],
    'local_accounts': ['account'],
    'local_ai_question_requests': ['question_id'],
    'local_sessions': ['token_hash'],
    'metadata': ['key'],
    'notes': ['id'],
    'quick_learning_books': ['user_id','book_id'],
    'quick_learning_items': ['user_id','book_id','vocabulary_id'],
    'settings': ['user_id','key'],
    'user_books': ['user_id','book_id'],
    'user_current_book': ['user_id'],
    'users': ['id'],
    'vocab_assess_answers': ['user_id','vocabtestid','vocab_id'],
    'vocab_assess_results': ['id'],
}

class CompatRow(dict):
    def __getitem__(self, key):
        if isinstance(key, int):
            return tuple(self.values())[key]
        return super().__getitem__(key)
    def __iter__(self):
        return iter(self.values())

def compat_row_factory(cursor):
    names = [d.name for d in (cursor.description or [])]
    def make(values):
        return CompatRow(zip(names, values))
    return make

def _convert_placeholders(sql: str) -> str:
    out=[]; in_single=False; i=0
    while i < len(sql):
        ch=sql[i]
        if ch=="'":
            out.append(ch)
            if in_single and i+1 < len(sql) and sql[i+1]=="'":
                out.append("'"); i+=2; continue
            in_single=not in_single; i+=1; continue
        if ch=='?' and not in_single:
            out.append('%s')
        else:
            out.append(ch)
        i+=1
    return ''.join(out)

def _escape_percent_literals(sql: str) -> str:
    out=[]; i=0
    while i < len(sql):
        if sql[i]=='%' and i+1 < len(sql) and sql[i+1] in 'sbt%':
            out.append(sql[i:i+2]); i+=2
        elif sql[i]=='%':
            out.append('%%'); i+=1
        else:
            out.append(sql[i]); i+=1
    return ''.join(out)


def translate_sql(sql: str) -> str:
    original=sql
    stripped=sql.strip()
    if stripped.upper().startswith('PRAGMA '):
        return ''
    sql=re.sub(r'\browid\b', '_ord', sql, flags=re.I)
    sql=sql.replace("json_each(b.raw_json,'$.tag_ids')", "jsonb_array_elements_text(b.raw_json::jsonb -> 'tag_ids')")
    sql=sql.replace("json_each(b.raw_json,'$.tab_ids')", "jsonb_array_elements_text(b.raw_json::jsonb -> 'tab_ids')")
    sql=sql.replace("date(?, '-6 day')", "(CAST(? AS date) - INTERVAL '6 day')")
    sql=sql.replace("learning_date>=(CAST(? AS date) - INTERVAL '6 day')", "CAST(learning_date AS date)>=(CAST(? AS date) - INTERVAL '6 day')")
    sql=re.sub(r'\bMAX\(([^(),]+),\s*([^()]+)\)', r'GREATEST(\1, \2)', sql, flags=re.I)
    sql=re.sub(r'\bMIN\(([^(),]+),\s*([^()]+)\)', r'LEAST(\1, \2)', sql, flags=re.I)

    m=re.match(r'^(\s*)INSERT\s+OR\s+(IGNORE|REPLACE)\s+INTO\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]+)\)(.*)$', sql, flags=re.I|re.S)
    if m:
        lead, mode, table, cols_text, tail = m.groups()
        cols=[c.strip().strip('"') for c in cols_text.split(',')]
        sql=f'{lead}INSERT INTO {table} ({cols_text}){tail}'
        if 'ON CONFLICT' not in sql.upper():
            if mode.upper()=='IGNORE':
                sql=sql.rstrip().rstrip(';')+' ON CONFLICT DO NOTHING'
            else:
                pk=PRIMARY_KEYS.get(table)
                if pk:
                    updates=[c for c in cols if c not in pk]
                    conflict='('+','.join(pk)+')'
                    update_sql=', '.join(f'{c}=excluded.{c}' for c in updates)
                    sql=sql.rstrip().rstrip(';')+f' ON CONFLICT {conflict} DO UPDATE SET {update_sql}'
                else:
                    sql=sql.rstrip().rstrip(';')+' ON CONFLICT DO NOTHING'
    return _escape_percent_literals(_convert_placeholders(sql))

class Cursor:
    def __init__(self, cursor):
        self._cursor=cursor
    def __enter__(self):
        return self
    def __exit__(self, exc_type, exc, tb):
        self.close()
        return False
    def execute(self, sql, params=None):
        sql=translate_sql(sql)
        if not sql:
            return self
        self._cursor.execute(sql, params or ())
        return self
    def executemany(self, sql, seq):
        sql=translate_sql(sql)
        if sql:
            self._cursor.executemany(sql, seq)
        return self
    def fetchone(self):
        return self._cursor.fetchone()
    def fetchall(self):
        return self._cursor.fetchall()
    def __iter__(self):
        return iter(self._cursor)
    def close(self):
        self._cursor.close()
    @property
    def description(self): return self._cursor.description
    @property
    def rowcount(self): return self._cursor.rowcount
    @property
    def lastrowid(self): return None

class Connection:
    def __init__(self, conn):
        self._conn=conn
    def cursor(self): return Cursor(self._conn.cursor())
    def execute(self, sql, params=None): return self.cursor().execute(sql, params)
    def executemany(self, sql, seq): return self.cursor().executemany(sql, seq)
    def executescript(self, script):
        for statement in script.split(';'):
            if statement.strip(): self.execute(statement)
        return self
    def commit(self): self._conn.commit()
    def rollback(self): self._conn.rollback()
    def close(self): self._conn.close()

def config_path() -> Path:
    return Path(os.environ.get('SHANBEI_PG_CONFIG', str(DEFAULT_CONFIG)))

def load_config():
    path=config_path()
    if path.is_file():
        return json.loads(path.read_text(encoding='utf-8'))
    url=os.environ.get('SHANBEI_DATABASE_URL')
    if url:
        return {'url':url}
    return None

def configured() -> bool:
    return load_config() is not None

def connect():
    cfg=load_config()
    if not cfg:
        raise RuntimeError('PostgreSQL config missing')
    if cfg.get('url'):
        raw=psycopg.connect(cfg['url'],autocommit=True,connect_timeout=10,row_factory=compat_row_factory)
    else:
        raw=psycopg.connect(host=cfg['host'],port=int(cfg['port']),dbname=cfg['database'],user=cfg['user'],password=cfg['password'],sslmode=cfg.get('sslmode','disable'),autocommit=True,connect_timeout=10,row_factory=compat_row_factory,options='-c search_path=app,pokedex,public')
    return Connection(raw)

def safe_status() -> str:
    cfg=load_config()
    if not cfg: return 'sqlite'
    if cfg.get('url'):
        return re.sub(r'://[^@]+@', '://***@', cfg['url'])
    return f"postgresql://{cfg.get('user')}@{cfg.get('host')}:{cfg.get('port')}/{cfg.get('database')}"