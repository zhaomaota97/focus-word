#!/usr/bin/env python3
from __future__ import annotations

import argparse
import difflib
import hashlib
import hmac
import json
import os
import random
import re
import secrets
import sqlite3
import threading

import postgres_compat
from dataclasses import dataclass
from functools import lru_cache
from datetime import datetime, timedelta, timezone
from pathlib import Path

from bay4_codec import encode as bay4_encode
from typing import Any
from urllib.parse import parse_qs, urlencode

ROOT = Path(__file__).resolve().parents[1]
LOCAL_ROOT = Path(os.environ.get('SHANBEI_LOCAL_ROOT', ROOT / 'local-data')).resolve()
DB_PATH = Path(os.environ.get('SHANBEI_LOCAL_DB', LOCAL_ROOT / 'shanbei-local.db')).resolve()
MEDIA_ROOT = LOCAL_ROOT / 'media'
EXAM_ROOT = LOCAL_ROOT / 'exam'
OFFLINE_DB = LOCAL_ROOT / 'offline_vocabs_20260708.db'
LOCAL_USER_ID = 'local-user-001'
_LOCAL_ACCOUNT_DIGEST = hashlib.sha256(b'shanbei-local-account').digest()
LOCAL_PUBLIC_USER_ID = ''.join(chr(ord('a') + value % 26) for value in _LOCAL_ACCOUNT_DIGEST[:6])
LOCAL_PUBLIC_USER_ID_INT = 100000000 + int.from_bytes(_LOCAL_ACCOUNT_DIGEST[6:10], 'big') % 900000000
LOCAL_ACCOUNT_NAME = 'Phone_' + _LOCAL_ACCOUNT_DIGEST.hex()[:16]
LOCAL_AVATAR_URL = '/apk-resources/res/drawable-xxhdpi/biz_words_profile_default_avatar.png'
SCHEMA_VERSION = 5
LOCAL_PRIVILEGE_EXPIRES_AT = '2099-12-31T23:59:59+00:00'
LOCAL_PRIVILEGE_EXPIRES_DATE = '2099-12-31'


def local_vip_status() -> dict[str, Any]:
    return {
        'status': 'WITHIN_PERIOD',
        'is_vip': True,
        'vip_status': True,
        'is_big_member': True,
    }


def local_user_privilege() -> dict[str, Any]:
    return {
        'id': 'local-all-access',
        'user_id': LOCAL_USER_ID,
        'created_at': '2020-01-01T00:00:00+00:00',
        'updated_at': '2020-01-01T00:00:00+00:00',
        'expire_at': LOCAL_PRIVILEGE_EXPIRES_AT,
        'last_makeup_checkin_at': None,
    }


def local_user_privileges() -> dict[str, Any]:
    return {
        'objects': [{
            'privilege': 'BIG_MEMBER',
            'expire_at': LOCAL_PRIVILEGE_EXPIRES_DATE,
            'left_days': 99999,
            'valid_days': 99999,
        }]
    }

RATIO_GROUPS = [
    {'default_learning_task_id': 'cafan', 'ratio': '1:2', 'description': '\u8f7b\u677e\u590d\u4e60', 'learning_tasks': [
        {'id': 'bsjlni', 'new_count': 5, 'review_count': 10},
        {'id': 'cafan', 'new_count': 10, 'review_count': 20},
        {'id': 'balqtu', 'new_count': 15, 'review_count': 30}]},
    {'default_learning_task_id': 'iycfg', 'ratio': '1:3', 'description': '\u4e2d\u7b49\u590d\u4e60\u5f3a\u5ea6', 'learning_tasks': [
        {'id': 'iycfg', 'new_count': 5, 'review_count': 15},
        {'id': 'wnzun', 'new_count': 10, 'review_count': 30},
        {'id': 'bvfjmu', 'new_count': 15, 'review_count': 45}]},
    {'default_learning_task_id': 'ksxwl', 'ratio': '1:4', 'description': '\u52a0\u5f3a\u590d\u4e60', 'learning_tasks': [
        {'id': 'zkvse', 'new_count': 5, 'review_count': 20},
        {'id': 'ksxwl', 'new_count': 10, 'review_count': 40},
        {'id': 'bbohes', 'new_count': 15, 'review_count': 60}]},
]


def _json(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def _loads(value: str | None, default: Any = None) -> Any:
    try:
        return json.loads(value) if value else default
    except json.JSONDecodeError:
        return default


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _today() -> str:
    return datetime.now().astimezone().date().isoformat()


def _tomorrow() -> str:
    return (datetime.now().astimezone().date() + timedelta(days=1)).isoformat()


class LocalApiError(RuntimeError):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status


@dataclass
class LocalResponse:
    status: int
    payload: Any = None


@lru_cache(maxsize=1)
def _exam_vocab_query_index() -> dict[str, Any]:
    index_path = EXAM_ROOT / 'vocab-query-index.json'
    return _loads(index_path.read_text(encoding='utf-8'), {}) if index_path.is_file() else {}


class LocalBackend:
    _AI_MATCH_THRESHOLD = 46.0
    _AI_INTENT_WORDS = {
        'structure': ('词根', '词缀', '前缀', '后缀', '结构', '构成', '组成', 'root', 'prefix', 'suffix', 'structure'),
        'meaning': ('意思', '含义', '释义', '区别', '辨析', '翻译', '意味着', 'meaning', 'mean', 'difference', 'synonym'),
        'usage': ('用法', '怎么用', '如何使用', '使用', '怎么使', 'usage', 'how to use', 'use'),
        'collocation': ('搭配', '短语', '固定搭配', 'collocation', 'phrase', 'pattern'),
        'example': ('例句', '造句', '例子', 'example', 'sentence'),
        'memory': ('记忆', '怎么记', '记住', '助记', 'remember', 'memory', 'mnemonic'),
        'metaphor': ('隐喻', '比喻', 'metaphor'),
        'sense-evolution': ('词源', '演变', '来源', '起源', 'origin', 'evolution'),
        'grammar': ('语法', '可数', '不可数', '及物', '不及物', '形式', 'grammar', 'countable', 'uncountable', 'transitive', 'intransitive', 'form'),
        'academic': ('学术', '语境', '专业', '领域', 'academic'),
    }
    _AI_TAG_INTENTS = {
        'structure': 'structure',
        'meaning': 'meaning', 'synonym': 'meaning', 'less_sense': 'meaning', 'antonym': 'meaning',
        'usage': 'usage',
        'collocation': 'collocation', 'pattern': 'collocation',
        'example': 'example',
        'mnemonic': 'memory', 'momo': 'memory',
        'metaphor': 'metaphor',
        'sense-evolution': 'sense-evolution',
        'countable': 'grammar', 'transitive': 'grammar', 'form': 'grammar', 'less_pos': 'grammar',
        'register': 'grammar', 'connotation': 'grammar',
        'academic': 'academic',
    }
    _AI_QUERY_STOPWORDS = {
        'a', 'an', 'and', 'are', 'as', 'be', 'can', 'could', 'do', 'does', 'for', 'from', 'how',
        'i', 'in', 'is', 'it', 'me', 'of', 'on', 'or', 'please', 'should', 'tell', 'that', 'the',
        'this', 'to', 'what', 'when', 'where', 'which', 'who', 'why', 'will', 'with', 'would',
    }
    _AI_QUERY_GENERIC = (
        '请问', '请', '怎么', '怎样', '如何', '为什么', '为何',
        '什么', '是不是', '可以', '能不能', '能', '可', '一下',
        '说说', '讲讲', '告诉我', '这个', '那个', '单词',
    )
    def __init__(self, db_path: Path = DB_PATH):
        self.db_path = db_path
        self._lock = threading.Lock()
        self._ready = False
        self.pg_config = postgres_compat.load_config()
        explicit = os.environ.get('SHANBEI_DB_ENGINE', '').strip().lower()
        db_value = str(db_path).strip().lower()
        try:
            explicit_sqlite_path = Path(db_path).resolve() != Path(DB_PATH).resolve()
        except Exception:
            explicit_sqlite_path = False
        if db_value.startswith(('postgres:', 'postgresql:')):
            self.engine = 'postgresql'
        elif explicit:
            self.engine = 'postgresql' if explicit in {'postgres', 'postgresql'} else 'sqlite'
        elif os.environ.get('SHANBEI_LOCAL_DB') or explicit_sqlite_path:
            self.engine = 'sqlite'
        elif self.pg_config:
            self.engine = 'postgresql'
        else:
            self.engine = 'sqlite'

    @property
    def enabled(self) -> bool:
        return os.environ.get('SHANBEI_DATA_SOURCE', 'upstream').lower() == 'local'

    def connect(self) -> sqlite3.Connection:
        if self.engine == 'postgresql':
            return postgres_compat.connect()
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(self.db_path, timeout=30)
        conn.row_factory = sqlite3.Row
        conn.execute('PRAGMA foreign_keys=ON')
        conn.execute('PRAGMA busy_timeout=30000')
        return conn

    def ensure_schema(self) -> None:
        if self._ready:
            return
        if self.engine == 'postgresql':
            with self._lock:
                if self._ready:
                    return
                conn = self.connect()
                try:
                    row = conn.execute("SELECT count(distinct table_name) FROM information_schema.tables WHERE table_schema='app' AND table_name IN ('metadata','users','books','book_items','user_books','library_vocab_details')").fetchone()
                    if int(row[0]) < 6:
                        raise RuntimeError('PostgreSQL schema is incomplete; finish migration first')
                    conn.execute('ALTER TABLE learning_items ADD COLUMN IF NOT EXISTS ever_known INTEGER NOT NULL DEFAULT 0')
                    conn.execute("UPDATE learning_items SET ever_known=1 WHERE state='known' OR schedule=3")
                    conn.execute("INSERT INTO metadata(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", ('schemaVersion', str(SCHEMA_VERSION)))
                    self._ensure_user(conn)
                    conn.commit()
                finally:
                    conn.close()
                self._ready = True
            return
        with self._lock:
            if self._ready:
                return
            conn = self.connect()
            conn.execute('PRAGMA journal_mode=WAL')
            conn.executescript('''
            CREATE TABLE IF NOT EXISTS metadata(key TEXT PRIMARY KEY, value TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, username TEXT NOT NULL, nickname TEXT NOT NULL,
              avatar_url TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, raw_json TEXT NOT NULL DEFAULT '{}');
            CREATE TABLE IF NOT EXISTS local_accounts(
              account TEXT PRIMARY KEY COLLATE NOCASE,
              user_id TEXT NOT NULL,
              password_hash TEXT NOT NULL,
              created_at TEXT NOT NULL,
              updated_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS local_sessions(
              token_hash TEXT PRIMARY KEY,
              user_id TEXT NOT NULL,
              csrf_token TEXT NOT NULL,
              created_at TEXT NOT NULL,
              expires_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_local_sessions_user ON local_sessions(user_id);
            CREATE INDEX IF NOT EXISTS idx_local_sessions_expires ON local_sessions(expires_at);
            CREATE TABLE IF NOT EXISTS books(id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
              icon_url TEXT NOT NULL DEFAULT '', book_type INTEGER NOT NULL DEFAULT 0, dictionary_id TEXT NOT NULL DEFAULT 'eeyvu',
              total_count INTEGER NOT NULL DEFAULT 0, raw_json TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS book_items(book_id TEXT NOT NULL, vocabulary_id TEXT NOT NULL,
              sequence INTEGER NOT NULL DEFAULT 0, word TEXT NOT NULL, raw_json TEXT NOT NULL,
              PRIMARY KEY(book_id, vocabulary_id), FOREIGN KEY(book_id) REFERENCES books(id) ON DELETE CASCADE);
            CREATE INDEX IF NOT EXISTS idx_book_items_order ON book_items(book_id, sequence);
            CREATE TABLE IF NOT EXISTS user_books(user_id TEXT NOT NULL, book_id TEXT NOT NULL,
              status INTEGER NOT NULL DEFAULT 0, learning_task_id TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL,
              updated_at TEXT NOT NULL, raw_json TEXT NOT NULL DEFAULT '{}', PRIMARY KEY(user_id, book_id));
            CREATE TABLE IF NOT EXISTS user_current_book(user_id TEXT PRIMARY KEY, book_id TEXT NOT NULL, updated_at TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS learning_items(user_id TEXT NOT NULL, book_id TEXT NOT NULL, vocabulary_id TEXT NOT NULL,
              state TEXT NOT NULL DEFAULT 'active', item_type INTEGER NOT NULL DEFAULT 0, schedule INTEGER NOT NULL DEFAULT 0,
              failed_count REAL NOT NULL DEFAULT 0, unknown_count INTEGER NOT NULL DEFAULT 0, ever_known INTEGER NOT NULL DEFAULT 0,
              first_seen_at TEXT NOT NULL, updated_at TEXT NOT NULL, next_review_date TEXT, raw_json TEXT NOT NULL DEFAULT '{}',
              PRIMARY KEY(user_id, book_id, vocabulary_id));
            CREATE TABLE IF NOT EXISTS daily_items(user_id TEXT NOT NULL, book_id TEXT NOT NULL, learning_date TEXT NOT NULL,
              vocabulary_id TEXT NOT NULL, item_type INTEGER NOT NULL, turn INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL,
              PRIMARY KEY(user_id, book_id, learning_date, vocabulary_id));
            CREATE TABLE IF NOT EXISTS quick_learning_books(user_id TEXT NOT NULL, book_id TEXT NOT NULL,
              turn_count INTEGER NOT NULL DEFAULT 1, misorder INTEGER NOT NULL DEFAULT 0, learning_time INTEGER NOT NULL DEFAULT 0,
              updated_at TEXT NOT NULL, PRIMARY KEY(user_id, book_id));
            CREATE TABLE IF NOT EXISTS quick_learning_items(user_id TEXT NOT NULL, book_id TEXT NOT NULL,
              vocabulary_id TEXT NOT NULL, learned INTEGER NOT NULL DEFAULT 0, simple INTEGER NOT NULL DEFAULT 0,
              learned_at TEXT, updated_at TEXT NOT NULL, PRIMARY KEY(user_id, book_id, vocabulary_id));
            CREATE INDEX IF NOT EXISTS idx_quick_learning_items_order ON quick_learning_items(user_id, book_id, learned, updated_at);
            CREATE TABLE IF NOT EXISTS checkins(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL,
              checkin_date TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE(user_id, checkin_date));
            CREATE TABLE IF NOT EXISTS collections(user_id TEXT NOT NULL, vocabulary_id TEXT NOT NULL,
              book_type INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL,
              PRIMARY KEY(user_id, vocabulary_id, book_type));
            CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY, user_id TEXT NOT NULL, vocabulary_id TEXT NOT NULL,
              content TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS settings(user_id TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL,
              updated_at TEXT NOT NULL, PRIMARY KEY(user_id, key));
            CREATE TABLE IF NOT EXISTS vocab_assess_answers(user_id TEXT NOT NULL, vocabtestid TEXT NOT NULL,
              vocab_id TEXT NOT NULL, score INTEGER NOT NULL, rank INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL,
              PRIMARY KEY(user_id, vocabtestid, vocab_id));
            CREATE TABLE IF NOT EXISTS vocab_assess_results(id TEXT PRIMARY KEY, user_id TEXT NOT NULL,
              test_type INTEGER NOT NULL, vocabtestid TEXT NOT NULL, size INTEGER NOT NULL, over_rate REAL NOT NULL DEFAULT 0,
              created_at TEXT NOT NULL, updated_at TEXT NOT NULL, raw_json TEXT NOT NULL);
            CREATE INDEX IF NOT EXISTS idx_vocab_assess_results_user_type ON vocab_assess_results(user_id, test_type, updated_at DESC);
            CREATE TABLE IF NOT EXISTS library_vocab_details(vocabulary_id TEXT NOT NULL,
              dictionary_id TEXT NOT NULL DEFAULT '', kind TEXT NOT NULL, payload_json TEXT NOT NULL,
              updated_at TEXT NOT NULL, PRIMARY KEY(vocabulary_id, dictionary_id, kind));
            CREATE INDEX IF NOT EXISTS idx_library_vocab_kind ON library_vocab_details(kind, vocabulary_id);
            CREATE INDEX IF NOT EXISTS idx_library_vocab_kind_dict ON library_vocab_details(kind, dictionary_id, vocabulary_id);
            CREATE TABLE IF NOT EXISTS library_frequencies(book_id TEXT NOT NULL, vocabulary_id TEXT NOT NULL,
              payload_json TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY(book_id, vocabulary_id));
            CREATE INDEX IF NOT EXISTS idx_library_frequencies_vocab ON library_frequencies(vocabulary_id);
            CREATE TABLE IF NOT EXISTS library_notes(vocabulary_id TEXT PRIMARY KEY, payload_json TEXT NOT NULL,
              updated_at TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS library_ai(vocabulary_id TEXT PRIMARY KEY, payload_json TEXT NOT NULL,
              updated_at TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS library_ai_answers(question_id TEXT PRIMARY KEY, vocabulary_id TEXT NOT NULL,
              payload_json TEXT NOT NULL, updated_at TEXT NOT NULL);
            CREATE INDEX IF NOT EXISTS idx_library_ai_answers_vocab ON library_ai_answers(vocabulary_id);
            CREATE TABLE IF NOT EXISTS local_ai_question_requests(question_id TEXT PRIMARY KEY, user_id TEXT NOT NULL,
              vocabulary_id TEXT NOT NULL, content TEXT NOT NULL, matched_question_id TEXT NOT NULL DEFAULT '',
              source TEXT NOT NULL DEFAULT 'local_question_library', created_at TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS library_film_examples(vocabulary_id TEXT PRIMARY KEY, payload_json TEXT NOT NULL,
              updated_at TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS library_dictionaries(id TEXT PRIMARY KEY, payload_json TEXT NOT NULL,
              updated_at TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS library_assets(source_url TEXT PRIMARY KEY, local_url TEXT NOT NULL,
              content_type TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL);
            ''')
            columns = {row['name'] for row in conn.execute('PRAGMA table_info(learning_items)').fetchall()}
            if 'ever_known' not in columns:
                conn.execute('ALTER TABLE learning_items ADD COLUMN ever_known INTEGER NOT NULL DEFAULT 0')
            conn.execute("UPDATE learning_items SET ever_known=1 WHERE state='known' OR schedule=3")
            conn.execute('INSERT INTO metadata(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
                         ('schemaVersion', str(SCHEMA_VERSION)))
            self._ensure_user(conn)
            conn.commit()
            conn.close()
            self._ready = True

    def _ensure_user(self, conn: sqlite3.Connection) -> sqlite3.Row:
        row = conn.execute('SELECT * FROM users WHERE id=?', (LOCAL_USER_ID,)).fetchone()
        if row:
            if row['username'] == 'local_user' or row['nickname'] == '\u672c\u5730\u5b66\u4e60\u8005':
                conn.execute('UPDATE users SET username=?,nickname=? WHERE id=?',
                             (LOCAL_ACCOUNT_NAME, LOCAL_ACCOUNT_NAME, LOCAL_USER_ID))
                conn.commit()
                return conn.execute('SELECT * FROM users WHERE id=?', (LOCAL_USER_ID,)).fetchone()
            return row
        conn.execute('INSERT OR IGNORE INTO users(id,username,nickname,avatar_url,created_at,raw_json) VALUES(?,?,?,?,?,?)',
                     (LOCAL_USER_ID, LOCAL_ACCOUNT_NAME, LOCAL_ACCOUNT_NAME, '', _now(), '{}'))
        return conn.execute('SELECT * FROM users WHERE id=?', (LOCAL_USER_ID,)).fetchone()

    def status(self) -> dict[str, Any]:
        self.ensure_schema()
        conn = self.connect()
        current = conn.execute('SELECT book_id FROM user_current_book WHERE user_id=?', (LOCAL_USER_ID,)).fetchone()
        db_label = postgres_compat.safe_status() if self.engine == 'postgresql' else str(self.db_path)
        result = {'ok': True, 'mode': 'local', 'db': db_label, 'schemaVersion': SCHEMA_VERSION,
                  'books': conn.execute('SELECT COUNT(*) FROM books').fetchone()[0],
                  'bookItems': conn.execute('SELECT COUNT(*) FROM book_items').fetchone()[0],
                  'currentBookId': current['book_id'] if current else '', 'userId': LOCAL_USER_ID}
        conn.close()
        return result

    def _first_book(self, conn: sqlite3.Connection):
        return conn.execute("SELECT * FROM books ORDER BY CASE WHEN id='bklsbu' THEN 0 ELSE 1 END,rowid LIMIT 1").fetchone()

    def _ensure_user_book(self, conn: sqlite3.Connection, book_id: str) -> sqlite3.Row:
        row = conn.execute('SELECT * FROM user_books WHERE user_id=? AND book_id=?', (LOCAL_USER_ID, book_id)).fetchone()
        if row:
            return row
        if not conn.execute('SELECT 1 FROM books WHERE id=?', (book_id,)).fetchone():
            raise LocalApiError(404, 'book not found')
        now = _now()
        conn.execute('INSERT OR IGNORE INTO user_books(user_id,book_id,status,learning_task_id,created_at,updated_at,raw_json) VALUES(?,?,?,?,?,?,?)',
                     (LOCAL_USER_ID, book_id, 0, 'iycfg', now, now, '{}'))
        conn.commit()
        return conn.execute('SELECT * FROM user_books WHERE user_id=? AND book_id=?', (LOCAL_USER_ID, book_id)).fetchone()

    def _ensure_current_book(self, conn: sqlite3.Connection):
        row = conn.execute('SELECT b.* FROM user_current_book c JOIN books b ON b.id=c.book_id WHERE c.user_id=?',
                           (LOCAL_USER_ID,)).fetchone()
        if row:
            self._ensure_user_book(conn, row['id'])
            return row
        book = self._first_book(conn)
        if not book:
            raise LocalApiError(404, 'no local books have been imported')
        self._ensure_user_book(conn, book['id'])
        conn.execute('INSERT INTO user_current_book(user_id,book_id,updated_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET book_id=excluded.book_id,updated_at=excluded.updated_at',
                     (LOCAL_USER_ID, book['id'], _now()))
        conn.commit()
        return book

    def _book_payload(self, row: sqlite3.Row) -> dict[str, Any]:
        raw = _loads(row['raw_json'], {})
        raw.update({'id': row['id'], 'name': row['name'], 'description': row['description'],
                    'icon_url': row['icon_url'], 'book_type': row['book_type'],
                    'dictionary_id': row['dictionary_id'], 'total_count': row['total_count']})
        raw.setdefault('is_custom', row['id'].startswith('custom-'))
        return raw

    def handle(self, method: str, path: str, query: str, body: bytes | None) -> LocalResponse | None:
        if not self.enabled:
            return None
        self.ensure_schema()
        try:
            return self._route(method.upper(), path, parse_qs(query, keep_blank_values=True), self._decode_body(body))
        except LocalApiError as exc:
            return LocalResponse(exc.status, {'error': str(exc), 'message': str(exc)})

    @staticmethod
    def _decode_body(body: bytes | None) -> Any:
        if not body:
            return {}
        text = body.decode('utf-8', errors='replace')
        if not text:
            return {}
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            return text

    def _require_pokedex(self) -> None:
        if self.engine != 'postgresql':
            raise LocalApiError(503, 'Pokedex data requires PostgreSQL')

    @staticmethod
    def _query_int(query: dict[str, list[str]], key: str, default: int, minimum: int, maximum: int) -> int:
        raw = (query.get(key) or [str(default)])[0]
        try:
            value = int(raw)
        except (TypeError, ValueError):
            value = default
        return max(minimum, min(maximum, value))

    def _pokedex_book(self, conn, query: dict[str, list[str]] | None = None) -> dict[str, Any]:
        book_id = ((query or {}).get('book_id') or [''])[0].strip()
        if not book_id:
            book_id = str(self._ensure_current_book(conn)['id'])
        row = conn.execute(
            'SELECT id,name,description,icon_url,total_count FROM app.books WHERE id=?',
            (book_id,),
        ).fetchone()
        if not row:
            raise LocalApiError(404, 'book not found')
        book = dict(row)
        book['word_count'] = int(conn.execute(
            'SELECT count(*) FROM app.book_items WHERE book_id=?', (book['id'],)
        ).fetchone()[0])
        book['total_count'] = int(book.get('total_count') or book['word_count'])
        return book

    def pokedex_catalog_payload(self, query: dict[str, list[str]] | None = None) -> dict[str, Any]:
        self._require_pokedex()
        conn = self.connect()
        try:
            book = self._pokedex_book(conn, query)
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT c.category_id AS id, c.code, c.group_key, c.group_name,
                           c.name, c.method, c.definition,
                           count(wc.vocabulary_id) AS word_count
                    FROM pokedex.pokedex_categories c
                    JOIN pokedex.word_categories wc ON wc.category_id = c.category_id
                    JOIN app.book_items bi ON bi.vocabulary_id = wc.vocabulary_id AND bi.book_id = ?
                    GROUP BY c._ord, c.category_id, c.code, c.group_key, c.group_name,
                             c.name, c.method, c.definition
                    HAVING count(wc.vocabulary_id) > 0
                    ORDER BY c._ord
                """, (book['id'],))
                categories = []
                for row in cur.fetchall():
                    item = dict(row)
                    item['id'] = int(item['id'])
                    item['word_count'] = int(item['word_count'] or 0)
                    categories.append(item)
                cur.execute("""
                    SELECT
                      (SELECT count(*) FROM app.book_items WHERE book_id=?) AS words,
                      (SELECT count(*) FROM pokedex.word_categories wc
                         JOIN app.book_items bi ON bi.vocabulary_id=wc.vocabulary_id
                         WHERE bi.book_id=? AND wc.source LIKE 'ai_%') AS ai_mappings,
                      (SELECT count(*) FROM pokedex.word_culture culture
                         JOIN app.book_items bi ON bi.vocabulary_id=culture.vocabulary_id
                         WHERE bi.book_id=?) AS culture_notes
                """, (book['id'], book['id'], book['id']))
                stats = dict(cur.fetchone())
                stats = {key: int(value or 0) for key, value in stats.items()}
                stats['categories'] = len(categories)
        finally:
            conn.close()
        groups = []
        by_group: dict[str, dict[str, Any]] = {}
        for category in categories:
            key = category['group_key']
            group = by_group.get(key)
            if group is None:
                group = {
                    'key': key,
                    'name': category['group_name'],
                    'category_count': 0,
                    'classification_count': 0,
                }
                by_group[key] = group
                groups.append(group)
            group['category_count'] += 1
            group['classification_count'] += category['word_count']
        return {'book': book, 'groups': groups, 'categories': categories, 'stats': stats}

    def pokedex_category_payload(self, category_id: int, book_id: str = '') -> dict[str, Any]:
        self._require_pokedex()
        conn = self.connect()
        try:
            book = self._pokedex_book(conn, {'book_id': [book_id]} if book_id else None)
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT c.category_id AS id, c.code, c.group_key, c.group_name,
                           c.name, c.method, c.definition,
                           count(wc.vocabulary_id) AS word_count
                    FROM pokedex.pokedex_categories c
                    JOIN pokedex.word_categories wc ON wc.category_id = c.category_id
                    JOIN app.book_items bi ON bi.vocabulary_id = wc.vocabulary_id AND bi.book_id = ?
                    WHERE c.category_id = ?
                    GROUP BY c._ord, c.category_id, c.code, c.group_key, c.group_name,
                             c.name, c.method, c.definition
                    HAVING count(wc.vocabulary_id) > 0
                """, (book['id'], category_id))
                row = cur.fetchone()
                if not row:
                    raise LocalApiError(404, 'Pokedex category not found in current book')
                category = dict(row)
                category['id'] = int(category['id'])
                category['word_count'] = int(category['word_count'] or 0)
                category['book_id'] = book['id']
                return category
        finally:
            conn.close()

    def pokedex_category_words_payload(self, category_id: int, query: dict[str, list[str]]) -> dict[str, Any]:
        self._require_pokedex()
        book_id = (query.get('book_id') or [''])[0].strip()
        category = self.pokedex_category_payload(category_id, book_id)
        page = self._query_int(query, 'page', 1, 1, 1000000)
        ipp = self._query_int(query, 'ipp', 60, 1, 200)
        offset = (page - 1) * ipp
        conn = self.connect()
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT DISTINCT w.vocabulary_id, w.word, w.pos_json, w.syllable, w.ipa_uk, w.ipa_us,
                           s.definition_cn, s.pos AS definition_pos,
                           li.state AS learning_state, li.schedule, li.failed_count, li.unknown_count,
                           li.first_seen_at, li.updated_at AS learning_updated_at, li.ever_known,
                           COALESCE(ov.weight, 1000000000) AS sort_weight
                    FROM pokedex.word_categories wc
                    JOIN pokedex.words w ON w.vocabulary_id = wc.vocabulary_id
                    JOIN app.book_items bi ON bi.vocabulary_id = w.vocabulary_id AND bi.book_id = ?
                    LEFT JOIN app.learning_items li ON li.user_id=? AND li.book_id=?
                      AND li.vocabulary_id=w.vocabulary_id
                    LEFT JOIN app.offline_vocabs ov ON ov.vocabulary_id = w.vocabulary_id
                    LEFT JOIN LATERAL (
                        SELECT sense.definition_cn, sense.pos
                        FROM app.offline_senses sense
                        WHERE sense.vocabulary_id = w.vocabulary_id
                        ORDER BY CASE WHEN sense.dictionary_id = 'eeyvu' THEN 0 ELSE 1 END, sense.id
                        LIMIT 1
                    ) s ON TRUE
                    WHERE wc.category_id = ?
                    ORDER BY sort_weight, w.word
                    LIMIT ? OFFSET ?
                """, (category['book_id'], LOCAL_USER_ID, category['book_id'], category_id, ipp, offset))
                words = []
                for row in cur.fetchall():
                    item = dict(row)
                    item.pop('sort_weight', None)
                    item.pop('learning_state', None)
                    item['schedule'] = int(item.get('schedule') or 0)
                    item['failed_count'] = float(item.get('failed_count') or 0)
                    item['unknown_count'] = int(item.get('unknown_count') or 0)
                    item['seen'] = bool(item.pop('ever_known', False))
                    try:
                        item['pos'] = json.loads(item.pop('pos_json') or '[]')
                    except (TypeError, json.JSONDecodeError):
                        item['pos'] = []
                    words.append(item)
                cur.execute("""
                    SELECT count(*) AS total,
                           count(*) FILTER (WHERE li.ever_known=1) AS seen
                    FROM (
                        SELECT DISTINCT wc.vocabulary_id
                        FROM pokedex.word_categories wc
                        JOIN app.book_items bi ON bi.vocabulary_id=wc.vocabulary_id AND bi.book_id=?
                        WHERE wc.category_id=?
                    ) category_words
                    LEFT JOIN app.learning_items li
                      ON li.user_id=? AND li.book_id=? AND li.vocabulary_id=category_words.vocabulary_id
                """, (category['book_id'], category_id, LOCAL_USER_ID, category['book_id']))
                stats_row = cur.fetchone()
                stats = {
                    'total': int(stats_row['total'] or 0),
                    'seen': int(stats_row['seen'] or 0),
                }
        finally:
            conn.close()
        return {
            'category': category,
            'book_id': category['book_id'],
            'date': _today(),
            'page': page,
            'ipp': ipp,
            'total': category['word_count'],
            'has_more': offset + len(words) < category['word_count'],
            'words': words,
            'stats': stats,
        }

    def pokedex_word_payload(self, vocabulary_id: str) -> dict[str, Any]:
        self._require_pokedex()
        conn = self.connect()
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT w.vocabulary_id, w.word, w.pos_json, w.syllable, w.ipa_uk, w.ipa_us,
                           c.cultural_notes, c.confidence, c.generated_at
                    FROM pokedex.words w
                    LEFT JOIN pokedex.word_culture c ON c.vocabulary_id = w.vocabulary_id
                    WHERE w.vocabulary_id = ?
                """, (vocabulary_id,))
                row = cur.fetchone()
                if not row:
                    raise LocalApiError(404, 'Pokedex word not found')
                word = dict(row)
                try:
                    word['pos'] = json.loads(word.pop('pos_json') or '[]')
                except (TypeError, json.JSONDecodeError):
                    word['pos'] = []
                word['culture'] = {
                    'notes': word.pop('cultural_notes', '') or '',
                    'confidence': word.pop('confidence', None),
                    'generated_at': word.pop('generated_at', '') or '',
                }
                cur.execute("""
                    SELECT c.category_id AS id, c.code, c.group_key, c.group_name, c.name
                    FROM pokedex.word_categories wc
                    JOIN pokedex.pokedex_categories c ON c.category_id = wc.category_id
                    WHERE wc.vocabulary_id = ?
                    ORDER BY c._ord
                """, (vocabulary_id,))
                word['categories'] = [dict(item) for item in cur.fetchall()]
                cur.execute("""
                    SELECT pos, definition_cn
                    FROM app.offline_senses
                    WHERE vocabulary_id = ?
                    ORDER BY CASE WHEN dictionary_id = 'eeyvu' THEN 0 ELSE 1 END, id
                    LIMIT 8
                """, (vocabulary_id,))
                word['definitions'] = [dict(item) for item in cur.fetchall()]
                return word
        finally:
            conn.close()

    def _route(self, method: str, path: str, query: dict[str, list[str]], body: Any) -> LocalResponse | None:
        if method == 'GET':
            static = {
                '/uc/checkin': lambda: self.checkin_summary(),
                '/uc/checkin/status': lambda: self.checkin_status(),
                '/uc/checkin/days_num': lambda: {'days_num': self.checkin_days()},
                '/uc/checkin/calendar/dates': lambda: self.checkin_calendar(query),
                '/uc/checkin/log': self.checkin_log_payload,
                '/wordsutils/continuous_checkin': lambda: {'continuous_checkin_days': self.checkin_days()},
                '/badge/user_awards/count': lambda: {'count': 0},
                '/announce/notification/unread_messages': lambda: {'total': 0, 'objects': []},
                '/wordsutils/soups': lambda: {'objects': [], 'total': 0},
                '/wordscollection/user_words_collection_books': self.collection_books_payload,
                '/wordscollection/learning/statuses': self.collection_statuses,
                '/wordscollection/words_check': lambda: self.collection_check(query),
                '/wordscollection/words': lambda: self.collection_words_payload('all', query),
                '/wordscollection/words_bulk_upload': lambda: {'status': 3, 'totalCount': 0, 'failedCount': 0, 'errorMsg': '', 'failedWords': ''},
                '/wordscollection/statistics': self.collection_statistics,
                '/wordscollection/learning/count_choices': lambda: {'count_choices': [10, 15, 20, 30, 40, 50, 60, 70, 80, 90, 100, 125, 150, 175, 200]},
                '/wordscollection/learning/count': self.collection_learning_count,
                '/wordscollection/learning/words/learning_items/familiarity': lambda: {'objects': []},
                '/wordsapp/user_desk': self.user_desk_payload,
                '/wordsapp/material_books': lambda: self.material_books_payload(query),
                '/wordslearning/book_tabs': self.book_tabs_payload,
                '/wordsapp/material_book_learning_tasks': self.learning_tasks_payload,
                '/wordsapp/material_book_learning_tasks/ratios': self.learning_ratios_payload,
                '/wordsapp/user_material_books/current': self.current_book_payload,
                '/wordsapp/vocab/vocab_senses': lambda: self.vocab_senses_payload(query),
                '/wordsapp/vocab/vocab_examples': lambda: self.vocab_examples_payload(query),
                '/wordsapp/words/vocab_examples': lambda: self.vocab_examples_payload(query),
                '/abc/words/vocabularies': lambda: self.vocabularies_payload(query),
                '/abc/applets/single_roots': lambda: self.detail_array_payload('single_roots', query, 'vocabulary_ids'),
                '/abc/applets/synonym_words': lambda: self.detail_array_payload('synonym_words', query, 'vocabulary_ids'),
                '/abc/applets/affixes': lambda: self.detail_array_payload('affixes', query, 'vocabulary_ids'),
                '/learningcopilot/vocab/mnemonic_cards': lambda: {'vocab_mnemonic_cards': self.detail_items_payload('mnemonic_cards', query, 'vocab_ids')},
                '/apollo/phrase/user_phrase_words/vocab_ids': lambda: {'objects': self.detail_items_payload('phrase', query, 'vocab_ids')},
                '/apollo/phrase/user_phrase_words': lambda: {'objects': []},
                '/wordsapp/vocab/ext_examples': lambda: {'objects': self.ext_examples_payload(query)},
                '/wordsapp/vocab/film_examples': lambda: self.film_examples_payload(query),
                '/abc/words/vocabularies/batch/vocabulary_freqs': lambda: {'objects': self.frequency_payload(query)},
                '/abc/applets/user_applets': lambda: {'objects': []},
                '/abc/applets/collins/batch/vocabulary_freqs': lambda: self.detail_array_payload('collins', query, 'ids'),
                '/abc/applets/collins/batch/vocabulary_senses': lambda: self.detail_array_payload('collins_senses', query, 'ids'),
                '/abc/applets/collins/batch/vocabulary_examples': lambda: self.detail_array_payload('collins_examples', query, 'ids'),
                '/wordslearning/phrase/user_books/current': lambda: {'phrase_book': None},
                '/wordsutils/ai_word/sense': lambda: {},
                '/announce/notification/column_info': lambda: {'objects': []},
                '/announce/notification/column_settings': lambda: {'objects': []},
                '/campaign/campaign_logs': lambda: {'objects': [], 'total': 0},
                '/campaign/user_checkin_challenges_v2/running': lambda: {'objects': [], 'total': 0},
                '/oc/coins/user_accounts': lambda: {'balance': 0, 'charge_balance': 0, 'coins': 0, 'objects': []},
                '/postgraduate/partner/v2/articles_years': lambda: {'objects': []},
                '/uc/checkin/wechat_remind': lambda: {'is_open': False},
                '/uc/timezone': self.timezone_payload,
                '/vocabtest/uservocabsizelog/current': lambda: self.vocab_assess_current(query),
                '/vocabtest/uservocabsizelog/': lambda: self.vocab_assess_history(query),
                '/vocabtest/words/': lambda: self.vocab_assess_payload(query),
                '/vocabassess/easyword/statistics': lambda: {'total_users': 2187807, 'total_words_simplified': 1058505077, 'total_hours_saved': 8820875},
                '/weapps/dailyquote/quote/': self.daily_quote_payload,
                '/campaign/campaign_logs': self.campaign_logs_payload,
                '/campaign/user_checkin_challenges_v2/running': lambda: {},
                '/wordsapp/learning_statistics/daily': self.learning_statistics,
                '/wordsapp/user_memory_curve': self.user_memory_curve_payload,
                '/wordsapp/tags': self.tags_payload,
                '/wordsapp/vip/user_item/status': local_vip_status,
                '/wordsapp/vip/user_item/info': local_vip_status,
                '/wordsapp/vip/trial': lambda: {**local_vip_status(), 'available': False},
                '/benefit-center/user-benefit': lambda: {'status': 1, 'usage_status': 'valid', 'is_trial': False, 'expire_date': LOCAL_PRIVILEGE_EXPIRES_DATE},
                '/benefit-center/user-benefits': lambda: {'objects': [{'status': 1, 'usage_status': 'valid', 'is_trial': False, 'expire_date': LOCAL_PRIVILEGE_EXPIRES_DATE}]},
                '/benefit-center/user-package': lambda: {'status': 1, 'usage_status': 'valid', 'is_trial': False, 'expire_date': LOCAL_PRIVILEGE_EXPIRES_DATE},
                '/benefit-center/user-package-statuses': lambda: {'objects': [{'status': 1, 'usage_status': 'valid', 'is_trial': False, 'expire_date': LOCAL_PRIVILEGE_EXPIRES_DATE}]},
                '/benefit-center/packages': lambda: {'objects': []},
                '/bigmember/all_banners': lambda: {'objects': []},
                '/bigmember/app_privilege': lambda: {},
                '/bigmember/user_privilege': local_user_privilege,
                '/bigmember/user_privileges': local_user_privileges,
                '/lune/gray_package': lambda: {'objects': []},
                '/lune/personal_setting': lambda: {'recommend_option': False, 'user_id': self.user_payload().get('id', '')},
                '/wordscollection/learning/words/all_items': lambda: self.collection_words_payload('all_items', query),
                '/wordsapp/vocab_test/vocab_test_logs': lambda: {'objects': [], 'total': 0},
                '/wordsapp/vocab_copilot_status': self.vocab_copilot_status_payload,
                '/wordsapp/vocab_copilot/questions': self.vocab_copilot_questions_payload,
                '/wordslearning/phrase/user_books/current': self.phrase_current_payload,
                '/wordslearning/phrase/user_books': self.phrase_user_books_payload,
                '/wordslearning/phrase/books': lambda: self.phrase_books_payload(query),
                '/apollo/phrase/user_phrase_words': lambda: self.phrase_fixture().get('recommendations') or {'user_phrase_words': []},
                '/wordsapp/walkman/user_walkman': lambda: {'due_date': None, 'objects': []},
                '/wordslearning/user_flash_learning/status': lambda: self.quick_learning_status_payload(query),
                '/wordslearning/user_flash_learning/misorder': lambda: self.quick_learning_misorder_payload(query),
                '/wordslearning/user_flash_learning/items': lambda: self.quick_learning_items_payload(query),
                '/wordslearning/user_learning/intelligent_output/status': self.intelligent_output_status_payload,
                '/wordslearning/user_profiles/choices': self.learning_profile_choices_payload,
                '/wordslearning/user_profiles': self.learning_profile_payload,
                '/wordsutils/course_tab_kaoyan/selected': self.course_tab_selected_payload,
                '/wordsutils/course_tab/first': self.course_first_tab_payload,
                '/wordsutils/course_tab/azs': lambda: self.course_tab_azs_payload(query),
                '/wordsapp/user_checkin_remind/setting': lambda: {'is_open': False, 'remind_time': '22:00'},
                '/wordsapp/user_material_books': lambda: self.user_books_payload(query),
                '/wordsapp/user_vocab_notes/v2/agg': lambda: self.vocab_notes_agg_payload(query),
                '/wordsapp/easy_review/items': lambda: self.easy_review_payload(query),
                '/wordsapp/sentence_review/status': lambda: self.sentence_review_status_payload(query),
                '/wordsapp/sentence_review/items': lambda: self.sentence_review_items_payload(query),
                '/abc/applets/cross_learning/status': lambda: {'status': 1},
                '/wordsapp/user_vocab_notes/vocab_detail/agg': lambda: self.vocab_notes_payload(query),
                '/cas/ugc_switch': lambda: {'status': 0},
                '/wordsapp/vocab_test/today_review_test': lambda: self.vocab_test_payload(query, False),
                '/wordsapp/vocab_test/stage_review_test': lambda: self.vocab_test_payload(query, True),
                '/wordsutils/book_activities/material_books': lambda: {'objects': [], 'total': 0},
                '/wordsapp/material_books/search': lambda: self.material_books_payload(query),
                '/wordsapp/material_books/recommend_questions': self.recommend_questions_payload,
                '/pokedex/catalog': lambda: self.pokedex_catalog_payload(query),
            }
            m = re.fullmatch(r'/wordslearning/phrase/user_books/([^/]+)/learning/record', path)
            if m:
                return LocalResponse(200, self.phrase_fixture().get('record') or {'unit_ids': []})
            m = re.fullmatch(r'/wordslearning/phrase/books/([^/]+)/units/([^/]+)/items', path)
            if m:
                fixture = self.phrase_fixture()
                return LocalResponse(200, (fixture.get('items') or {}).get('items') or {'phrase_ids': []})
            m = re.fullmatch(r'/wordslearning/phrase/books/([^/]+)/units', path)
            if m:
                return LocalResponse(200, self.phrase_fixture().get('units') or {'units': []})
            m = re.fullmatch(r'/wordslearning/phrase/books/([^/]+)', path)
            if m:
                return LocalResponse(200, self.phrase_fixture().get('book') or {})
            m = re.fullmatch(r'/wordslearning/phrase/user_books/([^/]+)/learning/finished_modes', path)
            if m:
                return LocalResponse(200, self.phrase_fixture().get('finished_modes') or {'finished_modes': []})
            m = re.fullmatch(r'/pokedex/categories/(\d+)/words', path)
            if m:
                return LocalResponse(200, self.pokedex_category_words_payload(int(m.group(1)), query))
            m = re.fullmatch(r'/pokedex/words/([^/]+)', path)
            if m:
                return LocalResponse(200, self.pokedex_word_payload(m.group(1)))
            exam_response = self.exam_api_payload(path, query)
            if exam_response is not None:
                return LocalResponse(*exam_response)
            if path in {'/bayuser/user', '/bayuser/user_detail'}:
                return LocalResponse(200, self.user_payload())
            if path in static:
                return LocalResponse(200, static[path]())
            m = re.fullmatch(r'/abc/dictionaries/([^/]+)', path)
            if m:
                return LocalResponse(200, self.library_dictionary_payload(m.group(1)))
            m = re.fullmatch(r'/wordsapp/material_books/([^/]+)/item_list', path)
            if m:
                return LocalResponse(200, self.book_item_list_payload(m.group(1), query))
            m = re.fullmatch(r'/wordsapp/material_books/([^/]+)/paid_log', path)
            if m:
                return LocalResponse(200, {'paid': True, 'is_paid': True, 'objects': []})
            m = re.fullmatch(r'/wordsapp/material_books/([^/]+)', path)
            if m:
                return LocalResponse(200, self.book_payload(m.group(1)))
            m = re.fullmatch(r'/wordsapp/user_material_books/([^/]+)', path)
            if m and m.group(1) != 'current':
                return LocalResponse(200, self.user_book_payload(m.group(1)))
            if path == '/wordslearning/words/pdf/export/preview':
                return LocalResponse(200, self.word_table_preview_payload(query))
            m = re.fullmatch(r'/wordsapp/user_material_books/([^/]+)/learning/statuses', path)
            if m:
                return LocalResponse(200, self.learning_statuses(m.group(1)))
            m = re.fullmatch(r'/wordsapp/user_material_books/([^/]+)/learning/items/(preview_filter_tasks|filter_tasks)/([^/]+)', path)
            if m:
                return LocalResponse(200, self.filter_task_status(m.group(1), m.group(2), m.group(3)))
            m = re.fullmatch(r'/wordsapp/user_material_books/([^/]+)/learning/items/sync', path)
            if m:
                return LocalResponse(200, self.sync_payload(m.group(1)))
            m = re.fullmatch(r'/wordsapp/user_material_books/([^/]+)/learning/can_init_next_turn', path)
            if m:
                return LocalResponse(200, {'is_ok': True})
            m = re.fullmatch(r'/wordsapp/user_material_books/([^/]+)/learning/words/learning_progress', path)
            if m:
                return LocalResponse(200, self.learning_progress_payload(m.group(1)))
            m = re.fullmatch(r'/wordsapp/user_material_books/([^/]+)/learning/words/([^/]+)', path)
            if m:
                return LocalResponse(200, self.learning_words_payload(m.group(1), m.group(2), query))
            m = re.fullmatch(r'/wordsapp/user_material_books/([^/]+)/unit_learning', path)
            if m:
                return LocalResponse(200, {'supports_unit_learning': False, 'review_count': 0})
            m = re.fullmatch(r'/wordsapp/user_material_books/([^/]+)/learning/calendar', path)
            if m:
                return LocalResponse(200, self.learning_calendar_payload(m.group(1)))
            m = re.fullmatch(r'/wordslearning/user_material_books/([^/]+)/learning/words/learning_items/familiarity', path)
            if m:
                return LocalResponse(200, self.learning_familiarity_payload(m.group(1)))
            m = re.fullmatch(r'/wordscollection/learning/words/([^/]+)', path)
            if m:
                return LocalResponse(200, self.collection_words_payload(m.group(1), query))
            m = re.fullmatch(r'/learningcopilot/vocab_copilot/([^/]+)/reco_pre_vocab_questions/?', path)
            if m:
                return LocalResponse(200, self.vocab_ai_questions_payload(m.group(1)))
            m = re.fullmatch(r'/learningcopilot/vocab_copilot/pre_vocab_question_answer/([^/]+)', path)
            if m:
                return LocalResponse(200, self.vocab_ai_answer_payload(m.group(1)))
            m = re.fullmatch(r'/learningcopilot/vocab_copilot/custom_question_answer/([^/]+)(?:/stream)?', path)
            if m:
                return LocalResponse(200, self.local_ai_custom_answer_payload(m.group(1)))
            if path == '/postgraduate/partner/user_info':
                return LocalResponse(200, {'is_vip': True, 'vip_status': True, 'status': 'WITHIN_PERIOD', 'user': {}})
            if path.startswith('/bayuser/usersocials/') or path.startswith('/benefit-center/') or path.startswith('/bigmember/'):
                return LocalResponse(200, {})
            if path.startswith('/tpfoundation/draw/records/'):
                return LocalResponse(200, {'record': None, 'data': {}})
        if method == 'POST':
            if path == '/wordsapp/user_material_books':
                return LocalResponse(200, self.create_user_book(body))
            if path == '/uc/checkin/logs':
                return LocalResponse(200, self.create_checkin())
            if path == '/wordsapp/material_books/recommend_questions':
                return LocalResponse(200, self.recommend_question_result(body))
            if path == '/abc/words/validate':
                return LocalResponse(200, self.validate_words(body))
            if path == '/wordscollection/words_bulk_upload':
                return LocalResponse(200, self.bulk_upload_words(body, query))
            if path == '/wordscollection/words':
                return LocalResponse(200, self.collect_word(body))
            if path == '/wordsapp/sentence_review/items':
                return LocalResponse(200, self.save_sentence_review(body))
            if path == '/wordsapp/words/film_example/feedback':
                return LocalResponse(200, self.save_film_example_feedback(body))
            if path == '/wordsapp/vocab_copilot/questions':
                return LocalResponse(200, self.update_vocab_copilot_questions(body))
            if path == '/wordsapp/vocab_notes/collect/v2':
                return LocalResponse(200, self.collect_vocab_note(body))
            if path == '/learningcopilot/vocab_copilot/custom_vocab_question':
                return LocalResponse(200, self.create_local_ai_custom_question(body))
            if path == '/wordscollection/learning/count':
                return LocalResponse(200, self.set_collection_learning_count(body))
            if path == '/vocabassess/distractor/generate':
                return LocalResponse(200, self.distractors_payload(body))
            if path == '/wordsutils/ai_word/sense':
                return LocalResponse(200, {})
            if path == '/wordslearning/user_profiles':
                return LocalResponse(200, self.save_learning_profile(body))
            if path == '/uc/checkin/wechat_remind':
                return LocalResponse(200, {'is_open': False})
            if path == '/wordslearning/user_flash_learning/items':
                return LocalResponse(200, self.quick_learning_save_items(body))
            if path == '/wordslearning/user_flash_learning/simple_items':
                return LocalResponse(200, self.quick_learning_simple_items(body))
            if path == '/wordslearning/user_flash_learning/reset':
                return LocalResponse(200, self.quick_learning_reset(query))
            m = re.fullmatch(r'/wordsapp/user_material_books/([^/]+)/learning/next_turn', path)
            if m:
                return LocalResponse(200, self.next_turn(m.group(1), query))
            m = re.fullmatch(r'/wordsapp/user_material_books/([^/]+)/learning/items/(preview_filter_tasks|filter_tasks)', path)
            if m:
                return LocalResponse(200, self.create_filter_task(m.group(1), m.group(2)))
            m = re.fullmatch(r'/wordsapp/user_material_books/([^/]+)/(simple/)?reinit', path)
            if m:
                return LocalResponse(200, self.reset_user_book(m.group(1), bool(m.group(2))))
        if method == 'PUT':
            if path == '/vocabtest/words/':
                return LocalResponse(200, self.vocab_assess_payload(query, advance=True, body=body))
            if path == '/vocabtest/uservocabsize/':
                return LocalResponse(200, self.finish_vocab_assess(body))
            if path == '/wordsapp/user_checkin_remind/setting':
                return LocalResponse(200, {'is_open': False, 'remind_time': '22:00'})
            if path == '/wordslearning/user_flash_learning/misorder':
                return LocalResponse(200, self.quick_learning_update_misorder(body))
            if path == '/uc/timezone':
                return LocalResponse(200, self.save_timezone(body))
            if path == '/wordsapp/user_material_books/current':
                return LocalResponse(200, self.select_current_book(body))
            if path == '/wordslearning/phrase/user_books/current':
                return LocalResponse(200, self.select_phrase_book(body))
            if path == '/wordslearning/user_learning/intelligent_output/status':
                return LocalResponse(200, self.update_intelligent_output_status(body))
            m = re.fullmatch(r'/wordsapp/user_material_books/([^/]+)/learning/items/sync', path)
            if m:
                return LocalResponse(200, self.sync_write(m.group(1), body))
            m = re.fullmatch(r'/wordsapp/user_material_books/([^/]+)', path)
            if m:
                return LocalResponse(200, self.update_user_book(m.group(1), body))
            m = re.fullmatch(r'/wordslearning/phrase/user_books/([^/]+)/learning/record', path)
            if m:
                return LocalResponse(200, body or {})
        if method == 'DELETE':
            if path == '/wordscollection/words':
                return LocalResponse(200, self.uncollect_words(body))
            if path == '/vocabtest/uservocabsizelog/':
                return LocalResponse(200, self.delete_vocab_assess_history(body))
            m = re.fullmatch(r'/wordsapp/user_material_books/([^/]+)', path)
            if m:
                return LocalResponse(200, self.delete_user_book(m.group(1)))
            m = re.fullmatch(r'/wordsapp/user_vocab_notes/([^/]+)', path)
            if m:
                return LocalResponse(200, self.delete_vocab_note(m.group(1)))
        return None

    @staticmethod
    def _make_password_hash(password: str, iterations: int = 600_000) -> str:
        salt = secrets.token_bytes(16)
        digest = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, iterations)
        return f'pbkdf2_sha256${iterations}${salt.hex()}${digest.hex()}'

    @staticmethod
    def _verify_password_hash(password: str, encoded: str) -> bool:
        try:
            scheme, iterations_text, salt_hex, digest_hex = encoded.split('$', 3)
            if scheme != 'pbkdf2_sha256':
                return False
            iterations = int(iterations_text)
            salt = bytes.fromhex(salt_hex)
            expected = bytes.fromhex(digest_hex)
            actual = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, iterations)
            return hmac.compare_digest(actual, expected)
        except (TypeError, ValueError):
            return False

    @staticmethod
    def _session_token_hash(token: str) -> str:
        return hashlib.sha256(token.encode('utf-8')).hexdigest()

    def seed_local_account(self, account: str, password: str) -> dict[str, Any]:
        account = account.strip().lower()
        if not account or not password:
            raise LocalApiError(400, 'account and password are required')
        self.ensure_schema()
        conn = self.connect()
        user = self._ensure_user(conn)
        now = _now()
        encoded = self._make_password_hash(password)
        conn.execute('''INSERT INTO local_accounts(account,user_id,password_hash,created_at,updated_at)
            VALUES(?,?,?,?,?)
            ON CONFLICT(account) DO UPDATE SET user_id=excluded.user_id,password_hash=excluded.password_hash,updated_at=excluded.updated_at''',
            (account, user['id'], encoded, now, now))
        conn.commit()
        conn.close()
        return {'ok': True, 'account': account, 'user_id': user['id']}

    def delete_local_account(self, account: str) -> None:
        self.ensure_schema()
        conn = self.connect()
        conn.execute('DELETE FROM local_accounts WHERE lower(account)=lower(?)', (account.strip(),))
        conn.commit()
        conn.close()

    def login_local(self, credentials: Any) -> dict[str, Any]:
        if not isinstance(credentials, dict):
            raise LocalApiError(400, 'login body must be an object')
        account = str(credentials.get('account') or '').strip().lower()
        password = str(credentials.get('password') or '')
        if not account or not password:
            raise LocalApiError(400, 'account and password are required')
        self.ensure_schema()
        conn = self.connect()
        row = conn.execute('SELECT * FROM local_accounts WHERE account=?', (account,)).fetchone()
        if not row or not self._verify_password_hash(password, row['password_hash']):
            conn.close()
            raise LocalApiError(401, '\u8d26\u53f7\u6216\u5bc6\u7801\u9519\u8bef')
        token = secrets.token_urlsafe(32)
        csrf_token = secrets.token_urlsafe(24)
        now = datetime.now(timezone.utc)
        created_at = now.isoformat()
        expires_at = (now + timedelta(days=30)).isoformat()
        conn.execute('DELETE FROM local_sessions WHERE expires_at<?', (created_at,))
        conn.execute('INSERT INTO local_sessions(token_hash,user_id,csrf_token,created_at,expires_at) VALUES(?,?,?,?,?)',
                     (self._session_token_hash(token), row['user_id'], csrf_token, created_at, expires_at))
        conn.commit()
        conn.close()
        return {
            'token': token,
            'csrf_token': csrf_token,
            'expires_at': expires_at,
            'session': {'authenticated': True, 'user': self.user_payload(), 'csrf_token': csrf_token, 'expires_at': expires_at},
        }

    def local_session_payload(self, token: str) -> dict[str, Any] | None:
        if not token:
            return None
        self.ensure_schema()
        conn = self.connect()
        now = _now()
        row = conn.execute('''SELECT * FROM local_sessions s JOIN users u ON u.id=s.user_id
            WHERE s.token_hash=? AND s.expires_at>?''', (self._session_token_hash(token), now)).fetchone()
        conn.close()
        if not row:
            return None
        return {'authenticated': True, 'user': self.user_payload(), 'csrf_token': row['csrf_token'], 'expires_at': row['expires_at']}

    def revoke_local_session(self, token: str) -> None:
        if not token:
            return
        conn = self.connect()
        conn.execute('DELETE FROM local_sessions WHERE token_hash=?', (self._session_token_hash(token),))
        conn.commit()
        conn.close()

    def change_local_password(self, token: str, body: Any) -> dict[str, Any]:
        if not isinstance(body, dict):
            raise LocalApiError(400, 'password body must be an object')
        current_password = str(body.get('current_password') or '')
        new_password = str(body.get('new_password') or '')
        if len(new_password) < 8:
            raise LocalApiError(400, 'new password must be at least 8 characters')
        session = self.local_session_payload(token)
        if not session:
            raise LocalApiError(401, 'session expired')
        conn = self.connect()
        account = conn.execute('SELECT * FROM local_accounts WHERE user_id=? ORDER BY updated_at DESC LIMIT 1',
                               (LOCAL_USER_ID,)).fetchone()
        if not account or not self._verify_password_hash(current_password, account['password_hash']):
            conn.close()
            raise LocalApiError(403, 'current password is incorrect')
        conn.execute('UPDATE local_accounts SET password_hash=?,updated_at=? WHERE account=?',
                     (self._make_password_hash(new_password), _now(), account['account']))
        conn.execute('DELETE FROM local_sessions WHERE user_id=? AND token_hash<>?',
                     (LOCAL_USER_ID, self._session_token_hash(token)))
        conn.commit()
        conn.close()
        return {'success': True}

    def user_payload(self) -> dict[str, Any]:
        conn = self.connect()
        user = self._ensure_user(conn)
        conn.close()
        return {'id': LOCAL_PUBLIC_USER_ID, 'id_int': LOCAL_PUBLIC_USER_ID_INT,
                'username': user['username'], 'nickname': user['nickname'],
                'avatar_name': None, 'avatar_url': LOCAL_AVATAR_URL,
                'avatar_urls': [LOCAL_AVATAR_URL], 'created_at': user['created_at'],
                'updated_at': user['created_at'], 'last_login_at': user['created_at'],
                'status': 0, 'is_staff': 0, 'is_in_audit': False, 'info': {}, 'socials': [],
                'allow_change_username': True}

    def book_payload(self, book_id: str) -> dict[str, Any]:
        conn = self.connect()
        row = conn.execute('SELECT * FROM books WHERE id=?', (book_id,)).fetchone()
        conn.close()
        if not row:
            raise LocalApiError(404, 'book not found')
        return self._book_payload(row)

    def book_item_list_payload(self, book_id: str, query: dict[str, list[str]]) -> dict[str, Any]:
        page = max(1, int((query.get('page') or ['1'])[0]))
        ipp = max(1, min(100, int((query.get('ipp') or ['50'])[0])))
        conn = self.connect()
        total = conn.execute('SELECT COUNT(*) FROM book_items WHERE book_id=?', (book_id,)).fetchone()[0]
        rows = conn.execute('SELECT raw_json FROM book_items WHERE book_id=? ORDER BY sequence LIMIT ? OFFSET ?',
                            (book_id, ipp, (page - 1) * ipp)).fetchall()
        conn.close()
        return {'objects': [_loads(row['raw_json'], {}) for row in rows], 'page': page, 'ipp': ipp, 'total': total}

    def material_books_payload(self, query: dict[str, list[str]]) -> dict[str, Any]:
        page = max(1, int((query.get('page') or ['1'])[0]))
        ipp = max(1, min(50, int((query.get('ipp') or ['20'])[0])))
        tag_id = (query.get('tag_id') or [''])[0]
        tab_id = (query.get('tab_id') or [''])[0]
        text = (query.get('q') or [''])[0].strip()
        where = []
        params: list[Any] = []
        if tag_id:
            where.append("EXISTS (SELECT 1 FROM json_each(b.raw_json,'$.tag_ids') WHERE value=?)")
            params.append(tag_id)
        if tab_id:
            where.append("EXISTS (SELECT 1 FROM json_each(b.raw_json,'$.tab_ids') WHERE value=?)")
            params.append(tab_id)
        if text:
            where.append('(lower(b.name) LIKE lower(?) OR lower(b.description) LIKE lower(?))')
            params.extend([f'%{text}%', f'%{text}%'])
        clause = (' WHERE ' + ' AND '.join(where)) if where else ''
        conn = self.connect()
        total = conn.execute(f'SELECT COUNT(*) FROM books b{clause}', params).fetchone()[0]
        rows = conn.execute(f'SELECT b.* FROM books b{clause} ORDER BY b.rowid LIMIT ? OFFSET ?',
                            (*params, ipp, (page - 1) * ipp)).fetchall()
        conn.close()
        return {'objects': [self._book_payload(row) for row in rows], 'page': page, 'ipp': ipp, 'total': total}

    def _current_payload(self, conn: sqlite3.Connection) -> dict[str, Any]:
        book = self._ensure_current_book(conn)
        user_book = self._ensure_user_book(conn, book['id'])
        statuses = self._status_values(conn, book['id'])
        task = self._task_definition(user_book['learning_task_id'] or 'iycfg')
        learned = conn.execute('SELECT COUNT(*) FROM learning_items WHERE user_id=? AND book_id=? AND schedule=3',
                               (LOCAL_USER_ID, book['id'])).fetchone()[0]
        return {'id': f'local-{book["id"]}', 'materialbook_id': book['id'], 'materialbook': self._book_payload(book),
                'user_id': LOCAL_PUBLIC_USER_ID, 'status': int(user_book['status']),
                'learning_task_id': user_book['learning_task_id'], 'new_count': task['new_count'],
                'review_count': task['review_count'], 'finished_count': learned, 'finish_count': learned,
                'total_count': int(book['total_count']), 'created_at': user_book['created_at'],
                'updated_at': user_book['updated_at']}

    def current_book_payload(self) -> dict[str, Any]:
        conn = self.connect()
        value = self._current_payload(conn)
        conn.close()
        return value

    def user_book_payload(self, book_id: str) -> dict[str, Any]:
        conn = self.connect()
        self._ensure_user_book(conn, book_id)
        book = conn.execute('SELECT * FROM books WHERE id=?', (book_id,)).fetchone()
        user_book = self._ensure_user_book(conn, book_id)
        statuses = self._status_values(conn, book_id)
        task = self._task_definition(user_book['learning_task_id'] or 'iycfg')
        learned = conn.execute('SELECT COUNT(*) FROM learning_items WHERE user_id=? AND book_id=? AND schedule=3',
                               (LOCAL_USER_ID, book_id)).fetchone()[0]
        payload = {'id': f'local-{book_id}', 'materialbook_id': book_id, 'materialbook': self._book_payload(book),
                   'user_id': LOCAL_PUBLIC_USER_ID, 'status': int(user_book['status']),
                   'learning_task_id': user_book['learning_task_id'], 'new_count': task['new_count'],
                   'review_count': task['review_count'], 'finished_count': learned, 'finish_count': learned,
                   'total_count': int(book['total_count']), 'created_at': user_book['created_at'],
                   'updated_at': user_book['updated_at']}
        conn.close()
        return payload

    def user_desk_payload(self) -> dict[str, Any]:
        conn = self.connect()
        current = self._ensure_current_book(conn)
        count = conn.execute('SELECT COUNT(*) FROM user_books WHERE user_id=?', (LOCAL_USER_ID,)).fetchone()[0]
        conn.close()
        return {'user_material_books_total': count, 'current_book_id': current['id'] if current else ''}

    def book_tabs_payload(self) -> dict[str, Any]:
        # Native BookStoreActivity consumes GET /wordslearning/book_tabs verbatim.
        # The captured response is the source of truth for tab order and tag names.
        captured_candidates = (
            LOCAL_ROOT / 'content' / 'book-tabs.json',
            ROOT / 'runtime-evidence' / 'native-book-tabs-20261113' / 'book-tabs.json',
        )
        for captured in captured_candidates:
            if captured.is_file():
                payload = _loads(captured.read_text(encoding='utf-8'), None)
                if isinstance(payload, dict) and isinstance(payload.get('objects'), list):
                    return payload
        conn = self.connect()
        books = conn.execute('SELECT raw_json FROM books ORDER BY rowid').fetchall()
        conn.close()
        grouped = {}
        tab_names = {'mnvdu': '\u5927\u5b66', 'brfpia': '\u9ad8\u4e2d', 'ugjmp': '\u7559\u5b66', 'juuxc': '\u5c0f\u5b66',
                     'xbxai': '\u521d\u4e2d', 'bclhtz': '\u5174\u8da3\u82f1\u8bed', 'brfpi': '\u5b66\u5386\u63d0\u5347',
                     'doqdz': '\u5206\u7ea7\u81ea\u5b66', 'lcnsc': '\u804c\u4e1a\u82f1\u8bed'}
        tag_names = {'bbohes': '\u8003\u7814', 'ksxwl': '\u516d\u7ea7', 'zkvse': '\u56db\u7ea7', 'ycdie': '\u5546\u52a1\u82f1\u8bed'}
        for row in books:
            raw = _loads(row['raw_json'], {})
            for tab_id in raw.get('tab_ids') or ['mnvdu']:
                if tab_id not in tab_names:
                    continue
                tab = grouped.setdefault(tab_id, {'id': tab_id, 'name': tab_names[tab_id], 'tags': []})
                for tag_id in raw.get('tag_ids') or ['all']:
                    if not any(tag['id'] == tag_id for tag in tab['tags']):
                        tab['tags'].append({'id': tag_id, 'name': tag_names.get(tag_id, '\u5168\u90e8')})
        objects = list(grouped.values()) or [{'id': 'mnvdu', 'name': '\u5927\u5b66', 'tags': [{'id': 'bbohes', 'name': '\u8003\u7814'}]}]
        return {'objects': objects}

    def learning_tasks_payload(self) -> dict[str, Any]:
        tasks = [task for group in RATIO_GROUPS for task in group['learning_tasks']]
        return {'default_learning_task_id': 'iycfg', 'learning_tasks': tasks, 'objects': tasks}

    def learning_ratios_payload(self) -> dict[str, Any]:
        return {'default_ratio': '1:3', 'ratios': RATIO_GROUPS}

    def _task_definition(self, task_id: str) -> dict[str, int]:
        for group in RATIO_GROUPS:
            for task in group['learning_tasks']:
                if task['id'] == task_id:
                    return task
        return {'id': 'iycfg', 'new_count': 5, 'review_count': 15}

    def _ensure_daily_items(self, conn: sqlite3.Connection, book_id: str) -> None:
        user_book = self._ensure_user_book(conn, book_id)
        today = _today()
        if conn.execute('SELECT COUNT(*) FROM daily_items WHERE user_id=? AND book_id=? AND learning_date=?',
                        (LOCAL_USER_ID, book_id, today)).fetchone()[0]:
            return
        task = self._task_definition(user_book['learning_task_id'] or 'iycfg')
        rows = conn.execute('''SELECT bi.vocabulary_id FROM book_items bi
            LEFT JOIN learning_items li ON li.user_id=? AND li.book_id=bi.book_id AND li.vocabulary_id=bi.vocabulary_id
            WHERE bi.book_id=? AND li.vocabulary_id IS NULL ORDER BY bi.sequence LIMIT ?''',
            (LOCAL_USER_ID, book_id, int(task['new_count']))).fetchall()
        now = _now()
        for row in rows:
            vocab_id = row['vocabulary_id']
            conn.execute('''INSERT INTO learning_items(user_id,book_id,vocabulary_id,state,item_type,schedule,
                failed_count,unknown_count,first_seen_at,updated_at,next_review_date,raw_json)
                VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(user_id,book_id,vocabulary_id) DO NOTHING''',
                (LOCAL_USER_ID, book_id, vocab_id, 'active', 0, 0, 0, 0, now, now, today, '{}'))
            conn.execute('''INSERT OR IGNORE INTO daily_items(user_id,book_id,learning_date,vocabulary_id,item_type,turn,created_at)
                VALUES(?,?,?,?,?,?,?)''', (LOCAL_USER_ID, book_id, today, vocab_id, 0, 1, now))
        review_rows = conn.execute('''SELECT li.vocabulary_id FROM learning_items li
            WHERE li.user_id=? AND li.book_id=? AND li.schedule<>3 AND li.next_review_date IS NOT NULL
              AND li.next_review_date<=? AND li.vocabulary_id NOT IN
              (SELECT vocabulary_id FROM daily_items WHERE user_id=? AND book_id=? AND learning_date=?)
            ORDER BY li.updated_at LIMIT ?''',
            (LOCAL_USER_ID, book_id, today, LOCAL_USER_ID, book_id, today, int(task['review_count']))).fetchall()
        for row in review_rows:
            conn.execute('''INSERT OR IGNORE INTO daily_items(user_id,book_id,learning_date,vocabulary_id,item_type,turn,created_at)
                VALUES(?,?,?,?,?,?,?)''', (LOCAL_USER_ID, book_id, today, row['vocabulary_id'], 1, 1, now))
        conn.commit()

    def _status_values(self, conn: sqlite3.Connection, book_id: str) -> dict[str, Any]:
        self._ensure_daily_items(conn, book_id)
        rows = conn.execute('''SELECT d.item_type, COALESCE(li.schedule,0) AS schedule FROM daily_items d
            LEFT JOIN learning_items li ON li.user_id=d.user_id AND li.book_id=d.book_id AND li.vocabulary_id=d.vocabulary_id
            WHERE d.user_id=? AND d.book_id=? AND d.learning_date=?''',
            (LOCAL_USER_ID, book_id, _today())).fetchall()
        a_count = sum(1 for r in rows if int(r['item_type']) == 0)
        c_count = sum(1 for r in rows if int(r['item_type']) == 1)
        a_done = sum(1 for r in rows if int(r['item_type']) == 0 and int(r['schedule']) == 3)
        c_done = sum(1 for r in rows if int(r['item_type']) == 1 and int(r['schedule']) == 3)
        finished = bool(rows) and all(int(r['schedule']) == 3 for r in rows)
        return {'date': _today(), 'a_count': a_count, 'a_finished_count': a_done, 'c_count': c_count,
                'c_finished_count': c_done, 'can_init_next_turn': finished, 'is_finished': finished,
                'is_unit_learning': False, 'learning_time': 0, 'remaining_count': 3 if finished else 0,
                'timestamp': _now(), 'turn_count': 1, 'unit': ''}

    def learning_statuses(self, book_id: str) -> dict[str, Any]:
        conn = self.connect()
        self._ensure_user_book(conn, book_id)
        value = self._status_values(conn, book_id)
        conn.close()
        return value

    def sync_payload(self, book_id: str) -> dict[str, Any]:
        conn = self.connect()
        statuses = self._status_values(conn, book_id)
        rows = conn.execute('''SELECT d.item_type,d.vocabulary_id,COALESCE(li.schedule,0) AS schedule,
            COALESCE(li.failed_count,0) AS failed_count,COALESCE(li.unknown_count,0) AS unknown_count,
            COALESCE(li.updated_at,d.created_at) AS updated_at FROM daily_items d
            LEFT JOIN learning_items li ON li.user_id=d.user_id AND li.book_id=d.book_id AND li.vocabulary_id=d.vocabulary_id
            WHERE d.user_id=? AND d.book_id=? AND d.learning_date=? AND COALESCE(li.schedule,0)<>3
            ORDER BY d.item_type DESC,d.created_at''', (LOCAL_USER_ID, book_id, _today())).fetchall()
        def item(row):
            return {'item_id': row['vocabulary_id'], 'schedule': row['schedule'],
                    'failed_count': row['failed_count'], 'unknown_count': row['unknown_count'],
                    'updated_at': row['updated_at']}
        payload = {'date': _today(), 'learning_time': 0, 'statuses': statuses,
                   'a_not_finished_items': [item(r) for r in rows if int(r['item_type']) == 0],
                   'c_not_finished_items': [item(r) for r in rows if int(r['item_type']) == 1],
                   'a_items_known': [], 'c_items_known': []}
        conn.close()
        return payload

    def sync_write(self, book_id: str, body: Any) -> dict[str, Any]:
        if not isinstance(body, dict):
            raise LocalApiError(400, 'sync body must be an object')
        conn = self.connect()
        now = _now()
        groups = (('a_items', 0, False), ('a_items_known', 0, True),
                  ('c_items', 1, False), ('c_items_known', 1, True))
        for key, item_type, known in groups:
            for item in body.get(key) or []:
                vocab_id = str(item.get('item_id') or '').strip()
                if not vocab_id:
                    continue
                schedule = 3 if known else int(item.get('schedule') or 0)
                ever_known = 1 if known or schedule == 3 else 0
                conn.execute('''INSERT INTO learning_items(
                    user_id,book_id,vocabulary_id,state,item_type,schedule,failed_count,unknown_count,
                    ever_known,first_seen_at,updated_at,next_review_date,raw_json)
                    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)
                    ON CONFLICT(user_id,book_id,vocabulary_id) DO UPDATE SET
                      state=excluded.state,item_type=excluded.item_type,schedule=excluded.schedule,
                      failed_count=excluded.failed_count,unknown_count=excluded.unknown_count,
                      ever_known=CASE WHEN learning_items.ever_known=1 OR excluded.ever_known=1 THEN 1 ELSE 0 END,
                      updated_at=excluded.updated_at,next_review_date=excluded.next_review_date,
                      raw_json=excluded.raw_json''',
                    (LOCAL_USER_ID, book_id, vocab_id, 'known' if schedule == 3 else 'active', item_type,
                     schedule, float(item.get('failed_count') or 0), int(item.get('unknown_count') or 0),
                     ever_known, item.get('first_seen_at') or now, now, _tomorrow(), _json(item)))
        conn.commit()
        value = {'ok': True, 'statuses': self._status_values(conn, book_id)}
        conn.close()
        return value

    def next_turn(self, book_id: str, query: dict[str, list[str]]) -> dict[str, Any]:
        conn = self.connect()
        today = _today()
        now = _now()
        if (query.get('mode') or ['0'])[0] == '0':
            task = self._task_definition(self._ensure_user_book(conn, book_id)['learning_task_id'] or 'iycfg')
            rows = conn.execute('''SELECT bi.vocabulary_id FROM book_items bi
                LEFT JOIN learning_items li ON li.user_id=? AND li.book_id=bi.book_id
                  AND li.vocabulary_id=bi.vocabulary_id
                LEFT JOIN daily_items d ON d.user_id=? AND d.book_id=bi.book_id AND d.vocabulary_id=bi.vocabulary_id
                  AND d.learning_date=?
                WHERE bi.book_id=? AND li.vocabulary_id IS NULL AND d.vocabulary_id IS NULL
                ORDER BY bi.sequence LIMIT ?''',
                (LOCAL_USER_ID, LOCAL_USER_ID, today, book_id, int(task['new_count']))).fetchall()
            for row in rows:
                vocab_id = row['vocabulary_id']
                conn.execute('''INSERT INTO learning_items(user_id,book_id,vocabulary_id,state,item_type,schedule,
                    failed_count,unknown_count,first_seen_at,updated_at,next_review_date,raw_json)
                    VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(user_id,book_id,vocabulary_id) DO NOTHING''',
                    (LOCAL_USER_ID, book_id, vocab_id, 'active', 0, 0, 0, 0, now, now, today, '{}'))
                conn.execute('''INSERT OR IGNORE INTO daily_items(user_id,book_id,learning_date,vocabulary_id,item_type,turn,created_at)
                    VALUES(?,?,?,?,?,?,?)''', (LOCAL_USER_ID, book_id, today, vocab_id, 0, 2, now))
        conn.commit()
        value = {'ok': True, 'statuses': self._status_values(conn, book_id)}
        conn.close()
        return value

    def learning_calendar_payload(self, book_id: str) -> dict[str, Any]:
        conn = self.connect()
        rows = conn.execute('''SELECT DISTINCT learning_date FROM daily_items
            WHERE user_id=? AND book_id=? ORDER BY learning_date DESC''', (LOCAL_USER_ID, book_id)).fetchall()
        conn.close()
        groups: dict[str, list[str]] = {}
        for row in rows:
            date = str(row['learning_date'])
            groups.setdefault(date[:7], []).append(date)
        return {'dates_group': [{'ym_date': ym, 'dates': dates} for ym, dates in groups.items()]}

    def learning_familiarity_payload(self, book_id: str) -> dict[str, Any]:
        conn = self.connect()
        count = conn.execute('SELECT COUNT(*) FROM learning_items WHERE user_id=? AND book_id=?',
                             (LOCAL_USER_ID, book_id)).fetchone()[0]
        conn.close()
        return {'objects': [1, 2, 3, 4, 5] if count else []}

    def learning_words_payload(self, book_id: str, endpoint: str, query: dict[str, list[str]]) -> dict[str, Any]:
        page = max(1, int((query.get('page') or ['1'])[0]))
        ipp = max(1, min(100, int((query.get('ipp') or ['20'])[0])))
        conn = self.connect()
        if endpoint == 'today_learning_items':
            sql = '''SELECT bi.raw_json,d.item_type FROM daily_items d JOIN book_items bi ON bi.book_id=d.book_id
                AND bi.vocabulary_id=d.vocabulary_id WHERE d.user_id=? AND d.book_id=? AND d.learning_date=?
                ORDER BY d.created_at,d.item_type LIMIT ? OFFSET ?'''
            rows = conn.execute(sql, (LOCAL_USER_ID, book_id, _today(), ipp, (page - 1) * ipp)).fetchall()
            total = conn.execute('SELECT COUNT(*) FROM daily_items WHERE user_id=? AND book_id=? AND learning_date=?',
                                 (LOCAL_USER_ID, book_id, _today())).fetchone()[0]
        elif endpoint == 'unlearned_items':
            sql = '''SELECT bi.raw_json FROM book_items bi LEFT JOIN learning_items li ON li.user_id=?
                AND li.book_id=bi.book_id AND li.vocabulary_id=bi.vocabulary_id WHERE bi.book_id=?
                AND li.vocabulary_id IS NULL ORDER BY bi.sequence LIMIT ? OFFSET ?'''
            rows = conn.execute(sql, (LOCAL_USER_ID, book_id, ipp, (page - 1) * ipp)).fetchall()
            total = conn.execute('''SELECT COUNT(*) FROM book_items bi LEFT JOIN learning_items li ON li.user_id=?
                AND li.book_id=bi.book_id AND li.vocabulary_id=bi.vocabulary_id WHERE bi.book_id=?
                AND li.vocabulary_id IS NULL''', (LOCAL_USER_ID, book_id)).fetchone()[0]
        else:
            sql = '''SELECT bi.raw_json FROM learning_items li JOIN book_items bi ON bi.book_id=li.book_id
                AND bi.vocabulary_id=li.vocabulary_id WHERE li.user_id=? AND li.book_id=?
                ORDER BY li.updated_at DESC LIMIT ? OFFSET ?'''
            rows = conn.execute(sql, (LOCAL_USER_ID, book_id, ipp, (page - 1) * ipp)).fetchall()
            total = conn.execute('SELECT COUNT(*) FROM learning_items WHERE user_id=? AND book_id=?',
                                 (LOCAL_USER_ID, book_id)).fetchone()[0]
        conn.close()
        encrypted = 'type_of' in query or 'only_unknown' in query
        objects = []
        for row in rows:
            item = _loads(row['raw_json'], {})
            if endpoint == 'today_learning_items' and encrypted:
                objects.append({'vocab_with_senses': item, 'type_of': 'NEW' if int(row['item_type']) == 0 else 'REVIEW'})
            elif endpoint == 'today_learning_items':
                item['type_of'] = 'NEW' if int(row['item_type']) == 0 else 'REVIEW'
                objects.append(item)
            else:
                objects.append(item)
        result = {'objects': objects, 'page': page, 'ipp': ipp, 'total': total}
        if encrypted:
            return {'status': 0, 'data': bay4_encode(result)}
        return result

    def _offline_vocab_payload(self, vocabulary_id: str) -> dict[str, Any] | None:
        if not OFFLINE_DB.exists():
            return None
        conn = sqlite3.connect(f'file:{OFFLINE_DB.as_posix()}?mode=ro', uri=True)
        conn.row_factory = sqlite3.Row
        vocab = conn.execute('SELECT vocabulary_id,word,pos FROM offline_vocabs WHERE vocabulary_id=? LIMIT 1',
                             (vocabulary_id,)).fetchone()
        if not vocab:
            conn.close()
            return None
        senses = [dict(row) for row in conn.execute(
            '''SELECT definition_cn,pos,dictionary_id FROM offline_senses WHERE vocabulary_id=?
               ORDER BY CASE WHEN dictionary_id='eeyvu' THEN 0 ELSE 1 END LIMIT 8''', (vocabulary_id,))]
        conn.close()
        return {'id': vocabulary_id, 'vocabulary_id': vocabulary_id, 'word': vocab['word'],
                'senses': senses, 'sound': {}, 'status': 0, 'vocab_type': 0}

    def vocab_senses_payload(self, query: dict[str, list[str]]) -> dict[str, Any]:
        ids = [v for v in (query.get('vocab_ids') or [''])[0].split(',') if v]
        if not ids:
            return {'objects': []}
        dictionary_id = (query.get('dict_id') or [''])[0]
        library_items = self.detail_items_payload('vocab_senses', query, 'vocab_ids', dictionary_id)
        if library_items:
            by_id = {item.get('vocabulary_id') or item.get('id'): item for item in library_items if isinstance(item, dict)}
            task_vocab = self.phrase_fixture().get('task_vocab') or {}
            for vocab_id in ids:
                if vocab_id in by_id or vocab_id not in task_vocab:
                    continue
                item = task_vocab[vocab_id]
                by_id[vocab_id] = {'id': vocab_id, 'vocabulary_id': vocab_id, 'word': item.get('word') or '',
                                   'senses': [{'definition_cn': item.get('definition') or ''}], 'sound': {}, 'status': 0, 'vocab_type': 0}
            return {'objects': [by_id[vocab_id] for vocab_id in ids if vocab_id in by_id]}
        conn = self.connect()
        marks = ','.join('?' for _ in ids)
        rows = conn.execute(f'SELECT vocabulary_id,raw_json FROM book_items WHERE vocabulary_id IN ({marks}) GROUP BY vocabulary_id', ids).fetchall()
        conn.close()
        by_id = {row['vocabulary_id']: _loads(row['raw_json'], {}) for row in rows}
        objects = []
        for vocab_id in ids:
            payload = by_id.get(vocab_id) or self._offline_vocab_payload(vocab_id)
            if payload:
                objects.append(payload)
        return {'objects': objects}

    def vocab_examples_payload(self, query: dict[str, list[str]]) -> dict[str, Any]:
        ids = [v for v in (query.get('vocab_ids') or [''])[0].split(',') if v]
        dictionary_id = (query.get('dict_id') or [''])[0]
        library_items = self.detail_items_payload('vocab_examples', query, 'vocab_ids', dictionary_id)
        by_id = {item.get('vocab_id') or item.get('vocabulary_id'): item for item in library_items if isinstance(item, dict)}
        task_vocab = self.phrase_fixture().get('task_vocab') or {}
        for vocab_id in ids:
            if vocab_id not in by_id and vocab_id in task_vocab:
                phrase = task_vocab[vocab_id].get('word') or ''
                by_id[vocab_id] = {'vocab_id': vocab_id, 'examples': [{'content_en': f'<vocab>{phrase}</vocab>'}]}
        return {'objects': [by_id[vid] for vid in ids if vid in by_id]}

    def vocabularies_payload(self, query: dict[str, list[str]]) -> dict[str, Any]:
        ids = [v for v in (query.get('vocabulary_ids') or [''])[0].split(',') if v]
        if not ids:
            return {'objects': []}
        library_items = self.detail_items_payload('vocabulary_syllable', query, 'vocabulary_ids')
        if library_items:
            ai_by_id = {item.get('id') or item.get('vocabulary_id'): item
                        for item in self.detail_items_payload('vocabulary_ai', query, 'vocabulary_ids')}
            for item in library_items:
                vocab_id = item.get('id') or item.get('vocabulary_id')
                if vocab_id in ai_by_id and ai_by_id[vocab_id].get('ai_explanation'):
                    item['ai_explanation'] = ai_by_id[vocab_id]['ai_explanation']
            return {'objects': library_items}
        conn = self.connect()
        marks = ','.join('?' for _ in ids)
        rows = conn.execute(f'SELECT vocabulary_id,raw_json FROM book_items WHERE vocabulary_id IN ({marks}) GROUP BY vocabulary_id', ids).fetchall()
        conn.close()
        by_id = {row['vocabulary_id']: _loads(row['raw_json'], {}) for row in rows}
        objects = []
        for vocab_id in ids:
            raw = by_id.get(vocab_id) or self._offline_vocab_payload(vocab_id)
            if raw:
                objects.append({k: raw[k] for k in ('id', 'vocabulary_id', 'word', 'sound', 'vocab_type', 'status') if k in raw})
        return {'objects': objects}

    def tags_payload(self) -> dict[str, Any]:
        fixture = self._content_payload('tags.json', None)
        if isinstance(fixture, dict) and fixture.get('objects'):
            return fixture
        tabs = self.book_tabs_payload().get('objects') or []
        tags = []
        for tab in tabs:
            for tag in tab.get('tags') or []:
                item = {'id': tag.get('id'), 'name': tag.get('name'), 'tag_type': 0,
                        'tab_id': tab.get('id'), 'tab_name': tab.get('name')}
                if item not in tags:
                    tags.append(item)
        return {'objects': tags}

    def user_books_payload(self, query: dict[str, list[str]]) -> dict[str, Any]:
        page = max(1, int((query.get('page') or ['1'])[0]))
        ipp = max(1, min(50, int((query.get('ipp') or ['10'])[0])))
        category = (query.get('book_category') or ['OFFICIAL'])[0].upper()
        conn = self.connect()
        rows = conn.execute('SELECT book_id FROM user_books WHERE user_id=? ORDER BY created_at,rowid',
                            (LOCAL_USER_ID,)).fetchall()
        conn.close()
        objects = []
        for row in rows:
            payload = self.user_book_payload(row['book_id'])
            materialbook = payload.get('materialbook') or {}
            is_custom = bool(materialbook.get('is_custom'))
            if category == 'CUSTOM' and not is_custom:
                continue
            if category != 'CUSTOM' and is_custom:
                continue
            objects.append(payload)
        total = len(objects)
        start = (page - 1) * ipp
        return {'ipp': ipp, 'page': page, 'total': total, 'objects': objects[start:start + ipp]}

    def intelligent_output_status_payload(self) -> dict[str, Any]:
        conn = self.connect()
        row = conn.execute('SELECT value FROM settings WHERE user_id=? AND key=?',
                           (LOCAL_USER_ID, 'intelligent_output_status')).fetchone()
        conn.close()
        return {'status': int(row['value']) if row and str(row['value']).isdigit() else 0}

    def update_intelligent_output_status(self, body: Any) -> dict[str, Any]:
        if not isinstance(body, dict):
            raise LocalApiError(400, 'intelligent output body must be an object')
        status = 1 if int(body.get('status') or 0) == 1 else 0
        conn = self.connect()
        conn.execute('''INSERT INTO settings(user_id,key,value,updated_at) VALUES(?,?,?,?)
            ON CONFLICT(user_id,key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at''',
            (LOCAL_USER_ID, 'intelligent_output_status', str(status), _now()))
        conn.commit()
        conn.close()
        return {'status': status}

    def learning_statistics(self) -> dict[str, Any]:
        conn = self.connect()
        today = _today()
        daily = {int(row['item_type']): int(row['count']) for row in conn.execute(
            '''SELECT item_type,COUNT(*) AS count FROM daily_items
               WHERE user_id=? AND learning_date=? GROUP BY item_type''', (LOCAL_USER_ID, today)).fetchall()}
        new_count = daily.get(0, 0)
        review_count = daily.get(1, 0)
        new_known = conn.execute('''SELECT COUNT(*) FROM daily_items d JOIN learning_items li
            ON li.user_id=d.user_id AND li.book_id=d.book_id AND li.vocabulary_id=d.vocabulary_id
            WHERE d.user_id=? AND d.learning_date=? AND d.item_type=0 AND li.schedule=3''',
            (LOCAL_USER_ID, today)).fetchone()[0]
        review_known = conn.execute('''SELECT COUNT(*) FROM daily_items d JOIN learning_items li
            ON li.user_id=d.user_id AND li.book_id=d.book_id AND li.vocabulary_id=d.vocabulary_id
            WHERE d.user_id=? AND d.learning_date=? AND d.item_type=1 AND li.schedule=3''',
            (LOCAL_USER_ID, today)).fetchone()[0]
        review_hard = conn.execute('''SELECT COUNT(*) FROM daily_items d JOIN learning_items li
            ON li.user_id=d.user_id AND li.book_id=d.book_id AND li.vocabulary_id=d.vocabulary_id
            WHERE d.user_id=? AND d.learning_date=? AND d.item_type=1 AND li.schedule<>3 AND li.failed_count<2''',
            (LOCAL_USER_ID, today)).fetchone()[0]
        review_unknown = max(0, review_count - review_known - review_hard)
        note_stats = conn.execute('''SELECT
            (SELECT COUNT(*) FROM collections WHERE user_id=?) AS collect_count,
            (SELECT COUNT(*) FROM notes WHERE user_id=?) AS create_count''',
            (LOCAL_USER_ID, LOCAL_USER_ID)).fetchone()
        week_rows = conn.execute('''SELECT learning_date,item_type,COUNT(*) AS count FROM daily_items
            WHERE user_id=? AND learning_date>=date(?, '-6 day') GROUP BY learning_date,item_type''',
            (LOCAL_USER_ID, today)).fetchall()
        week_map: dict[str, dict[str, Any]] = {}
        for offset in range(7):
            date_value = (datetime.now().astimezone().date() + timedelta(days=offset - 6)).isoformat()
            week_map[date_value] = {'date': date_value, 'tasks': {}, 'meta': {}, 'note': ''}
        for row in week_rows:
            entry = week_map.setdefault(str(row['learning_date']), {'date': str(row['learning_date']), 'tasks': {}, 'meta': {}, 'note': ''})
            entry['tasks'].setdefault('bdc', {'used_time': 0, 'amount': 0})
            entry['tasks']['bdc']['amount'] = int(entry['tasks']['bdc'].get('amount') or 0) + int(row['count'])
        conn.close()
        return {
            'date': today,
            'timezone': 'Asia/Shanghai',
            'new_words_recognize': (new_known / new_count) if new_count else 0,
            'new_words_hard': [],
            'new_words_classification': {'new_count': new_count, 'new_know_count': new_known},
            'review_stars': 3 if review_count and review_known == review_count else 0,
            'review_ranking': (review_known / review_count) if review_count else 0,
            'review_statistics': {
                '3': {'review_count': review_count, 'know_count': review_known},
                '7': {'review_count': 0, 'know_count': 0},
            },
            'review_classification': {
                'review_a_count': review_known,
                'review_b_count': review_hard,
                'review_c_count': review_unknown,
            },
            'weekly_checking_logs': list(week_map.values()),
            'vocab_note_statistics': {
                'collect_count': int(note_stats['collect_count'] or 0),
                'create_count': int(note_stats['create_count'] or 0),
            },
        }

    def user_memory_curve_payload(self) -> dict[str, Any]:
        capture = ROOT / 'api-captures' / 'api-capture-01' / 'flow-3178.json'
        if capture.is_file():
            payload = _loads(capture.read_text(encoding='utf-8'), {})
            value = ((payload.get('response') or {}).get('body') or {}).get('json')
            if isinstance(value, dict) and value.get('day'):
                return value
        days = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 21, 30, 60, 90, 180, 365]
        curve = [1.0, 1.0] + [max(0.35, 0.94 ** max(1, day / 3)) for day in days[2:]]
        return {'memory_ratio': curve, 'cmonth_memory_ratio': curve, 'lmonth_memory_ratio': curve, 'day': days}

    def learning_progress_payload(self, book_id: str) -> dict[str, Any]:
        conn = self.connect()
        book = conn.execute('SELECT total_count FROM books WHERE id=?', (book_id,)).fetchone()
        total = int(book['total_count'] or 0) if book else 0
        rows = conn.execute('''SELECT schedule,state,COUNT(*) AS count FROM learning_items
            WHERE user_id=? AND book_id=? GROUP BY schedule,state''', (LOCAL_USER_ID, book_id)).fetchall()
        conn.close()
        counts = [0, 0, 0, 0, 0]
        learned_count = 0
        for row in rows:
            count = int(row['count'] or 0)
            learned_count += count
            index = max(0, min(4, int(row['schedule'] or 0)))
            counts[index] += count
        unlearned = max(0, total - learned_count)
        return {
            'learning_items_counts': counts,
            'pending_new_vocab_count': unlearned,
            'pending_simple_items_count': 0,
            'simple_learned_items_count': 0,
            'unlearned_items_count': unlearned,
        }

    def easy_review_payload(self, query: dict[str, list[str]]) -> dict[str, Any]:
        book_id = (query.get('material_book_id') or [''])[0]
        if not book_id:
            conn = self.connect()
            book = self._ensure_current_book(conn)
            book_id = book['id']
            conn.close()
        conn = self.connect()
        rows = conn.execute('''SELECT d.vocabulary_id,d.item_type FROM daily_items d WHERE d.user_id=? AND d.book_id=?
            AND d.learning_date=? ORDER BY d.item_type,d.created_at''',
            (LOCAL_USER_ID, book_id, _today())).fetchall()
        conn.close()
        items = [{'item_id': row['vocabulary_id'],
                  'labels': ['\u65b0\u8bcd' if int(row['item_type']) == 0 else '\u590d\u4e60\u8bcd']}
                 for row in rows]
        return {'date': _today(), 'items': items, 'objects': items}

    def _review_book_id(self, query: dict[str, list[str]] | None = None) -> str:
        book_id = ((query or {}).get('material_book_id') or [''])[0]
        if book_id:
            return book_id
        conn = self.connect()
        book = self._ensure_current_book(conn)
        conn.close()
        return book['id']

    def _sentence_review_rows(self, book_id: str) -> list[sqlite3.Row]:
        conn = self.connect()
        rows = conn.execute('''SELECT d.vocabulary_id,d.item_type,d.created_at,li.first_seen_at
            FROM daily_items d LEFT JOIN learning_items li ON li.user_id=d.user_id
            AND li.book_id=d.book_id AND li.vocabulary_id=d.vocabulary_id
            WHERE d.user_id=? AND d.book_id=? AND d.learning_date=?
            ORDER BY d.item_type,d.created_at''', (LOCAL_USER_ID, book_id, _today())).fetchall()
        conn.close()
        return rows

    def sentence_review_status_payload(self, query: dict[str, list[str]]) -> dict[str, Any]:
        book_id = self._review_book_id(query)
        rows = self._sentence_review_rows(book_id)
        if not rows:
            return {'status': 2, 'msg': '\u4eca\u65e5\u6682\u65e0\u53ef\u56de\u987e\u7684\u771f\u9898\u4f8b\u53e5'}
        conn = self.connect()
        completed = conn.execute('''SELECT value FROM settings WHERE user_id=? AND key=?''',
                                 (LOCAL_USER_ID, f'sentence_review_completed:{_today()}:{book_id}')).fetchone()
        conn.close()
        if completed:
            return {'status': 2, 'msg': ''}
        return {'status': 1, 'msg': ''}

    def sentence_review_items_payload(self, query: dict[str, list[str]]) -> dict[str, Any]:
        book_id = self._review_book_id(query)
        rows = self._sentence_review_rows(book_id)
        ids = [row['vocabulary_id'] for row in rows]
        if not ids:
            return {'objects': [], 'date': _today(), 'review_type': 0}
        conn = self.connect()
        book = conn.execute('SELECT dictionary_id FROM books WHERE id=?', (book_id,)).fetchone()
        conn.close()
        dictionary_id = book['dictionary_id'] if book else 'eeyvu'
        detail_query = {'vocab_ids': [','.join(ids)], 'dict_id': [dictionary_id]}
        senses = {item.get('vocabulary_id') or item.get('id'): item
                  for item in self.detail_items_payload('vocab_senses', detail_query, 'vocab_ids', dictionary_id)}
        examples = {item.get('vocab_id') or item.get('vocabulary_id'): item
                    for item in self.detail_items_payload('vocab_examples', detail_query, 'vocab_ids', dictionary_id)}
        ext_examples = {item.get('vocab_id') or item.get('vocabulary_id'): item
                        for item in self.detail_items_payload('ext_examples', detail_query, 'vocab_ids', dictionary_id)}
        objects = []
        for row in rows:
            vocab_id = row['vocabulary_id']
            vocab = senses.get(vocab_id)
            if not vocab:
                continue
            example = examples.get(vocab_id) or {'vocab_id': vocab_id, 'examples': []}
            ext_example = ext_examples.get(vocab_id) or {'vocab_id': vocab_id, 'examples': []}
            first_example = (example.get('examples') or [{}])[0]
            source_name = first_example.get('source_name') or first_example.get('sourceName') or '\u6247\u8d1d\u4f8b\u53e5'
            learning_days = 0
            try:
                seen = datetime.fromisoformat(str(row['first_seen_at'] or row['created_at'])).astimezone()
                learning_days = max(0, (datetime.now().astimezone().date() - seen.date()).days)
            except (TypeError, ValueError):
                pass
            objects.append({
                'learning_days': learning_days,
                'vocab_id': vocab_id,
                'vocab_with_senses': vocab,
                'example': {'vocab_id': vocab_id, 'source_name': source_name, 'examples': example.get('examples') or []},
                'ext_example': {'vocab_id': vocab_id, 'examples': ext_example.get('examples') or []},
                'original_example': {'original_examples': []},
            })
        return {'objects': objects, 'date': _today(), 'review_type': 0}

    def save_sentence_review(self, body: Any) -> dict[str, Any]:
        if not isinstance(body, dict):
            raise LocalApiError(400, 'sentence review body must be an object')
        book_id = str(body.get('material_book_id') or body.get('materialBookId') or '')
        date = str(body.get('date') or _today())
        result = body.get('result') if isinstance(body.get('result'), list) else []
        conn = self.connect()
        conn.execute('''INSERT INTO settings(user_id,key,value,updated_at) VALUES(?,?,?,?)
            ON CONFLICT(user_id,key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at''',
            (LOCAL_USER_ID, f'sentence_review_result:{date}:{book_id}', _json(result), _now()))
        expected = len(self._sentence_review_rows(book_id))
        completed = bool(result) and len(result) >= expected and all(
            int(item.get('status') or 0) > 0 for item in result if isinstance(item, dict)
        )
        if completed:
            conn.execute('''INSERT INTO settings(user_id,key,value,updated_at) VALUES(?,?,?,?)
                ON CONFLICT(user_id,key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at''',
                (LOCAL_USER_ID, f'sentence_review_completed:{date}:{book_id}', _json(True), _now()))
        conn.commit()
        conn.close()
        return {'ok': True}

    def save_film_example_feedback(self, body: Any) -> dict[str, Any]:
        payload = body if isinstance(body, dict) else {'value': body}
        vocab_id = str(payload.get('vocab_id') or payload.get('vocabId') or 'unknown')
        conn = self.connect()
        conn.execute('''INSERT INTO settings(user_id,key,value,updated_at) VALUES(?,?,?,?)
            ON CONFLICT(user_id,key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at''',
            (LOCAL_USER_ID, f'film_example_feedback:{vocab_id}:{_now()}', _json(payload), _now()))
        conn.commit()
        conn.close()
        return {'ok': True}

    def vocab_test_payload(self, query: dict[str, list[str]], stage: bool) -> dict[str, Any]:
        book_id = (query.get('material_book_id') or [''])[0]
        if not book_id:
            conn = self.connect()
            book = self._ensure_current_book(conn)
            book_id = book['id']
            conn.close()
        conn = self.connect()
        if stage:
            rows = conn.execute('''SELECT bi.raw_json FROM learning_items li JOIN book_items bi
                ON bi.book_id=li.book_id AND bi.vocabulary_id=li.vocabulary_id
                WHERE li.user_id=? AND li.book_id=? ORDER BY li.updated_at DESC LIMIT 20''',
                (LOCAL_USER_ID, book_id)).fetchall()
            if not rows:
                rows = conn.execute('SELECT raw_json FROM book_items WHERE book_id=? ORDER BY sequence LIMIT 20',
                                    (book_id,)).fetchall()
        else:
            rows = conn.execute('''SELECT bi.raw_json FROM daily_items d JOIN book_items bi
                ON bi.book_id=d.book_id AND bi.vocabulary_id=d.vocabulary_id
                WHERE d.user_id=? AND d.book_id=? AND d.learning_date=? ORDER BY d.created_at LIMIT 20''',
                (LOCAL_USER_ID, book_id, _today())).fetchall()
        conn.close()
        return {'vocabs': [_loads(row['raw_json'], {}) for row in rows], 'total': len(rows)}

    def vocab_assess_current(self, query: dict[str, list[str]]) -> dict[str, Any]:
        test_type = int((query.get('test_type') or ['1'])[0])
        conn = self.connect()
        row = conn.execute("""SELECT raw_json FROM vocab_assess_results
            WHERE user_id=? AND test_type=? ORDER BY updated_at DESC, rowid DESC LIMIT 1""",
            (LOCAL_USER_ID, test_type)).fetchone()
        conn.close()
        if not row:
            return {}
        return _loads(row['raw_json'], {})

    def vocab_assess_history(self, query: dict[str, list[str]]) -> dict[str, Any]:
        test_type = int((query.get('test_type') or ['1'])[0])
        ipp = max(1, min(100, int((query.get('ipp') or ['20'])[0])))
        page = max(1, int((query.get('page') or ['1'])[0]))
        conn = self.connect()
        total = conn.execute('SELECT COUNT(*) FROM vocab_assess_results WHERE user_id=? AND test_type=?',
                             (LOCAL_USER_ID, test_type)).fetchone()[0]
        rows = conn.execute("""SELECT raw_json FROM vocab_assess_results
            WHERE user_id=? AND test_type=? ORDER BY updated_at DESC, rowid DESC LIMIT ? OFFSET ?""",
            (LOCAL_USER_ID, test_type, ipp, (page - 1) * ipp)).fetchall()
        conn.close()
        return {'objects': [_loads(row['raw_json'], {}) for row in rows], 'ipp': ipp, 'page': page, 'total': total}

    def delete_vocab_assess_history(self, body: Any) -> dict[str, Any]:
        raw_ids = body.get('ids') if isinstance(body, dict) else None
        ids = raw_ids if isinstance(raw_ids, list) else [raw_ids] if raw_ids else []
        ids = [str(value) for value in ids if value]
        if not ids:
            return {'ids': []}
        conn = self.connect()
        conn.executemany('DELETE FROM vocab_assess_results WHERE user_id=? AND id=?',
                         [(LOCAL_USER_ID, value) for value in ids])
        conn.commit()
        conn.close()
        return {'ids': ids}

    def _record_vocab_assess_answer(self, body: Any) -> None:
        if not isinstance(body, dict):
            return
        test_id = str(body.get('vocabtestid') or '')
        vocab_id = str(body.get('vocab_id') or '')
        if not test_id or not vocab_id:
            return
        try:
            score = int(body.get('score') or 0)
        except (TypeError, ValueError):
            score = 0
        conn = self.connect()
        row = conn.execute('SELECT raw_json FROM book_items WHERE vocabulary_id=? LIMIT 1', (vocab_id,)).fetchone()
        rank = 0
        if row:
            raw = _loads(row['raw_json'], {})
            rank = int(raw.get('rank') or raw.get('frequency_rank') or 0)
        conn.execute("""INSERT INTO vocab_assess_answers(user_id,vocabtestid,vocab_id,score,rank,created_at)
            VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,vocabtestid,vocab_id) DO UPDATE SET
            score=excluded.score, rank=excluded.rank, created_at=excluded.created_at""",
            (LOCAL_USER_ID, test_id, vocab_id, score, rank, _now()))
        conn.commit()
        conn.close()

    def finish_vocab_assess(self, body: Any) -> dict[str, Any]:
        if not isinstance(body, dict):
            raise LocalApiError(400, 'missing assessment body')
        test_type = int(body.get('test_type') or 1)
        test_id = str(body.get('vocabtestid') or '')
        if not test_id:
            raise LocalApiError(400, 'missing vocabtestid')
        conn = self.connect()
        rows = conn.execute("""SELECT score,rank FROM vocab_assess_answers
            WHERE user_id=? AND vocabtestid=? ORDER BY created_at,rowid""", (LOCAL_USER_ID, test_id)).fetchall()
        if not rows:
            conn.close()
            raise LocalApiError(400, 'assessment has no answers')
        answered = len(rows)
        correct_rows = [row for row in rows if int(row['score']) == 1]
        correct = len(correct_rows)
        max_correct_rank = max([int(row['rank'] or 0) for row in correct_rows] or [0])
        size = max_correct_rank if max_correct_rank > 0 else max(0, 100 * correct)
        over_rate = round(correct / answered, 2) if answered else 0.0
        now = _now()
        result_id = secrets.token_urlsafe(6).replace('-', '').replace('_', '')[:8]
        if size <= 1000:
            comment = '\u4f60\u597d\u521d\u5b66\u8005\uff0c\u4e16\u754c\u624d\u521a\u5f00\u59cb\u548c\u4f60\u5bf9\u8bdd\u3002'
            vocab_level = '\u5165\u95e8'
            app_level = '\u5165\u95e8'
        else:
            comment = '\u770b\u7f8e\u5267\u4e0d\u5f00\u5b57\u5e55\u53ef\u80fd\u4f1a\u788e\u6389\u3002'
            vocab_level = '\u5927\u5b66'
            app_level = '\u4e2d\u9636'
        payload = {
            'id': result_id, 'created_at': now, 'updated_at': now, 'user_id': LOCAL_PUBLIC_USER_ID,
            'size': int(size), 'test_type': int(test_type), 'vocabtestid': test_id, 'source': 0,
            'over_rate': over_rate,
            'share_info': f'\u6211\u7684\u82f1\u8bed\u5355\u8bcd\u91cf\u7adf\u7136\u662f{int(size)}\uff0c\u4f60\u4e5f\u6765\u6d4b\u4e00\u6d4b\u5427\uff5e',
            'size_doc': {
                'comment': comment, 'comment_title': comment, 'vocab_level': vocab_level,
                'app_level': app_level, 'app': 'bdc', 'ad_url': '',
            },
        }
        conn.execute("""INSERT INTO vocab_assess_results(id,user_id,test_type,vocabtestid,size,over_rate,created_at,updated_at,raw_json)
            VALUES(?,?,?,?,?,?,?,?,?)""", (result_id, LOCAL_USER_ID, test_type, test_id, int(size), over_rate, now, now, _json(payload)))
        conn.commit()
        conn.close()
        return payload

    def vocab_assess_payload(self, query: dict[str, list[str]], advance: bool = False, body: Any = None) -> dict[str, Any]:
        conn = self.connect()
        book = self._ensure_current_book(conn)
        book_id = book['id']
        row = conn.execute('SELECT value FROM settings WHERE user_id=? AND key=?',
                           (LOCAL_USER_ID, 'vocab_assess_test_id')).fetchone()
        test_id = row['value'] if row and row['value'] else str(random.randint(10**15, 10**16 - 1))
        if not row:
            conn.execute('INSERT INTO settings(user_id,key,value,updated_at) VALUES(?,?,?,?)',
                         (LOCAL_USER_ID, 'vocab_assess_test_id', test_id, _now()))
        cursor_row = conn.execute('SELECT value FROM settings WHERE user_id=? AND key=?',
                                  (LOCAL_USER_ID, 'vocab_assess_cursor')).fetchone()
        cursor = int(cursor_row['value']) if cursor_row and str(cursor_row['value']).isdigit() else 0
        if advance:
            self._record_vocab_assess_answer(body)
            cursor += 1
            conn.execute('''INSERT INTO settings(user_id,key,value,updated_at) VALUES(?,?,?,?)
                ON CONFLICT(user_id,key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at''',
                (LOCAL_USER_ID, 'vocab_assess_cursor', str(cursor), _now()))
        total = conn.execute('SELECT COUNT(*) FROM book_items WHERE book_id=?', (book_id,)).fetchone()[0]
        if not total:
            conn.close()
            return {'vocabtestid': test_id, 'vocab': None}
        current = conn.execute('SELECT raw_json FROM book_items WHERE book_id=? ORDER BY sequence LIMIT 1 OFFSET ?',
                               (book_id, cursor % total)).fetchone()
        target = _loads(current['raw_json'], {}) if current else {}
        target_id = str(target.get('vocabulary_id') or target.get('id') or '')
        distractor_rows = conn.execute('''SELECT raw_json FROM book_items WHERE book_id=? AND vocabulary_id<>?
            ORDER BY rowid LIMIT 40''', (book_id, target_id)).fetchall()
        conn.commit()
        conn.close()
        target_sense = (target.get('senses') or [{}])[0]
        sound = target.get('sound') or target_sense.get('sound') or {}
        definition = target_sense.get('definition_cn') or target_sense.get('definition_en') or ''
        pos = target_sense.get('pos') or ''
        choices = []
        seen = {target_id}
        for candidate_row in distractor_rows:
            candidate = _loads(candidate_row['raw_json'], {})
            candidate_id = str(candidate.get('vocabulary_id') or candidate.get('id') or '')
            if not candidate_id or candidate_id in seen:
                continue
            candidate_sense = (candidate.get('senses') or [{}])[0]
            choices.append({
                'definition': candidate_sense.get('definition_cn') or candidate_sense.get('definition_en') or '',
                'is_answer': 0, 'vocab_id': candidate_id,
                'word': candidate.get('word') or '', 'pos': candidate_sense.get('pos') or '',
            })
            seen.add(candidate_id)
            if len(choices) >= 3:
                break
        insert_at = random.randint(0, len(choices))
        choices.insert(insert_at, {
            'definition': definition, 'is_answer': 1, 'vocab_id': target_id,
            'word': target.get('word') or '', 'pos': pos,
        })
        choices.append({'definition': '不认识', 'is_answer': 0})
        audio_us = sound.get('audio_us_urls') or []
        audio_uk = sound.get('audio_uk_urls') or []
        return {
            'vocabtestid': test_id,
            'vocab': {
                'id': target.get('id') or target_id,
                'created_at': target.get('created_at') or _now(),
                'updated_at': target.get('updated_at') or _now(),
                'vocab_id': target_id,
                'word': target.get('word') or '',
                'rank': int(target.get('rank') or cursor + 1),
                'pos': int(target.get('pos') or 0),
                'definition': definition,
                'us_audio_name': sound.get('audio_us_name') or '',
                'uk_audio_name': sound.get('audio_uk_name') or '',
                'us_audio_urls': audio_us,
                'uk_audio_urls': audio_uk,
                'choices': choices,
            },
        }

    def distractors_payload(self, body: Any) -> dict[str, Any]:
        target_ids = [str(value) for value in (body.get('target_vocab_ids') or [])] if isinstance(body, dict) else []
        conn = self.connect()
        limit = max(12, len(target_ids) * 4)
        max_rowid = conn.execute('SELECT MAX(rowid) FROM book_items').fetchone()[0] or 0
        start = random.randint(1, max_rowid) if max_rowid else 0
        rows = conn.execute('SELECT raw_json FROM book_items WHERE rowid>=? ORDER BY rowid LIMIT ?',
                            (start, limit)).fetchall() if max_rowid else []
        if len(rows) < limit and max_rowid:
            rows.extend(conn.execute('SELECT raw_json FROM book_items WHERE rowid<? ORDER BY rowid LIMIT ?',
                                     (start, limit - len(rows))).fetchall())
        pool = [_loads(row['raw_json'], {}) for row in rows]
        conn.close()
        objects = []
        for target_id in target_ids:
            chosen = [item for item in pool if (item.get('vocabulary_id') or item.get('id')) != target_id][:3]
            if len(chosen) < 3:
                chosen = pool[:3]
            objects.append({'target_vocab_id': target_id, 'distractors': chosen})
        return {'objects': objects}

    def _quick_learning_state(self, conn: sqlite3.Connection, book_id: str) -> sqlite3.Row:
        now = _now()
        conn.execute('''INSERT OR IGNORE INTO quick_learning_books(user_id,book_id,turn_count,misorder,learning_time,updated_at)
            VALUES(?,?,?,?,?,?)''', (LOCAL_USER_ID, book_id, 1, 0, 0, now))
        row = conn.execute('SELECT * FROM quick_learning_books WHERE user_id=? AND book_id=?',
                           (LOCAL_USER_ID, book_id)).fetchone()
        if row is None:
            raise LocalApiError(404, 'quick learning state not found')
        return row

    @staticmethod
    def _quick_book_id(value: Any = None) -> str:
        if isinstance(value, dict):
            return str(value.get('book_id') or value.get('bookId') or '').strip()
        return str(value or '').strip()

    def quick_learning_status_payload(self, query: dict[str, list[str]]) -> dict[str, Any]:
        conn = self.connect()
        book_id = (query.get('book_id') or [''])[0].strip() or str(self._ensure_current_book(conn)['id'])
        book = conn.execute('SELECT * FROM books WHERE id=?', (book_id,)).fetchone()
        if book is None:
            conn.close()
            raise LocalApiError(404, 'material book not found')
        state = self._quick_learning_state(conn, book_id)
        total_count = conn.execute('SELECT COUNT(*) FROM book_items WHERE book_id=?', (book_id,)).fetchone()[0]
        finished_count = conn.execute('SELECT COUNT(*) FROM quick_learning_items WHERE user_id=? AND book_id=? AND learned=1',
                                      (LOCAL_USER_ID, book_id)).fetchone()[0]
        today_finished_count = conn.execute('''SELECT COUNT(*) FROM quick_learning_items
            WHERE user_id=? AND book_id=? AND learned=1 AND substr(learned_at,1,10)=?''',
            (LOCAL_USER_ID, book_id, _today())).fetchone()[0]
        filtered_simple_count = conn.execute('''SELECT COUNT(*) FROM quick_learning_items
            WHERE user_id=? AND book_id=? AND simple=1''', (LOCAL_USER_ID, book_id)).fetchone()[0]
        payload = {
            'book': {'id': book['id'], 'name': book['name'], 'icon_url': book['icon_url'],
                     'icon_urls': [book['icon_url'], book['icon_url']] if book['icon_url'] else []},
            'date': _today(),
            'finished_count': finished_count,
            'filtered_simple_count': filtered_simple_count,
            'learning_time': int(state['learning_time'] or 0),
            'today_finished_count': today_finished_count,
            'total_count': int(total_count or book['total_count'] or 0),
            'turn_count': int(state['turn_count'] or 1),
            'uc_required_count': 30,
        }
        conn.close()
        return payload

    def quick_learning_misorder_payload(self, query: dict[str, list[str]]) -> dict[str, Any]:
        conn = self.connect()
        book_id = (query.get('book_id') or [''])[0].strip() or str(self._ensure_current_book(conn)['id'])
        state = self._quick_learning_state(conn, book_id)
        conn.close()
        return {'misorder': bool(state['misorder'])}

    def quick_learning_update_misorder(self, body: Any) -> dict[str, Any]:
        if not isinstance(body, dict):
            raise LocalApiError(400, 'misorder body must be an object')
        conn = self.connect()
        book_id = self._quick_book_id(body) or str(self._ensure_current_book(conn)['id'])
        self._quick_learning_state(conn, book_id)
        enabled = bool(body.get('enabled'))
        conn.execute('UPDATE quick_learning_books SET misorder=?,updated_at=? WHERE user_id=? AND book_id=?',
                     (1 if enabled else 0, _now(), LOCAL_USER_ID, book_id))
        conn.commit()
        conn.close()
        return {'misorder': enabled}

    def quick_learning_items_payload(self, query: dict[str, list[str]]) -> dict[str, Any]:
        conn = self.connect()
        book_id = (query.get('book_id') or [''])[0].strip() or str(self._ensure_current_book(conn)['id'])
        state = self._quick_learning_state(conn, book_id)
        page = max(1, int((query.get('page') or ['1'])[0]))
        ipp = max(1, min(500, int((query.get('ipp') or ['7'])[0])))
        args = (LOCAL_USER_ID, book_id)
        total = conn.execute('''SELECT COUNT(*) FROM book_items bi
            LEFT JOIN quick_learning_items q ON q.user_id=? AND q.book_id=bi.book_id AND q.vocabulary_id=bi.vocabulary_id
            WHERE bi.book_id=? AND COALESCE(q.learned,0)=0''', args).fetchone()[0]
        order = 'RANDOM()' if state['misorder'] else 'bi.sequence'
        rows = conn.execute(f'''SELECT bi.vocabulary_id FROM book_items bi
            LEFT JOIN quick_learning_items q ON q.user_id=? AND q.book_id=bi.book_id AND q.vocabulary_id=bi.vocabulary_id
            WHERE bi.book_id=? AND COALESCE(q.learned,0)=0
            ORDER BY {order} LIMIT ? OFFSET ?''',
            (*args, ipp, (page - 1) * ipp)).fetchall()
        conn.close()
        return {'date': _today(), 'ipp': ipp, 'items': [
            {'item_id': row['vocabulary_id'], 'item_type': 0} for row in rows
        ], 'page': page, 'total': int(total)}

    def quick_learning_save_items(self, body: Any) -> dict[str, Any]:
        if not isinstance(body, dict):
            raise LocalApiError(400, 'quick learning body must be an object')
        conn = self.connect()
        book_id = self._quick_book_id(body) or str(self._ensure_current_book(conn)['id'])
        item_ids = [str(value) for value in (body.get('item_ids') or body.get('itemIds') or []) if value]
        learning_time = int(body.get('learning_time') or body.get('learningTime') or 0)
        state = self._quick_learning_state(conn, book_id)
        now = _now()
        for item_id in item_ids:
            conn.execute('''INSERT INTO quick_learning_items(user_id,book_id,vocabulary_id,learned,simple,learned_at,updated_at)
                VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id,book_id,vocabulary_id) DO UPDATE SET
                learned=1,learned_at=excluded.learned_at,updated_at=excluded.updated_at''',
                (LOCAL_USER_ID, book_id, item_id, 1, 0, now, now))
        conn.execute('''UPDATE quick_learning_books SET learning_time=MAX(learning_time,?),updated_at=?
            WHERE user_id=? AND book_id=?''', (max(learning_time, int(state['learning_time'] or 0)), now, LOCAL_USER_ID, book_id))
        conn.commit()
        conn.close()
        return {'success_item_ids': item_ids, 'successItemIds': item_ids}

    def quick_learning_simple_items(self, body: Any) -> dict[str, Any]:
        if not isinstance(body, dict):
            raise LocalApiError(400, 'simple items body must be an object')
        conn = self.connect()
        book_id = self._quick_book_id(body) or str(self._ensure_current_book(conn)['id'])
        item_ids = [str(value) for value in (body.get('item_ids') or body.get('itemIds') or []) if value]
        action = int(body.get('action') or 1)
        now = _now()
        if action == 1:
            for item_id in item_ids:
                conn.execute('''INSERT INTO quick_learning_items(user_id,book_id,vocabulary_id,learned,simple,learned_at,updated_at)
                    VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id,book_id,vocabulary_id) DO UPDATE SET
                    learned=1,simple=1,learned_at=excluded.learned_at,updated_at=excluded.updated_at''',
                    (LOCAL_USER_ID, book_id, item_id, 1, 1, now, now))
        else:
            conn.executemany('''UPDATE quick_learning_items SET simple=0,updated_at=?
                WHERE user_id=? AND book_id=? AND vocabulary_id=?''',
                [(now, LOCAL_USER_ID, book_id, item_id) for item_id in item_ids])
        conn.commit()
        conn.close()
        return {'status_code': 0, 'item_ids': item_ids}

    def quick_learning_reset(self, query: dict[str, list[str]]) -> dict[str, Any]:
        conn = self.connect()
        book_id = (query.get('book_id') or [''])[0].strip() or str(self._ensure_current_book(conn)['id'])
        self._quick_learning_state(conn, book_id)
        conn.execute('DELETE FROM quick_learning_items WHERE user_id=? AND book_id=?', (LOCAL_USER_ID, book_id))
        conn.execute('''UPDATE quick_learning_books SET turn_count=1,learning_time=0,updated_at=?
            WHERE user_id=? AND book_id=?''', (_now(), LOCAL_USER_ID, book_id))
        conn.commit()
        conn.close()
        return {'success': True}

    def collection_books_payload(self) -> dict[str, Any]:
        conn = self.connect()
        total = conn.execute('SELECT COUNT(*) FROM collections WHERE user_id=?', (LOCAL_USER_ID,)).fetchone()[0]
        conn.close()
        return {'objects': [{'book_name': '\u9ed8\u8ba4\u751f\u8bcd\u672c', 'book_type': 0, 'dict_id': 'eeyvu',
                             'dict_name': '\u6247\u8d1d\u4e2d\u89e3', 'id': 'local-notebook', 'learned_count': 0,
                             'total_count': total, 'user_id': LOCAL_PUBLIC_USER_ID}]}

    def collection_check(self, query: dict[str, list[str]]) -> dict[str, Any]:
        ids = [v for v in (query.get('vocab_ids') or [''])[0].split(',') if v]
        conn = self.connect()
        marks = ','.join('?' for _ in ids) or "''"
        rows = conn.execute(f'SELECT vocabulary_id FROM collections WHERE user_id=? AND vocabulary_id IN ({marks})',
                            (LOCAL_USER_ID, *ids)).fetchall() if ids else []
        conn.close()
        existing = {row['vocabulary_id'] for row in rows}
        return {'objects': [{'vocab_id': vocab_id, 'exists': 1 if vocab_id in existing else 0} for vocab_id in ids]}

    def collection_statistics(self) -> dict[str, Any]:
        conn = self.connect()
        total = conn.execute('SELECT COUNT(*) FROM collections WHERE user_id=?', (LOCAL_USER_ID,)).fetchone()[0]
        conn.close()
        return {'learning_count': 0, 'simple_count': 0, 'total_count': total, 'unlearned_count': total}

    def collection_learning_count(self) -> dict[str, Any]:
        conn = self.connect()
        row = conn.execute('SELECT value FROM settings WHERE user_id=? AND key=?',
                           (LOCAL_USER_ID, 'collection_learning_count')).fetchone()
        conn.close()
        return {'value': int(row['value']) if row else 20}

    def set_collection_learning_count(self, body: Any) -> dict[str, Any]:
        value = int(body.get('value') or 20) if isinstance(body, dict) else 20
        conn = self.connect()
        conn.execute('''INSERT INTO settings(user_id,key,value,updated_at) VALUES(?,?,?,?)
            ON CONFLICT(user_id,key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at''',
            (LOCAL_USER_ID, 'collection_learning_count', str(value), _now()))
        conn.commit()
        conn.close()
        return {'value': value}

    def collection_words_payload(self, endpoint: str, query: dict[str, list[str]]) -> dict[str, Any]:
        page = max(1, int((query.get('page') or ['1'])[0]))
        ipp = max(1, min(500, int((query.get('ipp') or ['20'])[0])))
        conn = self.connect()
        total = conn.execute('SELECT COUNT(*) FROM collections WHERE user_id=?', (LOCAL_USER_ID,)).fetchone()[0]
        if endpoint in {'today_learning_items', 'learning_items', 'simple_learned_items'}:
            rows = []
            total = 0
        else:
            rows = conn.execute('''SELECT vocabulary_id FROM collections WHERE user_id=?
                GROUP BY vocabulary_id ORDER BY created_at DESC LIMIT ? OFFSET ?''',
                (LOCAL_USER_ID, ipp, (page - 1) * ipp)).fetchall()
        ids = [row['vocabulary_id'] for row in rows]
        by_id = {}
        if ids:
            marks = ','.join('?' for _ in ids)
            by_id = {row['vocabulary_id']: _loads(row['raw_json'], {}) for row in conn.execute(
                f'SELECT vocabulary_id,raw_json FROM book_items WHERE vocabulary_id IN ({marks}) GROUP BY vocabulary_id', ids)}
        conn.close()
        objects = [by_id.get(vocab_id) or self._offline_vocab_payload(vocab_id) for vocab_id in ids]
        objects = [item for item in objects if item]
        payload = {'objects': objects, 'page': page, 'ipp': ipp, 'total': total}
        if endpoint == 'all_items':
            return {'status_code': 0, 'data': payload}
        return {'status_code': 0, **payload}

    def collection_statuses(self) -> dict[str, Any]:
        conn = self.connect()
        count = conn.execute('SELECT COUNT(*) FROM collections WHERE user_id=?', (LOCAL_USER_ID,)).fetchone()[0]
        conn.close()
        return {'ca_count': 0, 'ca_finished_count': 0, 'cc_count': count, 'cc_finished_count': 0,
                'can_checkin': False, 'can_init_next_turn': False, 'date': _today(),
                'has_deleted_items': 0, 'is_finished': False, 'learning_time': 0, 'turn_count': 0}

    def timezone_payload(self) -> dict[str, Any]:
        conn = self.connect()
        row = conn.execute('SELECT value FROM settings WHERE user_id=? AND key=?',
                           (LOCAL_USER_ID, 'timezone')).fetchone()
        conn.close()
        value = row['value'] if row and row['value'] else 'Asia/Shanghai'
        return {'timezone': value, 'time_zone': value}

    def save_timezone(self, body: Any) -> dict[str, Any]:
        value = str((body or {}).get('timezone') or (body or {}).get('time_zone') or 'Asia/Shanghai') if isinstance(body, dict) else 'Asia/Shanghai'
        conn = self.connect()
        conn.execute('''INSERT INTO settings(user_id,key,value,updated_at) VALUES(?,?,?,?)
            ON CONFLICT(user_id,key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at''',
            (LOCAL_USER_ID, 'timezone', value, _now()))
        conn.commit()
        conn.close()
        return {'timezone': value, 'time_zone': value}

    def checkin_days(self) -> int:
        conn = self.connect()
        value = conn.execute('SELECT COUNT(*) FROM checkins WHERE user_id=?', (LOCAL_USER_ID,)).fetchone()[0]
        conn.close()
        return value

    def checkin_status(self) -> dict[str, Any]:
        conn = self.connect()
        row = conn.execute('SELECT 1 FROM checkins WHERE user_id=? AND checkin_date=?',
                           (LOCAL_USER_ID, _today())).fetchone()
        conn.close()
        return {'status': 'HAVE_CHECKIN' if row else 'NO_CHECKIN', 'date': _today()}

    def checkin_summary(self) -> dict[str, Any]:
        conn = self.connect()
        tasks = []
        book = self._first_book(conn)
        if book:
            statuses = self._status_values(conn, book['id'])
            total = statuses['a_count'] + statuses['c_count']
            tasks.append({'name': '\u5355\u8bcd', 'num': total, 'unit': '\u4e2a', 'display': True,
                          'finish_status': 'FINISHED' if statuses['is_finished'] else 'UNFINISHED'})
        for name in ('\u9605\u8bfb', '\u542c\u529b', '\u53e3\u8bed', '\u77ed\u6587', '\u4e66\u7c4d'):
            tasks.append({'name': name, 'num': 0, 'unit': '', 'display': True, 'finish_status': 'UNFINISHED'})
        conn.close()
        return {'checkin_days_num': self.checkin_days(), 'status': self.checkin_status()['status'], 'tasks': tasks}

    def checkin_log_payload(self) -> dict[str, Any]:
        conn = self.connect()
        row = conn.execute('SELECT * FROM checkins WHERE user_id=? ORDER BY checkin_date DESC LIMIT 1',
                           (LOCAL_USER_ID,)).fetchone()
        today = _today()
        item_count = conn.execute('''SELECT COUNT(*) FROM daily_items
            WHERE user_id=? AND learning_date=?''', (LOCAL_USER_ID, today)).fetchone()[0]
        conn.close()
        date_value = row['checkin_date'] if row else today
        return {
            'id': str(row['id']) if row else '',
            'id_int': str(row['id']) if row else '',
            'date': date_value,
            'checkin_days_num': self.checkin_days(),
            'note': '',
            'tasks': [{'name': '\u5355\u8bcd', 'code': 'bdc', 'unit': '\u4e2a', 'operation': '\u80cc',
                       'num': int(item_count), 'used_time': 0}],
            'is_in_audit': False,
        }

    def checkin_calendar(self, query: dict[str, list[str]]) -> dict[str, Any]:
        start = (query.get('start_date') or [''])[0]
        end = (query.get('end_date') or [''])[0]
        conn = self.connect()
        rows = conn.execute('''SELECT id,checkin_date,created_at FROM checkins WHERE user_id=?
            AND (?='' OR checkin_date>=?) AND (?='' OR checkin_date<=?) ORDER BY checkin_date''',
            (LOCAL_USER_ID, start, start, end, end)).fetchall()
        conn.close()
        logs = []
        for index, row in enumerate(rows):
            logs.append({'id': str(row['id']), 'id_int': str(row['id']), 'date': row['checkin_date'],
                         'checkin_days': index + 1})
        return {'logs': logs, 'checkin_days_num': self.checkin_days()}

    def create_checkin(self) -> dict[str, Any]:
        conn = self.connect()
        conn.execute('INSERT OR IGNORE INTO checkins(user_id,checkin_date,created_at) VALUES(?,?,?)',
                     (LOCAL_USER_ID, _today(), _now()))
        conn.commit()
        conn.close()
        return {'ok': True, 'status': 'HAVE_CHECKIN', 'checkin_days_num': self.checkin_days()}

    def exam_vocab_key_exists(self, unique_key: str) -> bool:
        return bool(unique_key and unique_key in (_exam_vocab_query_index().get('mapping') or {}))

    def exam_vocab_query_payload(self, unique_key: str = '', word: str = '') -> tuple[int, Any]:
        index = _exam_vocab_query_index()
        entry = (index.get('mapping') or {}).get(unique_key) if unique_key else None
        conn = self.connect()
        row = None
        if entry:
            row = conn.execute('SELECT raw_json FROM book_items WHERE vocabulary_id=? LIMIT 1',
                               (str(entry.get('vocabId') or ''),)).fetchone()
        elif word:
            row = conn.execute('SELECT raw_json FROM book_items WHERE lower(word)=lower(?) LIMIT 1',
                               (word,)).fetchone()
        conn.close()
        if not row:
            return 404, {'msg': 'NotFound <vocabulary not found>'}
        raw = _loads(row['raw_json'], {})
        sound = raw.get('sound') or {}
        senses = raw.get('senses') or []
        definitions = []
        for sense in senses:
            if not isinstance(sense, dict):
                continue
            definition = sense.get('definition_cn') or sense.get('definition_en') or ''
            if definition:
                definitions.append({'pos': str(sense.get('pos') or ''), 'definition': str(definition)})
        payload = {
            'word': str(raw.get('word') or (entry or {}).get('word') or word),
            'audio_url': str((sound.get('audio_us_urls') or sound.get('audio_uk_urls') or [''])[0]),
            'ipa': str(sound.get('ipa_us') or sound.get('ipa_uk') or ''),
            'favorite': False,
            'structured_definitions': definitions,
            'exam_frequency_times': 0,
            'precise_definition': None,
        }
        return 200, {'data': bay4_encode(payload)}

    def exam_api_payload(self, path: str, query: dict[str, list[str]]) -> tuple[int, Any] | None:
        if not path.startswith('/postgraduate/'):
            return None
        if path == '/postgraduate/vocabs/log-info':
            return 200, {}
        if path == '/postgraduate/vocabs/exam-vocabs/query':
            return self.exam_vocab_query_payload(unique_key=(query.get('unique_key') or [''])[0])
        if path == '/postgraduate/vocabs/non-exam-vocabs/query':
            return self.exam_vocab_query_payload(word=(query.get('word') or [''])[0])
        catalog = _loads((EXAM_ROOT / 'catalog.json').read_text(encoding='utf-8'), {}) if (EXAM_ROOT / 'catalog.json').is_file() else {}
        levels = catalog.get('levels') or {}
        if path == '/postgraduate/partner/v2/articles_years':
            level = (query.get('level') or [''])[0]
            entry = levels.get(str(level)) or {}
            record = entry.get('yearsPayload') or {}
            return int(record.get('status') or 200), record.get('body') or {'objects': []}
        if path == '/postgraduate/partner/v2/articles':
            level = (query.get('level') or [''])[0]
            year = (query.get('year') or [''])[0]
            entry = ((levels.get(str(level)) or {}).get('lists') or {}).get(str(year)) or {}
            return int(entry.get('status') or 200), entry.get('body') or {'objects': []}
        article_match = re.search(r'/articles/([^/]+)', path)
        if not article_match:
            article_match = re.search(
                r'/postgraduate/partner/(?:writing|big-writings|exam-new|translations/(?:level1|level2))/([^/]+)',
                path,
            )
        if not article_match and path == '/postgraduate/vocabs/exam-vocabs/collections/total':
            article_id = (query.get('article_id') or [''])[0]
        elif article_match:
            article_id = article_match.group(1)
        else:
            return None
        index_path = EXAM_ROOT / 'api' / article_id / 'index.json'
        endpoint_index = _loads(index_path.read_text(encoding='utf-8'), {}) if index_path.is_file() else {}
        exact_query = urlencode({key: values[0] for key, values in query.items() if values}, doseq=False)
        candidates = [path + (('?' + exact_query) if exact_query else ''), path]
        matched_key = next((key for key in candidates if key in endpoint_index), None)
        if matched_key is None:
            for key in endpoint_index:
                base, _, raw_query = key.partition('?')
                if base != path:
                    continue
                recorded = parse_qs(raw_query, keep_blank_values=True)
                if all(recorded.get(name) == values for name, values in query.items()):
                    matched_key = key
                    break
        if matched_key is None:
            return None
        record_path = EXAM_ROOT / endpoint_index[matched_key]
        record = _loads(record_path.read_text(encoding='utf-8'), {}) if record_path.is_file() else {}
        if record.get('body') is None:
            return int(record.get('status') or 404), {}
        return int(record.get('status') or 200), record.get('body')

    def learning_profile_fixture(self) -> dict[str, Any]:
        return self._content_payload('learning-profile.json', {'profile': {}, 'choices': {}})

    def learning_profile_payload(self) -> dict[str, Any]:
        conn = self.connect()
        row = conn.execute('SELECT value FROM settings WHERE user_id=? AND key=?',
                           (LOCAL_USER_ID, 'learning_profile')).fetchone()
        conn.close()
        if row:
            value = _loads(row['value'], {})
            if isinstance(value, dict) and value:
                return value
        return self.learning_profile_fixture().get('profile') or {}

    def learning_profile_choices_payload(self) -> dict[str, Any]:
        return self.learning_profile_fixture().get('choices') or {}

    def save_learning_profile(self, body: Any) -> dict[str, Any]:
        if not isinstance(body, dict):
            raise LocalApiError(400, 'learning profile body must be an object')
        profile = dict(body)
        conn = self.connect()
        conn.execute('''INSERT INTO settings(user_id,key,value,updated_at) VALUES(?,?,?,?)
            ON CONFLICT(user_id,key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at''',
            (LOCAL_USER_ID, 'learning_profile', _json(profile), _now()))
        conn.commit()
        conn.close()
        tags = {105: 'bbohes', 103: 'zkvse', 104: 'ksxwl'}
        tag_id = tags.get(int(profile.get('goal') or 0), '')
        return {**profile, 'tag_id': tag_id, 'tagId': tag_id}

    def _content_payload(self, filename: str, fallback: Any) -> Any:
        path = LOCAL_ROOT / 'content' / filename
        if not path.is_file():
            return fallback
        return json.loads(path.read_text(encoding='utf-8'))

    def daily_quote_payload(self) -> dict[str, Any]:
        return self._content_payload('daily-quote.json', {})

    def campaign_logs_payload(self) -> dict[str, Any]:
        return self._content_payload('campaign-logs.json', {'objects': []})

    def course_tab_selected_payload(self) -> dict[str, Any]:
        return self._content_payload('course-tab-kaoyan-selected.json', {'selected': 'kaoyan', 'objects': []})

    def course_tab_azs_payload(self, query: dict[str, list[str]]) -> dict[str, Any]:
        tab_id = (query.get('tab_id') or [''])[0]
        if not tab_id:
            return {'objects': []}
        return self._content_payload(f'course-tabs/{tab_id}.json', {'objects': []})

    def course_first_tab_payload(self) -> dict[str, Any]:
        raw = self._content_payload('course-first-tab.json', {'tabs': [], 'objects': []})
        objects = []
        for block in raw.get('objects', []):
            partition = block.get('partition') or {}
            advertisements = []
            for item in block.get('azs', []):
                advertisements.append({
                    'id': item.get('id') or '',
                    'title': item.get('title') or '',
                    'description': item.get('description') or '',
                    'image_url': item.get('az_pic_url') or '',
                    'url': item.get('next_url') or '',
                    'price': item.get('price') or 0,
                    'origin_price': item.get('origin_price') or '',
                    'max_coins': item.get('max_coins') or 0,
                    'department': item.get('department') or 0,
                    'tag': item.get('tag'),
                    'extra_tags': item.get('extra_tags') or [],
                    'service_content': item.get('service_content') or {},
                })
            objects.append({
                'id': partition.get('id') or '',
                'title': partition.get('title') or '',
                'style': str(partition.get('typesetting') or ''),
                'icon_name': partition.get('icon_url') or '',
                'advertisements': advertisements,
            })
        return {
            'selected': (raw.get('selectedTab') or {}).get('id') or 'featured',
            'tabs': raw.get('tabs') or [],
            'objects': objects,
        }

    def recommend_questions_payload(self) -> dict[str, Any]:
        return self._content_payload('recommend-questions.json', {'first_question_id': '', 'question_with_choice': []})

    def recommend_question_result(self, body: Any) -> dict[str, Any]:
        payload = self._content_payload('recommend-question-result.json', {'material_book': {}, 'source_name': ''})
        material = payload.get('material_book') or {}
        conn = self.connect()
        book = conn.execute('SELECT * FROM books WHERE id=?', (str(material.get('id') or ''),)).fetchone()
        if not book:
            book = self._first_book(conn)
        conn.close()
        if book:
            book_payload = self._book_payload(book)
            material.update({
                'id': book_payload['id'],
                'name': book_payload['name'],
                'description': book_payload.get('description') or material.get('description') or '',
                'icon_url': book_payload.get('icon_url') or material.get('icon_url') or '',
                'icon_urls': [book_payload.get('icon_url') or material.get('icon_url') or ''],
                'total_count': book_payload.get('total_count') or material.get('total_count') or 0,
                'book_type': book_payload.get('book_type') or 0,
                'dictionary_id': book_payload.get('dictionary_id') or material.get('dictionary_id') or 'eeyvu',
            })
            payload['material_book'] = material
        return payload

    @staticmethod
    def _query_ids(query: dict[str, list[str]], parameter: str) -> list[str]:
        return [value for value in (query.get(parameter) or [''])[0].split(',') if value]

    def detail_items_payload(self, kind: str, query: dict[str, list[str]], parameter: str,
                             dictionary_id: str = '') -> list[Any]:
        ids = self._query_ids(query, parameter)
        if not ids:
            return []
        conn = self.connect()
        marks = ','.join('?' for _ in ids)
        if dictionary_id:
            # A dictionary-specific response must not be filled from a different
            # dictionary: an absent sense/example is a legitimate native empty
            # response and substituting another dictionary changes the payload.
            rows = conn.execute(f'''SELECT vocabulary_id,payload_json FROM library_vocab_details
                WHERE kind=? AND dictionary_id=? AND vocabulary_id IN ({marks})''',
                (kind, dictionary_id, *ids)).fetchall()
        else:
            rows = conn.execute(f'''SELECT vocabulary_id,payload_json FROM library_vocab_details
                WHERE kind=? AND vocabulary_id IN ({marks})
                ORDER BY CASE WHEN dictionary_id='eeyvu' THEN 0 ELSE 1 END''',
                (kind, *ids)).fetchall()
        conn.close()
        by_id = {}
        for row in rows:
            by_id.setdefault(row['vocabulary_id'], _loads(row['payload_json'], {}))
        return [by_id[vocabulary_id] for vocabulary_id in ids if vocabulary_id in by_id]

    def detail_array_payload(self, kind: str, query: dict[str, list[str]], parameter: str) -> list[Any]:
        return self.detail_items_payload(kind, query, parameter)

    def film_examples_payload(self, query: dict[str, list[str]]) -> dict[str, Any]:
        ids = self._query_ids(query, 'vocab_ids')
        if not ids:
            return {'objects': []}
        conn = self.connect()
        marks = ','.join('?' for _ in ids)
        rows = conn.execute(
            f'SELECT vocabulary_id,payload_json FROM library_film_examples WHERE vocabulary_id IN ({marks})',
            tuple(ids),
        ).fetchall()
        conn.close()
        by_id = {row['vocabulary_id']: _loads(row['payload_json'], {}) for row in rows}
        return {'objects': [by_id.get(vocabulary_id) or {'vocab_id': vocabulary_id, 'film_examples': []}
                            for vocabulary_id in ids]}

    def ext_examples_payload(self, query: dict[str, list[str]]) -> list[Any]:
        dictionary_id = (query.get('dict_id') or [''])[0]
        items = self.detail_items_payload('ext_examples', query, 'vocab_ids', dictionary_id)
        fallback = self.detail_items_payload('vocab_examples', query, 'vocab_ids', dictionary_id)
        fallback_by_id = {
            item.get('vocab_id') or item.get('vocabulary_id'): item
            for item in fallback if isinstance(item, dict)
        }
        for item in items:
            if item.get('examples'):
                continue
            vocab_id = item.get('vocab_id') or item.get('vocabulary_id')
            examples = (fallback_by_id.get(vocab_id) or {}).get('examples') or []
            if examples:
                item['examples'] = examples
        return items

    def frequency_payload(self, query: dict[str, list[str]]) -> list[Any]:
        ids = self._query_ids(query, 'ids') or self._query_ids(query, 'vocabulary_ids')
        book_id = (query.get('book_id') or [''])[0]
        if not ids:
            return []
        conn = self.connect()
        marks = ','.join('?' for _ in ids)
        if book_id:
            rows = conn.execute(f'''SELECT vocabulary_id,payload_json FROM library_frequencies
                WHERE book_id=? AND vocabulary_id IN ({marks})''', (book_id, *ids)).fetchall()
        else:
            rows = conn.execute(f'''SELECT vocabulary_id,payload_json FROM library_frequencies
                WHERE vocabulary_id IN ({marks}) ORDER BY updated_at DESC''', tuple(ids)).fetchall()
        conn.close()
        by_id = {}
        for row in rows:
            by_id.setdefault(row['vocabulary_id'], _loads(row['payload_json'], {}))
        return [by_id[vocabulary_id] for vocabulary_id in ids if vocabulary_id in by_id]

    def library_dictionary_payload(self, dictionary_id: str) -> dict[str, Any]:
        conn = self.connect()
        row = conn.execute('SELECT payload_json FROM library_dictionaries WHERE id=?', (dictionary_id,)).fetchone()
        conn.close()
        return _loads(row['payload_json'], {}) if row else {}

    def _note_favorites(self) -> dict[str, str]:
        conn = self.connect()
        row = conn.execute('SELECT value FROM settings WHERE user_id=? AND key=?',
                           (LOCAL_USER_ID, 'note_favorites')).fetchone()
        conn.close()
        if not row:
            return {}
        try:
            value = json.loads(row['value'])
            return {str(key): str(item) for key, item in value.items()} if isinstance(value, dict) else {}
        except Exception:
            return {}

    def _save_note_favorites(self, value: dict[str, str]) -> None:
        conn = self.connect()
        conn.execute('''INSERT INTO settings(user_id,key,value,updated_at) VALUES(?,?,?,?)
            ON CONFLICT(user_id,key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at''',
            (LOCAL_USER_ID, 'note_favorites', json.dumps(value, ensure_ascii=False), _now()))
        conn.commit()
        conn.close()

    def collect_vocab_note(self, body: Any) -> dict[str, Any]:
        note_id = str((body or {}).get('vocab_note_id') or '') if isinstance(body, dict) else ''
        is_official = bool((body or {}).get('is_official')) if isinstance(body, dict) else False
        if not note_id:
            raise LocalApiError(400, 'vocab_note_id is required')
        favorites = self._note_favorites()
        collection_id = favorites.get(note_id) or f'local-{note_id}'
        favorites[note_id] = collection_id
        self._save_note_favorites(favorites)
        return {'id': collection_id, 'type': 1 if is_official else 0}

    def delete_vocab_note(self, collection_id: str) -> dict[str, Any]:
        favorites = self._note_favorites()
        favorites = {key: value for key, value in favorites.items() if value != collection_id}
        self._save_note_favorites(favorites)
        return {'id': collection_id}

    def vocab_notes_agg_payload(self, query: dict[str, list[str]]) -> dict[str, Any]:
        page = max(1, int((query.get('page') or ['1'])[0]))
        ipp = max(1, min(50, int((query.get('ipp') or ['20'])[0])))
        conn = self.connect()
        clause = '''WHERE payload_json NOT LIKE '%"notes": []%' AND payload_json NOT LIKE '%"notes": null%' '''
        priority = conn.execute(f'''SELECT vocabulary_id,payload_json FROM library_notes {clause}
            AND payload_json LIKE '%"type":3%' ORDER BY vocabulary_id LIMIT 5''').fetchall()
        rows = priority + conn.execute(f'''SELECT vocabulary_id,payload_json FROM library_notes {clause}
            ORDER BY vocabulary_id LIMIT ?''', (max(20, ipp),)).fetchall()
        conn.close()
        favorites = self._note_favorites()
        objects = []
        seen = set()
        for row in rows:
            if row['vocabulary_id'] in seen:
                continue
            seen.add(row['vocabulary_id'])
            payload = _loads(row['payload_json'], {})
            notes = payload.get('notes') or []
            if not notes:
                continue
            normalized_notes = []
            for note in notes:
                item = dict(note)
                if str(item.get('id') or '') in favorites and int(item.get('type') or 0) != 3:
                    item['type'] = 4
                normalized_notes.append(item)
            objects.append({'word': notes[0].get('word') or row['vocabulary_id'], 'notes': normalized_notes})
        objects.sort(key=lambda group: 0 if any(int(note.get('type') or 0) == 3 for note in group['notes']) else 1)
        objects = objects[(page - 1) * ipp:page * ipp]
        return {'objects': objects, 'notes': objects, 'page': page, 'ipp': ipp, 'total': len(objects) if page == 1 else 0}

    def vocab_notes_payload(self, query: dict[str, list[str]]) -> dict[str, Any]:
        vocabulary_id = (query.get('vocab_id') or [''])[0]
        if not vocabulary_id:
            return {'objects': [], 'notes': []}
        conn = self.connect()
        row = conn.execute('SELECT payload_json FROM library_notes WHERE vocabulary_id=?', (vocabulary_id,)).fetchone()
        conn.close()
        return _loads(row['payload_json'], {'objects': [], 'notes': []}) if row else {'objects': [], 'notes': []}

    def phrase_fixture(self) -> dict[str, Any]:
        return self._content_payload('phrase-learning.json', {})

    def _phrase_books(self) -> list[dict[str, Any]]:
        fixture = self.phrase_fixture()
        candidates = list(fixture.get('books') or [])
        book = fixture.get('book') or (fixture.get('current') or {}).get('phrase_book')
        if not candidates and book:
            candidates = [book]
        by_id: dict[str, dict[str, Any]] = {}
        for item in candidates:
            if isinstance(item, dict) and item.get('id'):
                by_id.setdefault(str(item['id']), item)
        return list(by_id.values())

    def phrase_user_books_payload(self) -> dict[str, Any]:
        fixture = self.phrase_fixture()
        candidates = list(fixture.get('user_books') or [])
        if not candidates:
            book = fixture.get('book') or (fixture.get('current') or {}).get('phrase_book')
            if book and book.get('id'):
                candidates = [{'phrase_book_id': book['id'], 'phrase_book': book}]
        objects = []
        for item in candidates:
            if not isinstance(item, dict):
                continue
            book = item.get('phrase_book') or item
            book_id = item.get('phrase_book_id') or book.get('id')
            if book_id and book:
                objects.append({'phrase_book_id': book_id, 'phrase_book': book})
        return {'objects': objects, 'total': len(objects)}

    def phrase_books_payload(self, query: dict[str, list[str]]) -> dict[str, Any]:
        try:
            page = max(1, int((query.get('page') or ['1'])[0]))
        except (TypeError, ValueError):
            page = 1
        try:
            ipp = max(1, min(50, int((query.get('ipp') or ['20'])[0])))
        except (TypeError, ValueError):
            ipp = 20
        books = self._phrase_books()
        start = (page - 1) * ipp
        objects = books[start:start + ipp]
        return {'objects': objects, 'page': page, 'ipp': ipp, 'total': len(books)}

    def phrase_current_payload(self) -> dict[str, Any]:
        fixture = self.phrase_fixture()
        current = dict(fixture.get('current') or {})
        books = self._phrase_books()
        conn = self.connect()
        row = conn.execute('SELECT value FROM settings WHERE user_id=? AND key=?',
                           (LOCAL_USER_ID, 'phrase_current_book_id')).fetchone()
        conn.close()
        selected_id = row['value'] if row else str(current.get('phrase_book_id') or '')
        selected = next((book for book in books if str(book.get('id')) == selected_id), None)
        if selected:
            current['phrase_book_id'] = selected_id
            current['phrase_book'] = selected
        return current

    def select_phrase_book(self, body: Any) -> dict[str, Any]:
        book_id = str((body or {}).get('phrase_book_id') or '') if isinstance(body, dict) else ''
        if not book_id:
            raise LocalApiError(400, 'phrase_book_id is required')
        if not any(str(book.get('id')) == book_id for book in self._phrase_books()):
            raise LocalApiError(404, 'phrase book not found')
        conn = self.connect()
        conn.execute('''INSERT INTO settings(user_id,key,value,updated_at) VALUES(?,?,?,?)
            ON CONFLICT(user_id,key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at''',
            (LOCAL_USER_ID, 'phrase_current_book_id', book_id, _now()))
        conn.commit()
        conn.close()
        return {'phrase_book_id': book_id}

    def vocab_copilot_fixture(self) -> dict[str, Any]:
        return self._content_payload('vocab-copilot.json', {
            'questions': {'user_questions': [], 'hot_questions': []},
            'status': {'is_available': True, 'today_usage': 0, 'free_per_day': 5},
        })

    def vocab_copilot_status_payload(self) -> dict[str, Any]:
        return self.vocab_copilot_fixture().get('status') or {
            'is_available': True, 'today_usage': 0, 'free_per_day': 5,
        }

    def vocab_copilot_questions_payload(self) -> dict[str, Any]:
        fixture = self.vocab_copilot_fixture().get('questions') or {}
        conn = self.connect()
        row = conn.execute('SELECT value FROM settings WHERE user_id=? AND key=?',
                           (LOCAL_USER_ID, 'vocab_copilot_user_questions')).fetchone()
        conn.close()
        if row:
            try:
                user_questions = json.loads(row['value'])
            except Exception:
                user_questions = fixture.get('user_questions') or []
        else:
            user_questions = fixture.get('user_questions') or []
        return {
            'user_questions': user_questions,
            'hot_questions': fixture.get('hot_questions') or [],
        }

    def update_vocab_copilot_questions(self, body: Any) -> dict[str, Any]:
        action = int((body or {}).get('action_type') or 0) if isinstance(body, dict) else 0
        question = str((body or {}).get('question') or '').strip() if isinstance(body, dict) else ''
        current = list(self.vocab_copilot_questions_payload().get('user_questions') or [])
        names = {str(item.get('name') or '') for item in current if isinstance(item, dict)}
        if action == 0 and question and question not in names and len(current) < 5:
            current.append({'name': question, 'type': 0})
        elif action == 1:
            current = [item for item in current if str(item.get('name') or '') != question]
        conn = self.connect()
        conn.execute('''INSERT INTO settings(user_id,key,value,updated_at) VALUES(?,?,?,?)
            ON CONFLICT(user_id,key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at''',
            (LOCAL_USER_ID, 'vocab_copilot_user_questions', json.dumps(current, ensure_ascii=False), _now()))
        conn.commit()
        conn.close()
        return {'question': question, 'status': 20}

    def vocab_ai_questions_payload(self, vocabulary_id: str) -> dict[str, Any]:
        conn = self.connect()
        row = conn.execute('SELECT payload_json FROM library_ai WHERE vocabulary_id=?', (vocabulary_id,)).fetchone()
        conn.close()
        if not row:
            return {'reco_questions': []}
        payload = _loads(row['payload_json'], {})
        questions = payload.get('questions') or {}
        response = questions.get('payload') if isinstance(questions, dict) else None
        return response if isinstance(response, dict) else {'reco_questions': []}

    def vocab_ai_answer_payload(self, question_id: str) -> dict[str, Any]:
        conn = self.connect()
        row = conn.execute('SELECT payload_json FROM library_ai_answers WHERE question_id=?', (question_id,)).fetchone()
        conn.close()
        return _loads(row['payload_json'], {}) if row else {}

    @staticmethod
    def _ai_question_normalize(value: Any) -> str:
        text = str(value or '').lower()
        text = re.sub(r'<[^>]+>', ' ', text)
        text = re.sub(r'[*_`>#]', ' ', text)
        return re.sub(r'\s+', ' ', text).strip()

    @classmethod
    def _ai_question_bigrams(cls, value: Any) -> set[str]:
        text = cls._ai_question_normalize(value)
        english = set(re.findall(r'[a-z0-9]{2,}', text))
        chinese = ''.join(re.findall(r'[\u4e00-\u9fff]', text))
        cgrams = {chinese[index:index + 2] for index in range(max(0, len(chinese) - 1))}
        all_chars = re.findall(r'[a-z0-9]|[\u4e00-\u9fff]', text)
        return english | cgrams | set(all_chars) if len(text) < 10 else english | cgrams

    @classmethod
    def _ai_question_similarity(cls, query: Any, candidate: Any) -> float:
        left = cls._ai_question_bigrams(query)
        right = cls._ai_question_bigrams(candidate)
        if not left or not right:
            return 0.0
        return len(left & right) / max(1, len(left) + len(right)) * 200

    @classmethod
    def _ai_question_terms(cls, value: Any, word: str = '') -> set[str]:
        text = cls._ai_question_normalize(value)
        target = cls._ai_question_normalize(word)
        if target:
            text = re.sub(rf'\b{re.escape(target)}\b', ' ', text)
        intent_words = {item for values in cls._AI_INTENT_WORDS.values() for item in values}
        english = {
            token for token in re.findall(r'[a-z0-9]{3,}', text)
            if token not in cls._AI_QUERY_STOPWORDS and token not in intent_words and token != target
        }
        chinese = ''.join(re.findall(r'[\u4e00-\u9fff]', text))
        for phrase in (*cls._AI_QUERY_GENERIC, *intent_words):
            if any('\u4e00' <= char <= '\u9fff' for char in phrase):
                chinese = chinese.replace(phrase, '')
        chinese_terms = {chinese[index:index + 2] for index in range(max(0, len(chinese) - 1))}
        return english | chinese_terms

    @classmethod
    def _ai_keyword_present(cls, text: str, keyword: str) -> bool:
        normalized = cls._ai_question_normalize(keyword)
        if not normalized:
            return False
        if re.fullmatch(r'[a-z0-9 ]+', normalized):
            return re.search(rf'(?<![a-z0-9]){re.escape(normalized)}(?![a-z0-9])', text) is not None
        return normalized in text

    @classmethod
    def _ai_question_intents(cls, value: Any) -> set[str]:
        text = cls._ai_question_normalize(value)
        return {
            tag for tag, words in cls._AI_INTENT_WORDS.items()
            if any(cls._ai_keyword_present(text, word) for word in words)
        }

    @classmethod
    def _ai_candidate_intents(cls, payload: dict[str, Any]) -> set[str]:
        question = payload.get('question') or {}
        answer = payload.get('answer') or {}
        tag = str(question.get('tag') or '').lower()
        intents: set[str] = set()
        if tag.startswith('academic'):
            intents.add('academic')
        if tag in cls._AI_TAG_INTENTS:
            intents.add(cls._AI_TAG_INTENTS[tag])
        combined = ' '.join((
            str(question.get('content') or ''),
            str(question.get('markdown_content') or ''),
            str(answer.get('content') or ''),
            str(answer.get('markdown_content') or ''),
        ))
        return intents | cls._ai_question_intents(combined)

    @classmethod
    def _ai_question_score(cls, query: str, vocab_id: str, payload: dict[str, Any]) -> float:
        question = payload.get('question') or {}
        answer = payload.get('answer') or {}
        candidate = question.get('content') or question.get('markdown_content') or ''
        query_normal = cls._ai_question_normalize(query)
        candidate_normal = cls._ai_question_normalize(candidate)
        if query_normal and query_normal == candidate_normal:
            return 200.0

        lexical = cls._ai_question_similarity(query, candidate)
        sequence = difflib.SequenceMatcher(None, query_normal, candidate_normal).ratio() * 70.0
        score = max(lexical, sequence)
        query_intents = cls._ai_question_intents(query)
        candidate_intents = cls._ai_candidate_intents(payload)
        shared_intents = query_intents & candidate_intents
        if shared_intents:
            score += 30.0 + min(10.0, 5.0 * (len(shared_intents) - 1))

        target_word = cls._ai_question_normalize(question.get('word') or '')
        target_in_query = bool(target_word and cls._ai_keyword_present(query_normal, target_word))
        if target_in_query:
            score += 12.0
        if shared_intents and target_in_query:
            score += 8.0

        query_terms = cls._ai_question_terms(query, target_word)
        candidate_terms = cls._ai_question_terms(' '.join((
            str(question.get('content') or ''),
            str(question.get('markdown_content') or ''),
            str(question.get('word') or ''),
        )), target_word)
        shared_terms = query_terms & candidate_terms
        if shared_terms:
            score += min(24.0, 6.0 * len(shared_terms))
        elif query_terms:
            score -= min(60.0, 30.0 * len(query_terms))

        candidate_vocab = str(question.get('vocab_id') or question.get('vocabulary_id') or '')
        if candidate_vocab and candidate_vocab == vocab_id and (shared_intents or shared_terms):
            score += 10.0
        if answer.get('content') or answer.get('markdown_content'):
            score += 2.0
        return score

    def _select_local_ai_answer(self, conn: sqlite3.Connection, vocab_id: str, content: str) -> tuple[dict[str, Any], str, float]:
        candidates = conn.execute(
            'SELECT question_id,payload_json FROM library_ai_answers WHERE vocabulary_id=? LIMIT 80',
            (vocab_id,),
        ).fetchall() if vocab_id else []
        if not candidates:
            tokens = [token for token in re.findall(r'[a-z0-9]{3,}', content.lower()) if token not in {'the', 'and', 'how', 'use', 'what', 'why', 'does', 'with', 'for', 'this', 'that'}]
            patterns = [f'%{vocab_id}%'] if vocab_id else []
            patterns.extend(f'%{token}%' for token in tokens[:3])
            for pattern in patterns:
                if not pattern or pattern == '%%':
                    continue
                candidates = conn.execute(
                    'SELECT question_id,payload_json FROM library_ai_answers WHERE lower(payload_json) LIKE lower(?) LIMIT 80',
                    (pattern,),
                ).fetchall()
                if candidates:
                    break
        best: dict[str, Any] = {}
        best_id = ''
        best_score = -1.0
        for row in candidates:
            payload = _loads(row['payload_json'], {})
            if not isinstance(payload, dict):
                continue
            score = self._ai_question_score(content, vocab_id, payload)
            if score > best_score:
                best = payload
                best_id = str(row['question_id'])
                best_score = score
        if best_score < self._AI_MATCH_THRESHOLD:
            return {}, '', max(0.0, best_score)
        return best, best_id, best_score

    def create_local_ai_custom_question(self, body: Any) -> dict[str, Any]:
        if not isinstance(body, dict):
            raise LocalApiError(400, 'question body must be an object')
        content = str(body.get('content') or '').strip()
        vocab_id = str(body.get('vocab_id') or body.get('vocabulary_id') or '').strip()
        if not content:
            raise LocalApiError(400, 'question content is required')
        self.ensure_schema()
        conn = self.connect()
        matched, matched_id, score = self._select_local_ai_answer(conn, vocab_id, content)
        digest = hashlib.sha256(f'{vocab_id}|{content}|{matched_id}'.encode('utf-8')).hexdigest()[:20]
        question_id = 'localqa-' + digest
        conn.execute('''INSERT OR REPLACE INTO local_ai_question_requests(question_id,user_id,vocabulary_id,content,matched_question_id,source,created_at)
            VALUES(?,?,?,?,?,?,?)''',
            (question_id, LOCAL_USER_ID, vocab_id, content, matched_id, 'local_question_library', _now()))
        conn.commit()
        conn.close()
        return {'id': question_id, 'question_id': question_id, 'status': 20,
                'matched': bool(matched_id), 'match_score': round(max(0.0, score), 3)}

    def local_ai_custom_answer_payload(self, question_id: str) -> dict[str, Any]:
        self.ensure_schema()
        conn = self.connect()
        request = conn.execute('SELECT * FROM local_ai_question_requests WHERE question_id=?', (question_id,)).fetchone()
        if not request:
            conn.close()
            raise LocalApiError(404, 'local AI question not found')
        matched = conn.execute('SELECT payload_json FROM library_ai_answers WHERE question_id=?',
                               (request['matched_question_id'],)).fetchone() if request['matched_question_id'] else None
        suggestions = {'reco_questions': []}
        if not matched:
            suggestions = self.vocab_ai_questions_payload(str(request['vocabulary_id']))
        conn.close()
        payload = _loads(matched['payload_json'], {}) if matched else {}
        question = dict(payload.get('question') or {})
        answer = dict(payload.get('answer') or {})
        question.update({'id': question_id, 'content': request['content'], 'markdown_content': request['content'],
                         'vocab_id': request['vocabulary_id'], 'vocabulary_id': request['vocabulary_id']})
        if not answer:
            answer = {
                'id': 'local-library-miss',
                'content': '\u672c\u5730\u95ee\u9898\u5e93\u6682\u65f6\u6ca1\u6709\u4e0e\u8fd9\u4e2a\u95ee\u9898\u8db3\u591f\u63a5\u8fd1\u7684\u7b54\u6848\uff0c\u8bf7\u6362\u4e00\u79cd\u95ee\u6cd5\uff0c\u6216\u9009\u62e9\u63a8\u8350\u95ee\u9898\u3002',
                'markdown_content': '\u672c\u5730\u95ee\u9898\u5e93\u6682\u65f6\u6ca1\u6709\u4e0e\u8fd9\u4e2a\u95ee\u9898\u8db3\u591f\u63a5\u8fd1\u7684\u7b54\u6848\uff0c\u8bf7\u6362\u4e00\u79cd\u95ee\u6cd5\uff0c\u6216\u9009\u62e9\u63a8\u8350\u95ee\u9898\u3002',
                'status': 2,
            }
        answer['status'] = 2
        reco = payload.get('reco_quesitons') or payload.get('reco_questions') or suggestions.get('reco_questions') or []
        return {
            'question': question,
            'answer': answer,
            'reco_quesitons': reco,
            'source': 'local_question_library',
            'matched_question_id': request['matched_question_id'],
            'matched': bool(matched),
        }

    def _lookup_vocabulary_id(self, conn: sqlite3.Connection, word: str) -> str:
        row = conn.execute('SELECT vocabulary_id FROM book_items WHERE lower(word)=lower(?) LIMIT 1', (word,)).fetchone()
        if row:
            return row['vocabulary_id']
        if not OFFLINE_DB.exists():
            return ''
        offline = sqlite3.connect(f'file:{OFFLINE_DB.as_posix()}?mode=ro', uri=True)
        offline.row_factory = sqlite3.Row
        row = offline.execute('SELECT vocabulary_id FROM offline_vocabs WHERE lower(word)=lower(?) LIMIT 1', (word,)).fetchone()
        offline.close()
        return row['vocabulary_id'] if row else ''

    def validate_words(self, body: Any) -> dict[str, Any]:
        words = [str(word).strip() for word in (body.get('words') or [])] if isinstance(body, dict) else []
        conn = self.connect()
        result = []
        for word in words:
            if not word:
                continue
            vocabulary_id = self._lookup_vocabulary_id(conn, word)
            result.append({'id': vocabulary_id, 'vocab_id': vocabulary_id, 'msg': '' if vocabulary_id else 'word not found', 'word': word})
        conn.close()
        return {'result': result}

    def bulk_upload_words(self, body: Any, query: dict[str, list[str]]) -> dict[str, Any]:
        words = [str(word).strip() for word in (body.get('words') or [])] if isinstance(body, dict) else []
        book_type = int((query.get('book_type') or ['0'])[0])
        conn = self.connect()
        values = []
        for word in words:
            if not word:
                continue
            vocabulary_id = self._lookup_vocabulary_id(conn, word)
            if vocabulary_id:
                values.append((LOCAL_USER_ID, vocabulary_id, book_type, _now()))
        conn.executemany('INSERT OR IGNORE INTO collections(user_id,vocabulary_id,book_type,created_at) VALUES(?,?,?,?)', values)
        conn.commit()
        conn.close()
        task_id = 'task-' + hashlib.sha256(('|'.join(words)).encode('utf-8')).hexdigest()[:12]
        return {'taskId': task_id, 'totalCount': len(values), 'failedCount': max(0, len(words) - len(values))}

    def collect_word(self, body: Any) -> dict[str, Any]:
        if not isinstance(body, dict) or not body.get('vocab_id'):
            raise LocalApiError(400, 'vocab_id is required')
        conn = self.connect()
        conn.execute('INSERT OR IGNORE INTO collections(user_id,vocabulary_id,book_type,created_at) VALUES(?,?,?,?)',
                     (LOCAL_USER_ID, str(body['vocab_id']), int(body.get('book_type') or 0), _now()))
        conn.commit()
        conn.close()
        return {'ok': True, 'vocab_id': str(body['vocab_id'])}

    def uncollect_words(self, body: Any) -> dict[str, Any]:
        ids = body.get('vocab_ids') if isinstance(body, dict) else []
        conn = self.connect()
        conn.executemany('DELETE FROM collections WHERE user_id=? AND vocabulary_id=?',
                         [(LOCAL_USER_ID, str(v)) for v in (ids or [])])
        conn.commit()
        conn.close()
        return {'ok': True}

    def word_table_preview_payload(self, query: dict[str, list[str]]) -> dict[str, Any]:
        limit = max(1, min(500, int((query.get('limit') or ['60'])[0])))
        book_id = (query.get('material_book_id') or [''])[0]
        word_type = int((query.get('word_type') or ['1'])[0])
        conn = self.connect()
        if not book_id:
            row = conn.execute('SELECT book_id FROM user_current_book WHERE user_id=?', (LOCAL_USER_ID,)).fetchone()
            book_id = row['book_id'] if row else ''
        if not book_id:
            book = self._first_book(conn)
            book_id = book['id'] if book else ''
        if word_type == 2:
            rows = conn.execute('''SELECT bi.raw_json FROM book_items bi LEFT JOIN learning_items li ON li.user_id=?
                AND li.book_id=bi.book_id AND li.vocabulary_id=bi.vocabulary_id WHERE bi.book_id=?
                AND li.vocabulary_id IS NULL ORDER BY bi.sequence LIMIT ?''', (LOCAL_USER_ID, book_id, limit)).fetchall()
        else:
            rows = conn.execute('''SELECT bi.raw_json FROM learning_items li JOIN book_items bi ON bi.book_id=li.book_id
                AND bi.vocabulary_id=li.vocabulary_id WHERE li.user_id=? AND li.book_id=?
                ORDER BY li.updated_at DESC LIMIT ?''', (LOCAL_USER_ID, book_id, limit)).fetchall()
            if not rows:
                rows = conn.execute('SELECT raw_json FROM book_items WHERE book_id=? ORDER BY sequence LIMIT ?',
                                    (book_id, limit)).fetchall()
        conn.close()
        objects = []
        for row in rows:
            item = _loads(row['raw_json'], {})
            objects.append({'phrases': [], 'type_of': 'LEARNING', 'vocab_with_senses_and_example': item})
        return {'objects': objects}

    def create_user_book(self, body: Any) -> dict[str, Any]:
        if not isinstance(body, dict) or not body.get('materialbook_id'):
            raise LocalApiError(400, 'materialbook_id is required')
        book_id = str(body['materialbook_id'])
        conn = self.connect()
        row = self._ensure_user_book(conn, book_id)
        task_id = str(body.get('learning_task_id') or row['learning_task_id'] or 'iycfg')
        conn.execute('UPDATE user_books SET learning_task_id=?,updated_at=? WHERE user_id=? AND book_id=?',
                     (task_id, _now(), LOCAL_USER_ID, book_id))
        conn.commit()
        conn.close()
        return self.user_book_payload(book_id)

    def update_user_book(self, book_id: str, body: Any) -> dict[str, Any]:
        if not isinstance(body, dict):
            raise LocalApiError(400, 'user book body must be an object')
        conn = self.connect()
        self._ensure_user_book(conn, book_id)
        if body.get('learning_task_id'):
            conn.execute('UPDATE user_books SET learning_task_id=?,updated_at=? WHERE user_id=? AND book_id=?',
                         (str(body['learning_task_id']), _now(), LOCAL_USER_ID, book_id))
        if 'status' in body:
            conn.execute('UPDATE user_books SET status=?,updated_at=? WHERE user_id=? AND book_id=?',
                         (int(body.get('status') or 0), _now(), LOCAL_USER_ID, book_id))
        conn.commit()
        conn.close()
        return self.user_book_payload(book_id)

    def select_current_book(self, body: Any) -> dict[str, Any]:
        if not isinstance(body, dict) or not body.get('materialbook_id'):
            raise LocalApiError(400, 'materialbook_id is required')
        book_id = str(body['materialbook_id'])
        conn = self.connect()
        self._ensure_user_book(conn, book_id)
        conn.execute('''INSERT INTO user_current_book(user_id,book_id,updated_at) VALUES(?,?,?)
            ON CONFLICT(user_id) DO UPDATE SET book_id=excluded.book_id,updated_at=excluded.updated_at''',
            (LOCAL_USER_ID, book_id, _now()))
        conn.commit()
        value = self._current_payload(conn)
        conn.close()
        return value
    def _known_vocab_ids(self, conn: sqlite3.Connection, book_id: str) -> list[str]:
        rows = conn.execute('''SELECT DISTINCT bi.vocabulary_id FROM book_items bi
            WHERE bi.book_id=? AND bi.vocabulary_id IN (
                SELECT li.vocabulary_id FROM learning_items li
                WHERE li.user_id=? AND li.state='known' AND li.schedule>=3
            )''', (book_id, LOCAL_USER_ID)).fetchall()
        return [str(row['vocabulary_id']) for row in rows]

    def create_filter_task(self, book_id: str, kind: str) -> dict[str, Any]:
        conn = self.connect()
        self._ensure_user_book(conn, book_id)
        if kind == 'filter_tasks':
            vocabulary_ids = self._known_vocab_ids(conn, book_id)
            now = _now()
            for vocabulary_id in vocabulary_ids:
                conn.execute('''INSERT INTO learning_items(user_id,book_id,vocabulary_id,state,item_type,schedule,failed_count,unknown_count,ever_known,first_seen_at,updated_at,next_review_date,raw_json)
                    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)
                    ON CONFLICT(user_id,book_id,vocabulary_id) DO UPDATE SET state='known',schedule=3,ever_known=1,updated_at=excluded.updated_at''',
                    (LOCAL_USER_ID, book_id, vocabulary_id, 'known', 0, 3, -1, 0, 1, now, now, _tomorrow(),
                     _json({'source': 'speed_words_filter', 'updated_at': now})))
            count = len(vocabulary_ids)
            status = 200
            conn.commit()
        else:
            count = len(self._known_vocab_ids(conn, book_id))
            status = 200
        task_id = 'local-task-' + hashlib.sha256((book_id + kind + _now()).encode('utf-8')).hexdigest()[:16]
        conn.execute('INSERT OR REPLACE INTO metadata(key,value) VALUES(?,?)',
                     ('filter-task:' + task_id, _json({'book_id': book_id, 'kind': kind, 'items_count': count, 'status': status})))
        conn.commit()
        conn.close()
        return {'task_id': task_id}

    def filter_task_status(self, book_id: str, kind: str, task_id: str) -> dict[str, Any]:
        conn = self.connect()
        row = conn.execute('SELECT value FROM metadata WHERE key=?', ('filter-task:' + task_id,)).fetchone()
        conn.close()
        payload = _loads(row['value'], {}) if row else {}
        if payload.get('book_id') != book_id or payload.get('kind') != kind:
            raise LocalApiError(404, 'filter task not found')
        return {'status': int(payload.get('status', 200)), 'items_count': int(payload.get('items_count', 0))}

    def delete_user_book(self, book_id: str) -> dict[str, Any]:
        # Native MaterialBookInnerApi.D deletes wordsapp/user_material_books/{mbook_id}.
        conn = self.connect()
        current = conn.execute('SELECT book_id FROM user_current_book WHERE user_id=?', (LOCAL_USER_ID,)).fetchone()
        conn.execute('DELETE FROM user_books WHERE user_id=? AND book_id=?', (LOCAL_USER_ID, book_id))
        conn.execute('DELETE FROM daily_items WHERE user_id=? AND book_id=?', (LOCAL_USER_ID, book_id))
        conn.execute('DELETE FROM learning_items WHERE user_id=? AND book_id=?', (LOCAL_USER_ID, book_id))
        if current and current['book_id'] == book_id:
            next_row = conn.execute('SELECT book_id FROM user_books WHERE user_id=? ORDER BY created_at,rowid LIMIT 1',
                                    (LOCAL_USER_ID,)).fetchone()
            if next_row:
                conn.execute('UPDATE user_current_book SET book_id=?,updated_at=? WHERE user_id=?',
                             (next_row['book_id'], _now(), LOCAL_USER_ID))
            else:
                fallback = self._first_book(conn)
                self._ensure_user_book(conn, fallback['id'])
                conn.execute('UPDATE user_current_book SET book_id=?,updated_at=? WHERE user_id=?',
                             (fallback['id'], _now(), LOCAL_USER_ID))
        conn.commit()
        conn.close()
        return {'success': True}

    def reset_user_book(self, book_id: str, simple: bool) -> dict[str, Any]:
        # ReLearnDialog maps full reset to /reinit and the simple-word-preserving
        # reset to /simple/reinit. In the local store, retaining words already
        # marked known is the only persisted analogue of the native simple branch.
        conn = self.connect()
        self._ensure_user_book(conn, book_id)
        if simple:
            conn.execute('''DELETE FROM learning_items WHERE user_id=? AND book_id=?
                AND NOT (state='known' AND schedule>=3)''', (LOCAL_USER_ID, book_id))
        else:
            conn.execute('DELETE FROM learning_items WHERE user_id=? AND book_id=?', (LOCAL_USER_ID, book_id))
        conn.execute('DELETE FROM daily_items WHERE user_id=? AND book_id=?', (LOCAL_USER_ID, book_id))
        conn.execute('UPDATE user_books SET updated_at=? WHERE user_id=? AND book_id=?',
                     (_now(), LOCAL_USER_ID, book_id))
        conn.commit()
        conn.close()
        return {'success': True}

    def reset_user(self) -> None:
        conn = self.connect()
        for table in ('daily_items', 'learning_items', 'user_current_book', 'user_books', 'checkins', 'collections', 'notes', 'settings'):
            conn.execute(f'DELETE FROM {table} WHERE user_id=?', (LOCAL_USER_ID,))
        conn.commit()
        conn.close()


def init_database(db_path: Path = DB_PATH) -> LocalBackend:
    backend = LocalBackend(db_path)
    backend.ensure_schema()
    return backend


def import_bundle(bundle_path: Path, db_path: Path = DB_PATH) -> dict[str, int]:
    backend = LocalBackend(db_path)
    backend.ensure_schema()
    bundle = json.loads(bundle_path.read_text(encoding='utf-8'))
    book = bundle.get('book') or {}
    book_id = str(book.get('id') or bundle.get('bookId') or '').strip()
    if not book_id:
        raise ValueError('bundle book id is missing')
    items = [item for item in (bundle.get('items') or []) if item.get('vocabulary_id') or item.get('id')]
    conn = backend.connect()
    conn.execute('''INSERT INTO books(id,name,description,icon_url,book_type,dictionary_id,total_count,raw_json)
        VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,
        description=excluded.description,icon_url=excluded.icon_url,book_type=excluded.book_type,
        dictionary_id=excluded.dictionary_id,total_count=excluded.total_count,raw_json=excluded.raw_json''',
        (book_id, str(book.get('name') or book_id), str(book.get('description') or ''),
         str(book.get('icon_url') or ''), int(book.get('book_type') or 0),
         str(book.get('dictionary_id') or 'eeyvu'), int(book.get('total_count') or len(items)), _json(book)))
    conn.executemany('''INSERT INTO book_items(book_id,vocabulary_id,sequence,word,raw_json) VALUES(?,?,?,?,?)
        ON CONFLICT(book_id,vocabulary_id) DO UPDATE SET sequence=excluded.sequence,
        word=excluded.word,raw_json=excluded.raw_json''',
        [(book_id, str(item.get('vocabulary_id') or item.get('id')), index,
          str(item.get('word') or ''), _json(item)) for index, item in enumerate(items)])
    conn.execute('INSERT INTO metadata(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
                 ('lastImport', _json({'bookId': book_id, 'items': len(items), 'at': _now()})))
    conn.commit()
    conn.close()
    return {'books': 1, 'items': len(items)}


def main() -> None:
    parser = argparse.ArgumentParser(description='Manage the local Shanbay-compatible backend')
    sub = parser.add_subparsers(dest='command', required=True)
    init = sub.add_parser('init')
    init.add_argument('--db', type=Path, default=DB_PATH)
    imp = sub.add_parser('import-bundle')
    imp.add_argument('bundle', type=Path)
    imp.add_argument('--db', type=Path, default=DB_PATH)
    status = sub.add_parser('status')
    status.add_argument('--db', type=Path, default=DB_PATH)
    reset = sub.add_parser('reset-user')
    reset.add_argument('--db', type=Path, default=DB_PATH)
    args = parser.parse_args()
    if args.command == 'init':
        backend = init_database(args.db)
        print(json.dumps(backend.status(), ensure_ascii=False, indent=2))
    elif args.command == 'import-bundle':
        print(json.dumps(import_bundle(args.bundle, args.db), ensure_ascii=False, indent=2))
    elif args.command == 'status':
        print(json.dumps(LocalBackend(args.db).status(), ensure_ascii=False, indent=2))
    elif args.command == 'reset-user':
        backend = LocalBackend(args.db)
        backend.ensure_schema()
        backend.reset_user()
        print(json.dumps(backend.status(), ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
