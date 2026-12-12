(() => {
  const u32 = (value) => value >>> 0;
  const mul = (a, b) => u32((((a & 0xffff0000) >>> 0) * b >>> 0) + ((a & 0xffff) * b >>> 0));
  const xor = (a, b) => u32(u32(a) ^ u32(b));
  const and = (a, b) => u32(u32(a) & u32(b));
  const shiftRight = (a, b) => u32(a) >>> b;
  const shiftLeft = (a, b) => u32(u32(a) << b);

  class Random {
    constructor() {
      this.status = [0, 0, 0, 0];
      this.mat1 = 0;
      this.mat2 = 0;
      this.tmat = 0;
    }
    seed(seed) {
      for (let index = 0; index < 4; index += 1) {
        this.status[index] = seed.length > index ? seed.charCodeAt(index) : 110;
      }
      this.mat1 = this.status[1];
      this.mat2 = this.status[2];
      this.tmat = this.status[3];
      this.init();
    }
    init() {
      for (let index = 0; index < 7; index += 1) {
        const target = (index + 1) & 3;
        const current = this.status[3 & index];
        const value = u32(index + 1 + mul(1812433253, xor(current, shiftRight(current, 30))));
        this.status[target] = xor(this.status[target], value);
      }
      if ((this.status[0] & 0x7fffffff) === 0 && this.status[1] === 0 && this.status[2] === 0 && this.status[3] === 0) {
        this.status = [66, 65, 89, 83];
      }
      for (let index = 0; index < 8; index += 1) this.nextState();
    }
    nextState() {
      let t;
      let r = this.status[3];
      t = xor(and(this.status[0], 2147483647), xor(this.status[1], this.status[2]));
      t = xor(t, shiftLeft(t, 1));
      r = xor(r, xor(shiftRight(r, 1), t));
      this.status[0] = this.status[1];
      this.status[1] = this.status[2];
      this.status[2] = xor(t, shiftLeft(r, 10));
      this.status[3] = r;
      this.status[1] = xor(this.status[1], and(-and(r, 1), this.mat1));
      this.status[2] = xor(this.status[2], and(-and(r, 1), this.mat2));
    }
    generate(modulus) {
      this.nextState();
      let r = this.status[3];
      const value = xor(this.status[0], shiftRight(this.status[2], 8));
      r = xor(r, value);
      r = xor(and(-and(value, 1), this.tmat), r);
      return r % modulus;
    }
  }

  class Node {
    constructor() {
      this.char = '.';
      this.children = Object.create(null);
    }
  }

  const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const SYMBOLS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const LENGTHS = [1, 2, 2, 2, 2, 2];

  class Cipher {
    constructor() {
      this.random = new Random();
      this.head = new Node();
    }
    init(seed) {
      this.random.seed(seed);
      for (let index = 0; index < SYMBOLS.length; index += 1) {
        let node = this.head;
        const length = LENGTHS[Math.floor((index + 1) / 11)];
        for (let step = 0; step < length; step += 1) {
          let char;
          do {
            char = BASE32[this.random.generate(32)];
          } while (char in node.children && node.children[char].char !== '.');
          if (!(char in node.children)) node.children[char] = new Node();
          node = node.children[char];
        }
        node.char = SYMBOLS[index];
      }
    }
    decode(input) {
      let output = '';
      let index = 4;
      while (index < input.length) {
        if (input[index] === '=') {
          output += '=';
          index += 1;
          continue;
        }
        let node = this.head;
        while (input[index] in node.children) {
          node = node.children[input[index]];
          index += 1;
        }
        output += node.char;
      }
      return output;
    }
  }

  const symbolValue = (char) => {
    const code = char.charCodeAt(0);
    return code >= 65 ? code - 65 : code - 65 + 41;
  };

  function decode(value) {
    if (!value || value.length < 5) return null;
    const check = ((32 * symbolValue(value[0]) + symbolValue(value[1])) * symbolValue(value[2]) + symbolValue(value[3])) % 32;
    if (!(1 >= check)) return null;
    const cipher = new Cipher();
    cipher.init(value.slice(0, 4));
    const base64 = cipher.decode(value);
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder('utf-8').decode(bytes);
  }

  function decodeJSON(value) {
    const text = decode(value);
    return text ? JSON.parse(text) : null;
  }

  window.ShanbayDecode = { decode, decodeJSON };
})();
