#!/usr/bin/env python3
from __future__ import annotations

import argparse
import base64
import hashlib
import hmac
import json
import mimetypes
import os
import re
import socket
import sqlite3
import postgres_compat
import threading
import unicodedata
import urllib.parse
from email.utils import formatdate
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import requests

from local_backend import LOCAL_ROOT, MEDIA_ROOT, LocalApiError, LocalBackend, LocalResponse, init_database

ROOT = Path(__file__).resolve().parents[1]
DB = LOCAL_ROOT / 'offline_vocabs_20260708.db'
SESSION_FILE = ROOT / '.local' / 'shanbay-session.json'
CANONICAL_HOST = 'apiv3.shanbay.com'
BAYDN_HOST = 'apiv3.baydn.com'
SSE_HOST = 'sse.shanbay.com'
WEB_HOST = 'web.shanbay.com'
WEBVIEW_NATIVE_UA = (
    'bayAgent/1.1 Android/7.1.2 com.shanbay.sentence/6.4.904 '
    'shanbay-channel/0 samsung/SM-G988N frontend/4.8 api/2.2 device/Mobile webview'
)
WEBVIEW_API_ROOT_PREFIXES = ('/postgraduate/', '/bayuser/', '/benefit-center/', '/tpfoundation/')
LOCAL_BACKEND = LocalBackend()
_UPSTREAM_THREAD_LOCAL = threading.local()


def load_legacy_html_redirects():
    source = ROOT / 'spa' / 'src' / 'app' / 'legacyNavigation.ts'
    if not source.is_file():
        return {}
    text = source.read_text('utf-8')
    return {
        '/' + match.group(1): match.group(2)
        for match in re.finditer(r"'([^']+\.html)'\s*:\s*'([^']+)'", text)
    }


LEGACY_HTML_REDIRECTS = load_legacy_html_redirects()

REMOVED_FEATURE_REDIRECTS = {
    '/custom-book.html': '/spa/book-store',
    '/custom-wordbook-add.html': '/spa/book-plan',
    '/custom-wordbook-edit.html': '/spa/book-plan',
}


def upstream_session():
    session = getattr(_UPSTREAM_THREAD_LOCAL, 'session', None)
    if session is None:
        session = requests.Session()
        adapter = requests.adapters.HTTPAdapter(pool_connections=16, pool_maxsize=16, max_retries=0)
        session.mount('https://', adapter)
        session.mount('http://', adapter)
        _UPSTREAM_THREAD_LOCAL.session = session
    return session

RUNTIME_ASSETS_ROOT = LOCAL_ROOT / 'runtime-assets'
RUNTIME_ASSET_LOCK = threading.Lock()
RUNTIME_MEDIA_URL = re.compile(r'https://media-image1\.baydn\.com/[^\s"\'<>]+')


def is_webview_api_path(path):
    return any(path.startswith(prefix) for prefix in WEBVIEW_API_ROOT_PREFIXES)


def valid_cached_image(path: Path) -> bool:
    if not path.is_file() or path.stat().st_size == 0:
        return False
    head = path.read_bytes()[:512]
    suffix = path.suffix.lower()
    if suffix == '.png':
        return head.startswith(b'\x89PNG\r\n\x1a\n')
    if suffix in {'.jpg', '.jpeg'}:
        return head.startswith(b'\xff\xd8\xff')
    if suffix == '.gif':
        return head.startswith((b'GIF87a', b'GIF89a'))
    if suffix == '.webp':
        return head.startswith(b'RIFF') and head[8:12] == b'WEBP'
    if suffix == '.svg':
        return b'<svg' in head.lower()
    return True


def cache_runtime_asset(url: str) -> str:
    if not RUNTIME_MEDIA_URL.fullmatch(url):
        return url
    digest = hashlib.sha256(url.encode('utf-8')).hexdigest()
    suffix = Path(urllib.parse.urlsplit(url).path).suffix.lower()
    if suffix not in {'.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'}:
        suffix = '.bin'
    RUNTIME_ASSETS_ROOT.mkdir(parents=True, exist_ok=True)
    target = RUNTIME_ASSETS_ROOT / f'{digest}{suffix}'
    public_path = f'/local-data/runtime-assets/{target.name}'
    if valid_cached_image(target):
        return public_path
    with RUNTIME_ASSET_LOCK:
        if valid_cached_image(target):
            return public_path
        response = requests.get(url, timeout=30, headers={
            'accept-encoding': 'identity',
            'accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
            'referer': 'https://web.shanbay.com/',
            'user-agent': WEBVIEW_NATIVE_UA,
        })
        response.raise_for_status()
        content_type = response.headers.get('content-type', '').lower()
        target.write_bytes(response.content)
        if not content_type.startswith('image/') or not valid_cached_image(target):
            target.unlink(missing_ok=True)
            raise ValueError('runtime asset response is not an image')
    return public_path


def localize_runtime_asset_urls(value):
    if isinstance(value, dict):
        return {key: localize_runtime_asset_urls(item) for key, item in value.items()}
    if isinstance(value, list):
        return [localize_runtime_asset_urls(item) for item in value]
    if isinstance(value, str):
        if RUNTIME_MEDIA_URL.fullmatch(value):
            try:
                return cache_runtime_asset(value)
            except Exception:
                return value
        return RUNTIME_MEDIA_URL.sub(lambda match: cache_runtime_asset(match.group(0)), value)
    return value


def rewrite_shanbay_webview_html(content, api_prefix):
    text = content.decode('utf-8')

    def rewrite_config(match):
        try:
            config = json.loads(match.group(1))
        except json.JSONDecodeError:
            return match.group(0)
        config['apiv3Prefix'] = api_prefix
        config['origin'] = api_prefix
        config['oldOrigin'] = api_prefix
        config.pop('sensors', None)
        config.pop('browserApm', None)
        encoded = json.dumps(config, ensure_ascii=False, separators=(',', ':'))
        return f'window.configData = {encoded};'

    text = re.sub(
        r'window\.configData\s*=\s*(\{.*?\})\s*;?\s*(?=</script>)',
        rewrite_config,
        text,
        count=1,
        flags=re.S,
    )
    telemetry_script = re.compile(
        r'<script\b[^>]*(?:id=["\']sensors_sdk(?:_init)?["\']|src=["\']https?://[^"\']*(?:sentry|sensors|sa\.shanbay\.com))[^>]*>.*?</script>',
        re.S | re.I,
    )
    text = telemetry_script.sub('', text)
    text = re.sub(
        r'<script\b[^>]*>(?:(?!</script>).)*(?:sensorsDataAnalytic201505|sensors\.init\(|sentry\.init\(|sentry\.captureException)(?:(?!</script>).)*</script>',
        '',
        text,
        flags=re.S | re.I,
    )
    blocked_hosts = json.dumps([
        'sa.shanbay.com',
        'sentry.17bdc.com',
        'sentry.io',
        'ingest.sentry.io',
    ], ensure_ascii=False, separators=(',', ':'))
    bootstrap = (
        '<script>(function(){'
        f'var ua={json.dumps(WEBVIEW_NATIVE_UA)};'
        f'var blockedHosts={blocked_hosts};'
        'try{Object.defineProperty(Navigator.prototype,"userAgent",'
        '{configurable:true,get:function(){return ua;}});}catch(e){}'
        'function isBlockedTelemetry(value){try{'
        'var url=new URL(value,location.href);'
        'return blockedHosts.some(function(host){return url.hostname===host||url.hostname.endsWith("."+host);});'
        '}catch(e){return false;}}'
        'window.nativeBridge=window.nativeBridge||{};'
        'window.__shanbayQueryWord="";'
        'document.addEventListener("click",function(event){'
        'if(location.pathname.indexOf("/exam-article-v2/")<0)return;'
        'var back=event.target&&event.target.closest?event.target.closest(".navigation-nav-back"):null;'
        'if(back){event.preventDefault();event.stopImmediatePropagation();location.href="/spa/exam-articles";}'
        '},true);'
        'document.addEventListener("pointerdown",function(event){'
        'var node=event.target&&event.target.closest?event.target.closest(".tools-word,[data-word]"):null;'
        'if(node)window.__shanbayQueryWord=String(node.getAttribute("data-word")||node.textContent||"").trim();'
        '},true);'
        'function rewriteUrl(value){try{'
        'var url=new URL(value,location.href);'
        'if(url.hostname==="apiv3.shanbay.com"){'
        'return location.origin+url.pathname+url.search+url.hash;'
        '}}catch(e){}return value;}'
        'if(window.fetch){var nativeFetch=window.fetch.bind(window);'
        'window.fetch=function(input,init){'
        'var source=typeof input==="string"||input instanceof URL?String(input):(input&&input.url?String(input.url):"");'
        'if(isBlockedTelemetry(source))return Promise.resolve(new Response("{}",{status:200,headers:{"content-type":"application/json"}}));'
        'var next=rewriteUrl(source);'
        'var nextInput=input;'
        'if(typeof input==="string"||input instanceof URL)nextInput=next;'
        'else if(input&&input.url&&next!==input.url)nextInput=new Request(next,input);'
        r'if(window.__shanbayQueryWord&&/\/postgraduate\/vocabs\/exam-vocabs\/query(?:\?|$)/.test(source)){'
        'var query=new URL(next,location.href);'
        'var key=query.searchParams.get("unique_key")||"";'
        'var fallback="/postgraduate/vocabs/non-exam-vocabs/query?word="+encodeURIComponent(window.__shanbayQueryWord);'
        'return nativeFetch("/local-exam-vocab-key?unique_key="+encodeURIComponent(key)).then(function(result){return result.json();}).then(function(check){'
        'return nativeFetch(check&&check.exists?nextInput:fallback,init);'
        '}).catch(function(){return nativeFetch(nextInput,init);});}'
        'return nativeFetch(nextInput,init);};}'
        'if(navigator.sendBeacon){var nativeSendBeacon=navigator.sendBeacon.bind(navigator);'
        'navigator.sendBeacon=function(url,data){return isBlockedTelemetry(url)?true:nativeSendBeacon(url,data);};}'
        'try{var nativeSetAttribute=Element.prototype.setAttribute;Element.prototype.setAttribute=function(name,value){if(this instanceof HTMLImageElement&&String(name).toLowerCase()==="src"&&isBlockedTelemetry(value))return;return nativeSetAttribute.call(this,name,value);};}catch(e){}'
        'try{var imageSrc=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,"src");'
        'if(imageSrc&&imageSrc.set&&imageSrc.configurable){Object.defineProperty(HTMLImageElement.prototype,"src",{configurable:true,enumerable:imageSrc.enumerable,get:imageSrc.get,set:function(value){if(isBlockedTelemetry(value))return;return imageSrc.set.call(this,value);}});}}catch(e){}'
        'if(window.XMLHttpRequest){var nativeOpen=XMLHttpRequest.prototype.open;'
        'XMLHttpRequest.prototype.open=function(method,url){'
        'if(isBlockedTelemetry(url))url="data:application/json,%7B%7D";'
        'var args=Array.prototype.slice.call(arguments);args[1]=rewriteUrl(url);'
        'return nativeOpen.apply(this,args);};}'
        '})();</script><script defer src="/membership-strip.js"></script><script defer src="/exam-webview-local.js"></script>'
    )
    return text.replace('<head>', f'<head>{bootstrap}', 1).encode('utf-8')


def load_session_headers():
    if not SESSION_FILE.exists():
        return {}
    try:
        data = json.loads(SESSION_FILE.read_text('utf-8'))
    except (OSError, json.JSONDecodeError):
        return {}
    return data.get('headers', {})


def save_session_headers(headers, source=None):
    SESSION_FILE.parent.mkdir(parents=True, exist_ok=True)
    existing = {}
    if SESSION_FILE.exists():
        try:
            existing = json.loads(SESSION_FILE.read_text('utf-8'))
        except (OSError, json.JSONDecodeError):
            existing = {}
    payload = {
        **existing,
        'source': source or existing.get('source') or 'host-session',
        'headers': headers,
    }
    temporary = SESSION_FILE.with_suffix('.json.tmp')
    temporary.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8',
    )
    temporary.replace(SESSION_FILE)


def parse_cookie_header(value):
    cookies = {}
    for item in (value or '').split(';'):
        key, separator, cookie_value = item.strip().partition('=')
        if separator and key:
            cookies[key] = cookie_value
    return cookies


def persist_response_cookies(response):
    if not response.cookies:
        return
    headers = load_session_headers()
    cookies = parse_cookie_header(headers.get('cookie', ''))
    changed = False
    for cookie in response.cookies:
        if not cookie.name:
            continue
        if cookie.value:
            changed = changed or cookies.get(cookie.name) != cookie.value
            cookies[cookie.name] = cookie.value
        elif cookie.name in cookies:
            cookies.pop(cookie.name, None)
            changed = True
    if not changed:
        return
    headers['cookie'] = '; '.join(f'{key}={value}' for key, value in cookies.items())
    csrf_token = cookies.get('csrftoken') or cookies.get('csrf_token') or cookies.get('xsrf-token')
    if csrf_token:
        headers['x-csrftoken'] = csrf_token
    save_session_headers(headers)


def clean_headers(headers):
    blocked = {'host', 'content-length', 'connection', 'accept-encoding', 'transfer-encoding'}
    return {key: value for key, value in headers.items() if key.lower() not in blocked}


def probe_session_status():
    headers = clean_headers(load_session_headers())
    if not headers:
        return None
    try:
        response = requests.get(
            f'https://{CANONICAL_HOST}/bayuser/user_detail',
            headers=headers,
            timeout=5,
            allow_redirects=True,
        )
        return response.status_code
    except Exception:
        return None


def local_offline_connection():
    if LOCAL_BACKEND.engine == 'postgresql':
        return postgres_compat.connect()
    if not DB.exists():
        return None
    con = sqlite3.connect(f'file:{DB.as_posix()}?mode=ro', uri=True)
    con.row_factory = sqlite3.Row
    return con


def search_local(query: str):
    if not query.strip():
        return []
    con = local_offline_connection()
    if con is None:
        return []
    cur = con.cursor()
    like = f'{query.strip()}%'
    rows = []
    # English word prefix/exact lookup.
    for row in cur.execute(
        "SELECT vocabulary_id, word, pos, search_key, weight FROM offline_vocabs "
        "WHERE lower(word) = lower(?) OR lower(search_key) = lower(?) "
        "OR lower(word) LIKE lower(?) OR lower(search_key) LIKE lower(?) "
        "ORDER BY CASE WHEN lower(word)=lower(?) OR lower(search_key)=lower(?) THEN 0 ELSE 1 END, weight DESC LIMIT 30",
        (query, query, like, like, query, query),
    ):
        rows.append(dict(row))
    # Chinese definition lookup.
    if not rows:
        for row in cur.execute(
            "SELECT v.vocabulary_id, v.word, v.pos, s.definition_cn, v.weight "
            "FROM offline_senses s JOIN offline_vocabs v ON v.vocabulary_id=s.vocabulary_id "
            "WHERE s.definition_cn LIKE ? ORDER BY v.weight DESC LIMIT 30",
            (f'%{query}%',),
        ):
            item = dict(row)
            item['definitionCn'] = item.pop('definition_cn', '')
            rows.append(item)
    seen = set()
    results = []
    for row in rows:
        key = (row['vocabulary_id'], row.get('word'), row.get('pos'))
        if key in seen:
            continue
        seen.add(key)
        senses = []
        for sense in cur.execute(
            "SELECT definition_cn, pos, dictionary_id FROM offline_senses "
            "WHERE vocabulary_id=? LIMIT 4",
            (row['vocabulary_id'],),
        ):
            senses.append(dict(sense))
        results.append({
            'word': row.get('word', ''),
            'vocabularyId': row['vocabulary_id'],
            'pos': row.get('pos', ''),
            'definitionCn': row.get('definitionCn') or (senses[0]['definition_cn'] if senses else ''),
            'senses': senses,
        })
        if len(results) >= 20:
            break
    con.close()
    return results

def put_media_with_callback(token: dict, content: bytes, content_type: str) -> str:
    credentials = token.get('Credentials') or {}
    access_key_id = credentials.get('AccessKeyId', '')
    access_key_secret = credentials.get('AccessKeySecret', '')
    security_token = credentials.get('SecurityToken', '')
    bucket_name = token.get('bucket_name', '')
    object_key = token.get('key', '')
    endpoint = token.get('endpoint', '')
    if not all((access_key_id, access_key_secret, security_token, bucket_name, object_key, endpoint)):
        raise ValueError('media token is incomplete')
    callback = base64.b64encode(json.dumps({
        'callbackUrl': token.get('callback_url', ''),
        'callbackBody': token.get('callback_body', ''),
        'callbackBodyType': token.get('callback_content_type', ''),
    }, separators=(',', ':')).encode('utf-8')).decode('ascii')
    callback_vars = base64.b64encode(json.dumps(token.get('callback_vars') or {}, separators=(',', ':')).encode('utf-8')).decode('ascii')
    request_date = formatdate(usegmt=True)
    oss_headers = {
        'x-oss-security-token': security_token,
        'x-oss-callback': callback,
        'x-oss-callback-var': callback_vars,
    }
    canonical_headers = ''.join(f'{key.lower()}:{value}\n' for key, value in sorted(oss_headers.items()))
    resource = f'/{bucket_name}/{object_key}'
    string_to_sign = f'PUT\n\n{content_type}\n{request_date}\n{canonical_headers}{resource}'
    signature = base64.b64encode(hmac.new(
        access_key_secret.encode('utf-8'),
        string_to_sign.encode('utf-8'),
        hashlib.sha1,
    ).digest()).decode('ascii')
    endpoint_host = urllib.parse.urlparse(endpoint).hostname
    if not endpoint_host:
        raise ValueError('media endpoint is invalid')
    upload_url = f'https://{bucket_name}.{endpoint_host}/{object_key}'
    response = requests.put(
        upload_url,
        data=content,
        headers={
            'Date': request_date,
            'Content-Type': content_type,
            'Authorization': f'OSS {access_key_id}:{signature}',
            **oss_headers,
        },
        timeout=60,
    )
    response.raise_for_status()
    callback_payload = response.json()
    uploaded_url = ((callback_payload.get('data') or {}).get('url') or '')
    if not uploaded_url:
        raise ValueError('media callback did not return a URL')
    return uploaded_url


def request_draft_cloud_sync(key: str, document: str, image: bytes):
    session_headers = clean_headers(load_session_headers())
    token_response = requests.get(
        f'https://{CANONICAL_HOST}/media/token',
        params={'code': 'words_pub_img', 'media_type': 'png'},
        headers=session_headers,
        timeout=30,
    )
    token_response.raise_for_status()
    token = (token_response.json().get('data') or {})
    size_limit = int(token.get('size_limit') or 51200)
    if len(image) > size_limit * 1024:
        raise ValueError('draft image exceeds the native media size limit')
    image_url = put_media_with_callback(token, image, 'image/png')
    body = {
        'key': key,
        'imageUrl': image_url,
        'meta': {
            'document': document,
            'platform': 'android',
        },
        'version': 1,
    }
    response = requests.post(
        f'https://{CANONICAL_HOST}/wordslearning/user_vocab_handwritten_notes',
        headers={**session_headers, 'Content-Type': 'application/json; charset=UTF-8'},
        json=body,
        timeout=60,
    )
    response.raise_for_status()
    try:
        payload = response.json()
    except Exception:
        payload = {'status': response.status_code, 'body': response.text}
    return image_url, payload

def normalize_local_search_key(text: str) -> str:
    normalized = unicodedata.normalize('NFD', text)
    stripped = ''.join(char for char in normalized if unicodedata.category(char) != 'Mn')
    return re.sub(r'[^a-z0-9]', '', stripped.lower())


def levenshtein_distance(left: str, right: str) -> int:
    if left == right:
        return 0
    if not left:
        return len(right)
    if not right:
        return len(left)
    previous = list(range(len(right) + 1))
    for left_index, left_char in enumerate(left, 1):
        current = [left_index]
        for right_index, right_char in enumerate(right, 1):
            current.append(min(
                previous[right_index] + 1,
                current[right_index - 1] + 1,
                previous[right_index - 1] + (left_char != right_char),
            ))
        previous = current
    return previous[-1]


def suggest_local(query: str):
    key = normalize_local_search_key(query)
    if not key:
        return []
    variants = {key}
    if len(key) > 3:
        for index in range(len(key)):
            variants.add(key[:index] + key[index + 1:])
    con = local_offline_connection()
    if con is None:
        return []
    placeholders = ','.join('?' for _ in variants)
    prefix = f'{key}%'
    sql = f"""
        WITH HitScores AS (
            SELECT
                final_res.vocabulary_id AS vid,
                final_res.word AS word,
                final_res.search_key AS search_key,
                final_res.weight AS weight,
                (
                    final_res.route_priority
                    * (CASE WHEN final_res.vocab_type = 0 THEN 1.5 ELSE 1.0 END)
                    * (CASE WHEN final_res.word LIKE ? OR final_res.search_key LIKE ? THEN 2.0 ELSE 1.0 END)
                    * (CASE WHEN INSTR(final_res.search_key, ?) THEN 1.5 ELSE 1.0 END)
                    * (CASE WHEN ? LIKE final_res.search_key || '%' AND LENGTH(final_res.search_key) >= 3 THEN 1.8 ELSE 1.0 END)
                    * (1.0 + (10.0 / (CAST(MAX(final_res.weight, 0.1) AS REAL) + 10.0)))
                ) AS calc_score
            FROM (
                SELECT v.*, 10 AS route_priority
                FROM offline_vocabs v
                WHERE v.search_key LIKE ?
                UNION ALL
                SELECT v.*, 1 AS route_priority
                FROM symspell_index s
                JOIN offline_vocabs v ON s.rowid = v.id
                WHERE s.symspell_word IN ({placeholders})
                  AND v.search_key NOT LIKE ?
            ) final_res
        ),
        TopWords AS (
            SELECT word, vid, search_key, weight, MAX(calc_score) AS final_score
            FROM HitScores
            GROUP BY word
            ORDER BY final_score DESC, LENGTH(search_key) ASC, weight ASC
            LIMIT 50
        ),
        BestSenses AS (
            SELECT
                os.vocabulary_id,
                MAX(os.dictionary_id) AS dict_source,
                GROUP_CONCAT(os.pos, ', ') AS pos,
                GROUP_CONCAT(os.definition_cn, ' :: ') AS definition_cn
            FROM offline_senses os
            WHERE os.vocabulary_id IN (SELECT vid FROM TopWords)
              AND os.dictionary_id = (
                  SELECT os2.dictionary_id
                  FROM offline_senses os2
                  WHERE os2.vocabulary_id = os.vocabulary_id
                    AND os2.dictionary_id IN ('eeyvu')
                  LIMIT 1
              )
            GROUP BY os.vocabulary_id
        )
        SELECT
            t.vid AS vocabulary_id,
            t.word AS word,
            t.search_key AS search_key,
            t.weight AS weight,
            bs.pos AS pos,
            bs.definition_cn AS definition,
            bs.dict_source AS dictionary_id,
            t.final_score AS final_score
        FROM TopWords t
        LEFT JOIN BestSenses bs ON t.vid = bs.vocabulary_id
        ORDER BY t.final_score DESC, LENGTH(t.search_key) ASC, t.weight ASC
    """
    if LOCAL_BACKEND.engine == 'postgresql':
        sql = sql.replace('        TopWords AS (\n            SELECT word, vid, search_key, weight, MAX(calc_score) AS final_score\n            FROM HitScores\n            GROUP BY word\n            ORDER BY final_score DESC, LENGTH(search_key) ASC, weight ASC\n            LIMIT 50\n        ),\n', '        TopWords AS (\n            SELECT word, vid, search_key, weight, final_score\n            FROM (\n                SELECT DISTINCT ON (word)\n                    word, vid, search_key, weight, calc_score AS final_score\n                FROM HitScores\n                ORDER BY word, calc_score DESC, LENGTH(search_key) ASC, weight ASC\n            ) picked\n            ORDER BY final_score DESC, LENGTH(search_key) ASC, weight ASC\n            LIMIT 50\n        ),\n')
        sql = sql.replace('INSTR(final_res.search_key, ?) > 0', 'POSITION(? IN final_res.search_key) > 0')
        sql = sql.replace('INSTR(final_res.search_key, ?)', 'POSITION(? IN final_res.search_key) > 0')
        sql = sql.replace('CAST(MAX(final_res.weight, 0.1) AS REAL)', 'CAST(GREATEST(final_res.weight, 0.1) AS DOUBLE PRECISION)')
        sql = sql.replace("GROUP_CONCAT(os.pos, ', ')", "STRING_AGG(os.pos, ', ')")
        sql = sql.replace("GROUP_CONCAT(os.definition_cn, ' :: ')", "STRING_AGG(os.definition_cn, ' :: ')")
    params = [query, key, key, key, prefix, *tuple(variants), prefix]
    rows = [dict(row) for row in con.execute(sql, params)]
    con.close()
    results = []
    for row in rows:
        search_key = row.get('search_key') or normalize_local_search_key(row['word'])
        results.append({
            'word': row['word'],
            'vocabularyId': row['vocabulary_id'],
            'searchKey': search_key,
            'weight': row.get('weight') or 0,
            'pos': row.get('pos') or '',
            'definition': row.get('definition') or '',
            'dictionaryId': row.get('dictionary_id') or '',
            'finalScore': row.get('final_score') or 0,
            'distance': levenshtein_distance(key, search_key),
        })
    return results

def lookup_local_vocab(vocabulary_id: str):
    if not vocabulary_id:
        return None
    con = local_offline_connection()
    if con is None:
        return None
    cur = con.cursor()
    vocab = cur.execute(
        "SELECT vocabulary_id, word, pos FROM offline_vocabs WHERE vocabulary_id=? LIMIT 1",
        (vocabulary_id,),
    ).fetchone()
    if not vocab:
        con.close()
        return None
    senses = [dict(row) for row in cur.execute(
        "SELECT definition_cn, pos, dictionary_id FROM offline_senses "
        "WHERE vocabulary_id=? ORDER BY CASE WHEN dictionary_id='eeyvu' THEN 0 ELSE 1 END LIMIT 8",
        (vocabulary_id,),
    )]
    con.close()
    return {
        'vocabularyId': vocab['vocabulary_id'],
        'word': vocab['word'],
        'pos': vocab['pos'],
        'senses': senses,
        'source': 'postgresql:offline_vocabs' if LOCAL_BACKEND.engine == 'postgresql' else 'offline_vocabs_20260708.db',
    }


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET,POST,PUT,OPTIONS')
        path = urllib.parse.urlparse(self.path).path.lower()
        if path == '/api-health' or path in {'', '/'} or path.endswith(('.html', '.js', '.css', '.json')) or path.startswith(('/shanbay-api/', '/baydn-api/', '/sse-api/')):
            self.send_header('Cache-Control', 'no-store, max-age=0')
            self.send_header('Pragma', 'no-cache')
            self.send_header('Expires', '0')
        if path.endswith('.html'):
            # Upstream authentication is stored only in .local/shanbay-session.json.
            # Expire old same-origin cookies so restored tabs cannot re-use them.
            self.send_header('Set-Cookie', 'auth_token=; Max-Age=0; Path=/; SameSite=Lax')
            self.send_header('Set-Cookie', 'csrftoken=; Max-Age=0; Path=/; SameSite=Lax')
        super().end_headers()

    def serve_local_media(self, path):
        relative = urllib.parse.unquote(path[len('/local-media/'):])
        target = (MEDIA_ROOT / relative).resolve()
        root = MEDIA_ROOT.resolve()
        if root not in target.parents or not target.is_file():
            return False
        content = target.read_bytes()
        content_type = mimetypes.guess_type(str(target))[0] or 'application/octet-stream'
        self.send_response(200)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(content)))
        self.send_header('Cache-Control', 'public, max-age=31536000, immutable')
        self.end_headers()
        self.wfile.write(content)
        return True

    def serve_words_table_page(self, parsed):
        if parsed.path.rstrip('/') != '/shanbay-web/words/app/words-table':
            return False
        target = ROOT / 'shanbay-web' / 'words' / 'app' / 'words-table' / 'index.html'
        if not target.is_file():
            return False
        content = rewrite_shanbay_webview_html(target.read_bytes(), self.request_origin())
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(content)))
        self.send_header('Cache-Control', 'no-store, max-age=0')
        self.end_headers()
        self.wfile.write(content)
        return True

    def handle_local_api(self, parsed, prefix='/shanbay-api'):
        if not LOCAL_BACKEND.enabled:
            return False
        length = int(self.headers.get('Content-Length', '0') or 0)
        body = self.rfile.read(length) if length else None
        path = parsed.path[len(prefix):]
        result = LOCAL_BACKEND.handle(self.command, path, parsed.query, body)
        if result is None:
            if os.environ.get('SHANBEI_LOCAL_ALLOW_UPSTREAM', '0') == '1':
                return False
            result = LocalResponse(404, {'error': 'local endpoint not implemented', 'path': path})
        payload = json.dumps(result.payload, ensure_ascii=False).encode('utf-8') if result.payload is not None else b''
        self.send_response(result.status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(payload)))
        self.end_headers()
        if payload:
            self.wfile.write(payload)
        return True

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == '/':
            target = '/spa/' + (f'?{parsed.query}' if parsed.query else '')
            self.send_response(302)
            self.send_header('Location', target)
            self.send_header('Cache-Control', 'no-store, max-age=0')
            self.send_header('Content-Length', '0')
            self.end_headers()
            return
        removed_target = REMOVED_FEATURE_REDIRECTS.get(parsed.path)
        if removed_target is not None:
            target = removed_target + (f'?{parsed.query}' if parsed.query else '')
            self.send_response(302)
            self.send_header('Location', target)
            self.send_header('Cache-Control', 'no-store, max-age=0')
            self.send_header('Content-Length', '0')
            self.end_headers()
            return
        legacy_target = LEGACY_HTML_REDIRECTS.get(parsed.path)
        if legacy_target is not None:
            target = '/spa' + ('' if legacy_target == '/' else legacy_target)
            if parsed.query:
                target += '?' + parsed.query
            self.send_response(302)
            self.send_header('Location', target)
            self.send_header('Cache-Control', 'no-store, max-age=0')
            self.send_header('Content-Length', '0')
            self.end_headers()
            return
        if parsed.path.startswith('/shanbay-api/') and self.handle_local_api(parsed):
            return
        if parsed.path.startswith('/baydn-api/') and self.handle_local_api(parsed, '/baydn-api'):
            return
        if parsed.path.startswith('/local-media/') and self.serve_local_media(parsed.path):
            return
        if self.serve_vocab_quiz_page(parsed):
            return
        if self.serve_word_table_dictation_page(parsed):
            return
        if parsed.path.startswith('/shanbay-web/'):
            if self.serve_words_table_page(parsed):
                return
            if self.serve_cached_exam_page(parsed):
                return
            if LOCAL_BACKEND.enabled:
                self.send_error(404)
                return
            self.proxy_shanbay_web(parsed)
            return
        if self.is_apiv3_webview_page(parsed.path):
            if LOCAL_BACKEND.enabled:
                self.send_error(404)
                return
            self.proxy_shanbay_web(parsed, parsed.path)
            return
        if is_webview_api_path(parsed.path) or self.is_apiv3_local_api_request(parsed.path):
            if LOCAL_BACKEND.enabled and self.handle_local_api(parsed, ''):
                return
            if LOCAL_BACKEND.enabled:
                self.send_error(404)
                return
            self.proxy(parsed, CANONICAL_HOST, prefix='/')
            return
        if parsed.path == '/local-exam-vocab-key':
            unique_key = urllib.parse.parse_qs(parsed.query).get('unique_key', [''])[0]
            payload = json.dumps({'exists': bool(LOCAL_BACKEND.enabled and LOCAL_BACKEND.exam_vocab_key_exists(unique_key))}).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        if parsed.path == '/local-search':
            query = urllib.parse.parse_qs(parsed.query).get('q', [''])[0]
            payload = json.dumps({'query': query, 'results': search_local(query)}, ensure_ascii=False).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        if parsed.path == '/local-suggest':
            query = urllib.parse.parse_qs(parsed.query).get('q', [''])[0]
            payload = json.dumps({'query': query, 'results': suggest_local(query)}, ensure_ascii=False).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        if parsed.path == '/cdn-proxy':
            target = urllib.parse.parse_qs(parsed.query).get('url', [''])[0]
            target_url = urllib.parse.urlparse(target)
            if target_url.scheme != 'https' or not target_url.hostname or not (target_url.hostname == 'baydn.com' or target_url.hostname.endswith('.baydn.com')):
                self.send_error(400, 'Unsupported CDN host')
                return
            try:
                response = requests.get(
                    target,
                    headers={
                        'User-Agent': 'bayAgent/1.1 Android/7.1.2 com.shanbay.sentence/6.4.904 shanbay-channel/0 samsung/SM-G988N frontend/4.8 api/2.2 device/Mobile webview',
                        'Referer': 'https://web.shanbay.com/',
                    },
                    timeout=30,
                )
                self.send_response(response.status_code)
                self.send_header('Content-Type', response.headers.get('content-type', 'application/json'))
                self.send_header('Content-Length', str(len(response.content)))
                self.end_headers()
                self.wfile.write(response.content)
            except Exception as exc:
                payload = json.dumps({'error': str(exc)}, ensure_ascii=False).encode('utf-8')
                self.send_response(502)
                self.send_header('Content-Type', 'application/json; charset=utf-8')
                self.send_header('Content-Length', str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)
            return
        if parsed.path == '/network-detect':
            domain = urllib.parse.parse_qs(parsed.query).get('domain', [''])[0].lower()
            allowed = {'apiv3.shanbay.com', 'web.shanbay.com', 'assets.baydn.com', 'media-image1.baydn.com', 'txc.qq.com', 'baidu.com'}
            if domain not in allowed:
                self.send_error(400, 'Unsupported detect domain')
                return
            started = __import__('time').perf_counter()
            try:
                response = requests.get(f'https://{domain}/', timeout=6, allow_redirects=False)
                payload = json.dumps({'domain': domain, 'ok': response.status_code < 500, 'status': response.status_code, 'elapsedMs': round((__import__('time').perf_counter() - started) * 1000)}).encode('utf-8')
            except Exception as exc:
                payload = json.dumps({'domain': domain, 'ok': False, 'error': type(exc).__name__, 'elapsedMs': round((__import__('time').perf_counter() - started) * 1000)}).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        if parsed.path == '/local-vocab':
            vocabulary_id = urllib.parse.parse_qs(parsed.query).get('vocabulary_id', [''])[0]
            result = lookup_local_vocab(vocabulary_id)
            payload = json.dumps(result, ensure_ascii=False).encode('utf-8')
            self.send_response(200 if result else 404)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        if parsed.path == '/host-session':
            self.handle_host_session()
            return
        if parsed.path == '/api-health':
            if LOCAL_BACKEND.enabled:
                local_status = LOCAL_BACKEND.status()
                payload = json.dumps({
                    **local_status,
                    'searchDb': DB.exists(),
                    'session': True,
                    'sessionValid': True,
                    'sessionStatus': 200,
                }, ensure_ascii=False).encode('utf-8')
            else:
                status = probe_session_status()
                payload = json.dumps({
                    'ok': True,
                    'searchDb': DB.exists(),
                    'session': SESSION_FILE.exists(),
                    'sessionValid': status == 200,
                    'sessionStatus': status,
                }).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        if parsed.path.startswith('/shanbay-api/'):
            self.proxy(parsed, CANONICAL_HOST)
            return
        if parsed.path.startswith('/baydn-api/'):
            self.proxy(parsed, BAYDN_HOST)
            return
        if parsed.path.startswith('/sse-api/'):
            if LOCAL_BACKEND.enabled:
                payload = json.dumps({'error': 'dynamic AI generation is unavailable in offline mode'}, ensure_ascii=False).encode('utf-8')
                self.send_response(503)
                self.send_header('Content-Type', 'application/json; charset=utf-8')
                self.send_header('Content-Length', str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)
                return
            self.proxy_sse(parsed)
            return
        if parsed.path == '/spa' or parsed.path.startswith('/spa/'):
            if self.serve_spa(parsed):
                return
        super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == '/draft-sync':
            self.handle_draft_sync()
            return
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == '/host-login':
            self.handle_host_login()
            return
        if parsed.path == '/host-logout':
            self.handle_host_logout()
            return
        self.handle_proxy_method()

    def handle_draft_sync(self):
        length = int(self.headers.get('Content-Length', '0') or 0)
        if length <= 0 or length > 12 * 1024 * 1024:
            self.send_error(400, 'Invalid draft sync body size')
            return
        try:
            payload = json.loads(self.rfile.read(length).decode('utf-8'))
            key = str(payload.get('key') or '').strip()
            document = str(payload.get('document') or '')
            encoded_image = str(payload.get('imageBase64') or '')
            if not key or not document or not encoded_image:
                raise ValueError('key, document and imageBase64 are required')
            if encoded_image.startswith('data:'):
                encoded_image = encoded_image.split(',', 1)[1]
            image = base64.b64decode(encoded_image, validate=True)
            if not image.startswith(b'\x89PNG\r\n\x1a\n'):
                raise ValueError('draft image must be PNG')
            uploaded_url, cloud_payload = request_draft_cloud_sync(key, document, image)
            response_payload = json.dumps({
                'success': True,
                'uploadedUrl': uploaded_url,
                'cloud': cloud_payload,
            }, ensure_ascii=False).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(response_payload)))
            self.end_headers()
            self.wfile.write(response_payload)
        except Exception as exc:
            response_payload = json.dumps({'success': False, 'error': str(exc)}, ensure_ascii=False).encode('utf-8')
            self.send_response(502)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(response_payload)))
            self.end_headers()
            self.wfile.write(response_payload)
    def _read_json(self) -> Any:
        length = int(self.headers.get('Content-Length', '0') or 0)
        raw = self.rfile.read(length) if length else b''
        return json.loads(raw.decode('utf-8')) if raw else {}

    def _send_json(self, status: int, payload: Any, headers: dict[str, str] | list[tuple[str, str]] | None = None) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        header_items = headers.items() if isinstance(headers, dict) else (headers or [])
        for key, value in header_items:
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(body)

    def _session_token(self) -> str:
        cookie = SimpleCookie()
        try:
            cookie.load(self.headers.get('Cookie', ''))
        except Exception:
            return ''
        morsel = cookie.get('shanbei_local_session')
        return morsel.value if morsel else ''

    def _auth_cookie_headers(self, token: str, csrf_token: str, max_age: int = 30 * 24 * 60 * 60) -> list[tuple[str, str]]:
        return [
            ('Set-Cookie', f'shanbei_local_session={token}; Max-Age={max_age}; Path=/; HttpOnly; SameSite=Lax'),
            ('Set-Cookie', f'shanbei_local_csrf={csrf_token}; Max-Age={max_age}; Path=/; SameSite=Lax'),
        ]

    @staticmethod
    def _expired_auth_cookie_headers() -> list[tuple[str, str]]:
        return [
            ('Set-Cookie', 'shanbei_local_session=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax'),
            ('Set-Cookie', 'shanbei_local_csrf=; Max-Age=0; Path=/; SameSite=Lax'),
        ]

    def handle_host_session(self):
        if not LOCAL_BACKEND.enabled:
            self.send_error(404)
            return
        session = LOCAL_BACKEND.local_session_payload(self._session_token())
        if not session:
            self._send_json(401, {'authenticated': False, 'message': '\u672a\u767b\u5f55'})
            return
        self._send_json(200, session)

    def handle_local_login(self):
        try:
            credentials = self._read_json()
            result = LOCAL_BACKEND.login_local(credentials)
            body = dict(result['session'])
            self._send_json(200, body, self._auth_cookie_headers(result['token'], result['csrf_token']))
        except LocalApiError as exc:
            self._send_json(exc.status, {'authenticated': False, 'message': str(exc)})
        except Exception:
            self._send_json(400, {'authenticated': False, 'message': '\u767b\u5f55\u5931\u8d25'})

    def handle_local_logout(self):
        LOCAL_BACKEND.revoke_local_session(self._session_token())
        self._send_json(200, {'success': True}, self._expired_auth_cookie_headers())

    def handle_local_password(self):
        session = LOCAL_BACKEND.local_session_payload(self._session_token())
        if not session:
            self._send_json(401, {'message': '\u4f1a\u8bdd\u5df2\u8fc7\u671f'})
            return
        csrf_header = self.headers.get('X-CSRF-Token', '') or self.headers.get('X-CSRFToken', '')
        if not csrf_header or csrf_header != session.get('csrf_token'):
            self._send_json(403, {'message': 'CSRF \u6821\u9a8c\u5931\u8d25'})
            return
        try:
            result = LOCAL_BACKEND.change_local_password(self._session_token(), self._read_json())
            self._send_json(200, result)
        except LocalApiError as exc:
            self._send_json(exc.status, {'message': str(exc)})

    def handle_host_logout(self):
        if LOCAL_BACKEND.enabled:
            self.handle_local_logout()
            return
        headers = clean_headers(load_session_headers())
        remote_status = None
        if headers:
            try:
                response = requests.post(
                    f'https://{CANONICAL_HOST}/bayuser/logout',
                    headers=headers,
                    timeout=20,
                    allow_redirects=True,
                )
                remote_status = response.status_code
            except Exception:
                remote_status = None
        try:
            SESSION_FILE.unlink(missing_ok=True)
        except Exception:
            pass
        payload = json.dumps({'success': True, 'remoteStatus': remote_status}, ensure_ascii=False).encode('utf-8')
        self.send_response(200)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def handle_host_login(self):
        if LOCAL_BACKEND.enabled:
            self.handle_local_login()
            return
        length = int(self.headers.get('Content-Length', '0') or 0)
        raw = self.rfile.read(length) if length else b''
        try:
            credentials = json.loads(raw.decode('utf-8')) if raw else {}
        except Exception:
            self.send_error(400, 'Invalid JSON')
            return
        if not credentials.get('account') or not credentials.get('password'):
            self.send_error(400, 'Missing credentials')
            return
        mobile_ua = 'bayAgent/1.1 Android/7.1.2 com.shanbay.sentence/6.4.904 shanbay-channel/0 samsung/SM-G988N frontend/4.8 api/2.2 device/Mobile webview'
        headers = {
            'accept': 'application/json',
            'content-type': 'application/json; charset=UTF-8',
            'user-agent': mobile_ua,
            'x-requested-with': 'com.shanbay.sentence',
            'x-api-version': '2.2',
            'origin': 'https://web.shanbay.com',
            'referer': 'https://web.shanbay.com/',
        }
        try:
            session = requests.Session()
            response = session.post(
                f'https://{CANONICAL_HOST}/bayuser/login',
                json={
                    'account': credentials['account'],
                    'password': credentials['password'],
                    **({'code_2fa': credentials['code_2fa']} if credentials.get('code_2fa') else {}),
                },
                headers=headers,
                timeout=30,
                allow_redirects=True,
            )
            try:
                upstream = response.json()
            except Exception:
                upstream = {}
            auth_cookie = next((cookie for cookie in session.cookies if cookie.name == 'auth_token'), None)
            if response.status_code == 200 and auth_cookie and auth_cookie.value:
                cookie_header = '; '.join(f'{cookie.name}={cookie.value}' for cookie in session.cookies)
                session_headers = {
                    'user-agent': mobile_ua,
                    'x-requested-with': 'com.shanbay.sentence',
                    'x-api-version': '2.2',
                    'referer': 'https://web.shanbay.com/',
                }
                if cookie_header:
                    session_headers['cookie'] = cookie_header
                for cookie in session.cookies:
                    if cookie.name.lower() in {'csrftoken', 'csrf_token', 'xsrf-token', '_csrf_token'}:
                        session_headers['x-csrftoken'] = cookie.value
                        break
                save_session_headers(session_headers, source='host-password-login')
                payload = json.dumps({'success': True}, ensure_ascii=False).encode('utf-8')
            else:
                payload = json.dumps({
                    'success': False,
                    'status': response.status_code,
                    'msg': upstream.get('msg') or upstream.get('message') or 'Login did not return an auth cookie',
                    'verify_required': bool(upstream.get('verify_result') or upstream.get('verify_code')),
                }, ensure_ascii=False).encode('utf-8')
            self.send_response(response.status_code)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
        except Exception as exc:
            payload = json.dumps({'success': False, 'msg': type(exc).__name__}, ensure_ascii=False).encode('utf-8')
            self.send_response(502)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

    def do_PUT(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == '/host-password' and LOCAL_BACKEND.enabled:
            self.handle_local_password()
            return
        self.handle_proxy_method()

    def do_DELETE(self):
        self.handle_proxy_method()

    def request_origin(self):
        forwarded_host = self.headers.get('X-Forwarded-Host', '').split(',', 1)[0].strip()
        host = forwarded_host or self.headers.get('Host') or f'127.0.0.1:{self.server.server_port}'
        forwarded_proto = self.headers.get('X-Forwarded-Proto', '').split(',', 1)[0].strip().lower()
        scheme = forwarded_proto if forwarded_proto in {'http', 'https'} else 'http'
        return f'{scheme}://{host}'

    def serve_spa(self, parsed):
        spa_root = ROOT / 'spa-dist'
        index = spa_root / 'index.html'
        if not index.is_file():
            self.send_error(503, 'SPA build not found')
            return True
        if parsed.path in {'/spa', '/spa/'}:
            target = index
        else:
            relative = parsed.path[len('/spa/'):]
            target = (spa_root / relative).resolve()
            try:
                target.relative_to(spa_root.resolve())
            except ValueError:
                self.send_error(400)
                return True
            if not target.is_file():
                if Path(relative).suffix:
                    self.send_error(404)
                    return True
                target = index
        content = target.read_bytes()
        content_type = mimetypes.guess_type(str(target))[0] or 'application/octet-stream'
        if target.suffix == '.html':
            content_type = 'text/html; charset=utf-8'
        elif target.suffix in {'.js', '.mjs'}:
            content_type = 'text/javascript; charset=utf-8'
        elif target.suffix == '.css':
            content_type = 'text/css; charset=utf-8'
        elif target.suffix == '.json':
            content_type = 'application/json; charset=utf-8'
        self.send_response(200)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(content)))
        if parsed.path == '/spa/sw.js':
            self.send_header('Service-Worker-Allowed', '/')
        if target.suffix == '.html':
            self.send_header('Cache-Control', 'no-store, max-age=0')
        elif '/assets/' in parsed.path:
            self.send_header('Cache-Control', 'public, max-age=31536000, immutable')
        self.end_headers()
        self.wfile.write(content)
        return True

    def serve_word_table_dictation_page(self, parsed):
        if not LOCAL_BACKEND.enabled:
            return False
        if parsed.path.rstrip('/') not in {'/shanbay-web/word-next/word-table.dictation', '/word-next/word-table.dictation'}:
            return False
        page = ROOT / 'shanbay-web' / 'word-next' / 'word-table.dictation' / 'index.html'
        if not page.is_file():
            return False
        content = rewrite_shanbay_webview_html(page.read_bytes(), self.request_origin())
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Cache-Control', 'no-store, max-age=0')
        self.send_header('Content-Length', str(len(content)))
        self.end_headers()
        self.wfile.write(content)
        return True

    def serve_vocab_quiz_page(self, parsed):
        if not LOCAL_BACKEND.enabled:
            return False
        redirect_sources = {
            '/shanbay-web/words/app/vocab-quiz',
            '/words/app/vocab-quiz',
        }
        if parsed.path in redirect_sources:
            query = urllib.parse.parse_qs(parsed.query)
            query.setdefault('shanbay_immersive_mode', ['true'])
            self.send_response(302)
            self.send_header('Location', '/word-next/vocab-quiz/intro?' + urllib.parse.urlencode(query, doseq=True))
            self.send_header('Content-Length', '0')
            self.end_headers()
            return True
        page_map = {
            '/word-next/vocab-quiz/intro': ROOT / 'shanbay-web' / 'word-next' / 'vocab-quiz' / 'intro.html',
            '/shanbay-web/word-next/vocab-quiz/intro': ROOT / 'shanbay-web' / 'word-next' / 'vocab-quiz' / 'intro.html',
            '/word-next/vocab-quiz': ROOT / 'shanbay-web' / 'word-next' / 'vocab-quiz' / 'index.html',
            '/shanbay-web/word-next/vocab-quiz': ROOT / 'shanbay-web' / 'word-next' / 'vocab-quiz' / 'index.html',
        }
        page = page_map.get(parsed.path)
        if not page or not page.is_file():
            return False
        content = rewrite_shanbay_webview_html(page.read_bytes(), self.request_origin())
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Cache-Control', 'no-store, max-age=0')
        self.send_header('Content-Length', str(len(content)))
        self.end_headers()
        self.wfile.write(content)
        return True

    def serve_cached_exam_page(self, parsed):
        if not LOCAL_BACKEND.enabled:
            return False
        request_origin = self.request_origin()
        match = re.fullmatch(
            r'/shanbay-web/postgraduate/camp/partner/exam-article-v2/([^/]+)',
            parsed.path,
        )
        if not match:
            return False
        page = LOCAL_ROOT / 'exam' / 'web' / 'pages' / f'{match.group(1)}.html'
        if not page.is_file() or page.stat().st_size == 0:
            return False
        content = page.read_bytes()
        content = rewrite_shanbay_webview_html(content, request_origin)
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Cache-Control', 'no-store, max-age=0')
        self.send_header('Content-Length', str(len(content)))
        self.end_headers()
        self.wfile.write(content)
        return True

    def proxy_shanbay_web(self, parsed, remote_path=None):
        if remote_path is None:
            remote_path = parsed.path[len('/shanbay-web/'):]
        url = f'https://{WEB_HOST}/{remote_path.lstrip("/")}'
        if parsed.query:
            url += '?' + parsed.query
        browser_headers = clean_headers({key.lower(): value for key, value in self.headers.items()})
        for key in list(browser_headers):
            if key in {'cookie', 'authorization', 'origin'} or key.startswith(('x-csrf', 'x-xsrf', 'x-auth')):
                browser_headers.pop(key, None)
        headers = dict(browser_headers)
        for key, value in load_session_headers().items():
            headers[key.lower()] = value
        headers['user-agent'] = WEBVIEW_NATIVE_UA
        headers['referer'] = 'https://web.shanbay.com/'
        headers.setdefault('accept-encoding', 'identity')
        try:
            response = upstream_session().get(
                url,
                headers=headers,
                timeout=30,
                allow_redirects=False,
            )
            persist_response_cookies(response)
            content = response.content
            content_type = response.headers.get('content-type', '')
            if response.is_redirect and response.headers.get('location'):
                location = urllib.parse.urljoin(url, response.headers['location'])
                parsed_location = urllib.parse.urlparse(location)
                if parsed_location.hostname == WEB_HOST:
                    local_location = '/shanbay-web' + parsed_location.path
                    if parsed_location.query:
                        local_location += '?' + parsed_location.query
                    response.headers['location'] = local_location
            elif 'text/html' in content_type.lower():
                content = rewrite_shanbay_webview_html(content, self.request_origin())
            self.send_response(response.status_code)
            for key, value in response.headers.items():
                if key.lower() in {'content-length', 'transfer-encoding', 'connection', 'content-encoding', 'set-cookie'}:
                    continue
                self.send_header(key, value)
            self.send_header('Cache-Control', 'no-store, max-age=0')
            self.send_header('Content-Length', str(len(content)))
            self.end_headers()
            self.wfile.write(content)
        except Exception as exc:
            payload = json.dumps({'error': str(exc)}, ensure_ascii=False).encode('utf-8')
            self.send_response(502)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

    def is_apiv3_webview_page(self, path):
        return path.startswith(('/word-next/', '/words/app/'))

    def is_apiv3_local_api_request(self, path):
        if path in {'', '/'}:
            return False
        # Host-agnostic local routing must not swallow normal static files now
        # that the WebView no longer uses apiv3.localhost.
        if path.lower().endswith((
            '.html', '.htm', '.js', '.mjs', '.css', '.json', '.map',
            '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.ico',
            '.ttf', '.otf', '.woff', '.woff2', '.mp3', '.aac', '.m4a',
            '.mp4', '.webm', '.wav', '.ogg', '.flac', '.wasm', '.txt',
            '.webmanifest', '.md',
        )):
            return False
        local_paths = (
            '/api-health', '/local-search', '/local-suggest', '/local-exam-vocab-key', '/cdn-proxy', '/network-detect',
            '/local-vocab', '/host-login', '/host-logout', '/host-session', '/host-password', '/shanbay-web/',
            '/local-data/', '/apk-resources/', '/assets/', '/webview-assets/', '/audio-cache/', '/spa', '/spa/',
        )
        return not path.startswith(local_paths)

    def handle_proxy_method(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path.startswith('/shanbay-api/') and self.handle_local_api(parsed):
            return
        if parsed.path.startswith('/baydn-api/') and self.handle_local_api(parsed, '/baydn-api'):
            return
        if is_webview_api_path(parsed.path) or self.is_apiv3_local_api_request(parsed.path):
            if LOCAL_BACKEND.enabled and self.handle_local_api(parsed, ''):
                return
            if LOCAL_BACKEND.enabled:
                self.send_error(404)
                return
            self.proxy(parsed, CANONICAL_HOST, prefix='/')
            return
        if parsed.path.startswith('/shanbay-api/'):
            self.proxy(parsed, CANONICAL_HOST)
            return
        if parsed.path.startswith('/baydn-api/'):
            self.proxy(parsed, BAYDN_HOST)
            return
        if parsed.path.startswith('/sse-api/'):
            if LOCAL_BACKEND.enabled:
                payload = json.dumps({'error': 'dynamic AI generation is unavailable in offline mode'}, ensure_ascii=False).encode('utf-8')
                self.send_response(503)
                self.send_header('Content-Type', 'application/json; charset=utf-8')
                self.send_header('Content-Length', str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)
                return
            self.proxy_sse(parsed)
            return
        self.send_error(404)

    def proxy(self, parsed, host, prefix=None):
        if prefix is None:
            prefix = '/shanbay-api/' if host == CANONICAL_HOST else '/baydn-api/'
        remote_path = parsed.path[1:] if prefix == '/' else parsed.path[len(prefix):]
        url = f'https://{host}/{remote_path}'
        if parsed.query:
            url += '?' + parsed.query
        browser_headers = clean_headers({key.lower(): value for key, value in self.headers.items()})
        # The saved session is authoritative. Browser cookies and auth headers belong
        # to the local origin and must never override the upstream Shanbay login state.
        for key in list(browser_headers):
            if key in {'cookie', 'authorization', 'origin'} or key.startswith(('x-csrf', 'x-xsrf', 'x-auth')):
                browser_headers.pop(key, None)

        def upstream_headers():
            merged = dict(browser_headers)
            session_headers = load_session_headers()
            if prefix == '/':
                for key in ('cookie', 'authorization', 'x-csrftoken', 'x-xsrf-token'):
                    if session_headers.get(key):
                        merged[key] = session_headers[key]
                merged['user-agent'] = WEBVIEW_NATIVE_UA
                merged['referer'] = 'https://web.shanbay.com/'
                merged.pop('x-requested-with', None)
                merged.pop('x-api-version', None)
                if self.command not in {'GET', 'HEAD', 'OPTIONS'}:
                    merged['origin'] = 'https://web.shanbay.com'
            else:
                for key, value in session_headers.items():
                    merged[key.lower()] = value
            merged.setdefault('accept-encoding', 'identity')
            return merged

        length = int(self.headers.get('Content-Length', '0') or 0)
        body = self.rfile.read(length) if length else None
        try:
            session = upstream_session()
            response = session.request(
                self.command,
                url,
                headers=upstream_headers(),
                data=body,
                timeout=30,
                allow_redirects=True,
            )
            persist_response_cookies(response)
            if response.status_code == 401 and self.command in {'GET', 'HEAD', 'OPTIONS'}:
                # Another local tab or the session capture tool may have refreshed the
                # saved auth token. Reload it and retry one idempotent request.
                if probe_session_status() == 200:
                    response = session.request(
                        self.command,
                        url,
                        headers=upstream_headers(),
                        data=body,
                        timeout=30,
                        allow_redirects=True,
                    )
                    persist_response_cookies(response)
            content = response.content
            content_type = response.headers.get('content-type', '')
            if response.ok and host == CANONICAL_HOST and 'json' in content_type.lower():
                try:
                    localized = localize_runtime_asset_urls(response.json())
                    content = json.dumps(localized, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
                except Exception:
                    pass
            self.send_response(response.status_code)
            for key, value in response.headers.items():
                if key.lower() in {'content-length', 'transfer-encoding', 'connection', 'content-encoding', 'set-cookie'}:
                    continue
                self.send_header(key, value)
            self.send_header('Content-Length', str(len(content)))
            self.end_headers()
            self.wfile.write(content)
        except Exception as exc:
            payload = json.dumps({'error': str(exc)}, ensure_ascii=False).encode('utf-8')
            self.send_response(502)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)


    def proxy_sse(self, parsed):
        remote_path = parsed.path[len('/sse-api/'):]
        url = f'https://{SSE_HOST}/{remote_path}'
        if parsed.query:
            url += '?' + parsed.query
        browser_headers = clean_headers({key.lower(): value for key, value in self.headers.items()})
        for key in list(browser_headers):
            if key in {'cookie', 'authorization', 'origin'} or key.startswith(('x-csrf', 'x-xsrf', 'x-auth')):
                browser_headers.pop(key, None)
        headers = dict(browser_headers)
        for key, value in load_session_headers().items():
            headers[key.lower()] = value
        headers.setdefault('accept', 'text/event-stream')
        headers.setdefault('accept-encoding', 'identity')
        length = int(self.headers.get('Content-Length', '0') or 0)
        body = self.rfile.read(length) if length else None
        try:
            response = requests.request(
                self.command,
                url,
                headers=headers,
                data=body,
                timeout=(10, 120),
                allow_redirects=True,
                stream=True,
            )
            persist_response_cookies(response)
            self.send_response(response.status_code)
            for key, value in response.headers.items():
                if key.lower() in {'content-length', 'transfer-encoding', 'connection', 'content-encoding', 'set-cookie'}:
                    continue
                self.send_header(key, value)
            self.send_header('Connection', 'close')
            self.end_headers()
            self.close_connection = True
            for chunk in response.iter_content(chunk_size=64):
                if chunk:
                    self.wfile.write(chunk)
                    self.wfile.flush()
        except Exception as exc:
            payload = json.dumps({'error': str(exc)}, ensure_ascii=False).encode('utf-8')
            self.send_response(502)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)


class LocalHTTPServer(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True
    request_queue_size = 128


def detect_lan_address():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.connect(('1.1.1.1', 80))
            address = sock.getsockname()[0]
            return '' if address.startswith('127.') else address
    except OSError:
        return ''


def main():
    parser = argparse.ArgumentParser(description='Serve the Shanbay H5 port')
    parser.add_argument('--host', default=os.environ.get('SHANBEI_HOST') or os.environ.get('HOST') or '0.0.0.0')
    parser.add_argument('--port', type=int, default=int(os.environ.get('PORT', '4173')))
    args = parser.parse_args()
    port = args.port
    host = args.host
    if LOCAL_BACKEND.enabled:
        if LOCAL_BACKEND.engine == 'postgresql':
            LOCAL_BACKEND.ensure_schema()
            print(f'Local backend mode: {postgres_compat.safe_status()}', flush=True)
        else:
            init_database(LOCAL_BACKEND.db_path)
            print(f'Local backend mode: {LOCAL_BACKEND.db_path}', flush=True)
    print(f'Serving {ROOT} on http://127.0.0.1:{port}', flush=True)
    if host in {'0.0.0.0', '::', ''}:
        lan_address = detect_lan_address()
        if lan_address:
            print(f'LAN access: http://{lan_address}:{port}', flush=True)
    else:
        print(f'Bound address: http://{host}:{port}', flush=True)
    LocalHTTPServer((host, port), Handler).serve_forever()


if __name__ == '__main__':
    main()
