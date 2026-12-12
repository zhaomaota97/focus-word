#!/usr/bin/env python3
from __future__ import annotations

import base64
import json
from pathlib import Path
from dataclasses import dataclass, field

ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
LENGTHS = (1, 2, 2, 2, 2, 2)


def u32(value: int) -> int:
    return value & 0xFFFFFFFF


def mul32(a: int, b: int) -> int:
    high = (a & 0xFFFF0000) * b
    low = (a & 0xFFFF) * b
    return u32(high + low)


class Random:
    def __init__(self) -> None:
        self.status = [0, 0, 0, 0]
        self.mat1 = 0
        self.mat2 = 0
        self.tmat = 0

    def seed(self, key: str) -> None:
        for index in range(4):
            self.status[index] = ord(key[index]) if len(key) > index else 110
        self.mat1, self.mat2, self.tmat = self.status[1], self.status[2], self.status[3]
        for index in range(7):
            slot = (index + 1) & 3
            value = (index + 1) + mul32(1812433253, self.status[index & 3] ^ (self.status[index & 3] >> 30))
            self.status[slot] = u32(self.status[slot] ^ u32(value))
        if not (self.status[0] & 0x7FFFFFFF) and not self.status[1] and not self.status[2] and not self.status[3]:
            self.status[:] = [66, 65, 89, 83]
        for _ in range(8):
            self.next_state()

    def next_state(self) -> None:
        e = self.status[3]
        t = u32((self.status[0] & 0x7FFFFFFF) ^ (self.status[1] ^ self.status[2]))
        t = u32(t ^ u32(t << 1))
        e = u32(e ^ (u32(e >> 1) ^ t))
        self.status[0], self.status[1], self.status[2], self.status[3] = (
            self.status[1], self.status[2], u32(t ^ u32(e << 10)), e,
        )
        mask = 0xFFFFFFFF if (e & 1) else 0
        self.status[1] = u32(self.status[1] ^ (mask & self.mat1))
        self.status[2] = u32(self.status[2] ^ (mask & self.mat2))

    def generate(self, limit: int) -> int:
        self.next_state()
        value = self.status[3]
        value ^= self.status[0] ^ (self.status[2] >> 8)
        value = u32(value)
        mask = 0xFFFFFFFF if (value & 1) else 0
        value = u32(value ^ (mask & self.tmat))
        return value % limit


@dataclass
class Node:
    char: str = '.'
    children: dict[str, 'Node'] = field(default_factory=dict)


class Substitution:
    def __init__(self, key: str) -> None:
        self.random = Random()
        self.mapping: dict[str, str] = {}
        self.root = Node()
        self.init(key)

    def init(self, key: str) -> None:
        self.random.seed(key)
        for index, char in enumerate(ALPHABET):
            self.add_symbol(char, LENGTHS[(index + 1) // 11])

    def add_symbol(self, char: str, length: int) -> None:
        node = self.root
        path = ''
        for _ in range(length):
            while True:
                symbol = BASE32[self.random.generate(32)]
                child = node.children.get(symbol)
                if child is not None and child.char != '.':
                    continue
                break
            path += symbol
            node = node.children.setdefault(symbol, Node())
        node.char = char
        self.mapping[char] = path

    def decode(self, encoded: str) -> str:
        if not encoded or not check_version(encoded[:4]):
            return ''
        output = []
        index = 4
        while index < len(encoded):
            if encoded[index] == '=':
                output.append('=')
                index += 1
                continue
            node = self.root
            while index < len(encoded) and encoded[index] in node.children:
                node = node.children[encoded[index]]
                index += 1
            output.append(node.char)
        return base64.b64decode(''.join(output)).decode('utf-8')


def f(char: str) -> int:
    value = ord(char)
    return value - 65 if value >= 65 else value - 65 + 41


def check_version(key: str) -> bool:
    if len(key) < 4:
        return False
    return 1 >= ((32 * f(key[0]) + f(key[1])) * f(key[2]) + f(key[3])) % 32


ENCODE_MAP = json.loads(Path(__file__).with_name('bay4-AAAA-map.json').read_text(encoding='utf-8'))


def encode(payload, key: str = 'AAAA') -> str:
    if key != 'AAAA' or not check_version(key):
        raise ValueError('unsupported bays4 key')
    raw = json.dumps(payload, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    encoded = base64.b64encode(raw).decode('ascii')
    return key + ''.join('=' if char == '=' else ENCODE_MAP[char] for char in encoded)


def decode(encoded: str) -> object:
    if not encoded:
        return None
    key = encoded[:4]
    substitution = Substitution(key)
    return json.loads(substitution.decode(encoded))


if __name__ == '__main__':
    sample = {'word': 'civilization', 'exam_frequency_times': 3}
    value = encode(sample)
    print(value)
    print(decode(value))
