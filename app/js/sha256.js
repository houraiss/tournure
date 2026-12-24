// SHA-256 that can be fed piece by piece, to check a 2.4 GB download without holding it in
// memory (the browser's crypto.subtle.digest needs all the bytes at once).
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);
const W = new Uint32Array(64);
const rotr = (x, n) => (x >>> n) | (x << (32 - n));

// One 64-byte block. A small function of its own: JavaScript engines optimise it far better
// than one big loop (about 2.5 times faster).
function block(st, view, off) {
  for (let i = 0; i < 16; i++, off += 4) W[i] = view.getUint32(off, false);
  for (let i = 16; i < 64; i++) {
    const a = W[i - 15];
    const b = W[i - 2];
    W[i] = ((rotr(b, 17) ^ rotr(b, 19) ^ (b >>> 10)) + W[i - 7] + (rotr(a, 7) ^ rotr(a, 18) ^ (a >>> 3)) + W[i - 16]) | 0;
  }
  let A = st[0] | 0; let B = st[1] | 0; let C = st[2] | 0; let D = st[3] | 0;
  let E = st[4] | 0; let F = st[5] | 0; let G = st[6] | 0; let H = st[7] | 0;
  for (let i = 0; i < 64; i++) {
    const t1 = (H + (rotr(E, 6) ^ rotr(E, 11) ^ rotr(E, 25)) + ((E & F) ^ (~E & G)) + K[i] + W[i]) | 0;
    const t2 = ((rotr(A, 2) ^ rotr(A, 13) ^ rotr(A, 22)) + ((A & B) ^ (A & C) ^ (B & C))) | 0;
    H = G; G = F; F = E; E = (D + t1) | 0;
    D = C; C = B; B = A; A = (t1 + t2) | 0;
  }
  st[0] += A; st[1] += B; st[2] += C; st[3] += D; st[4] += E; st[5] += F; st[6] += G; st[7] += H;
}

export class Sha256 {
  constructor() {
    this.st = new Uint32Array([
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ]);
    this.tail = new Uint8Array(64); // bytes waiting for a full 64-byte block
    this.tailView = new DataView(this.tail.buffer);
    this.tailLen = 0;
    this.bytes = 0;
  }

  /** Adds bytes (a Uint8Array). */
  update(data) {
    const n = data.length;
    let i = 0;
    this.bytes += n;
    if (this.tailLen) {
      const take = Math.min(64 - this.tailLen, n);
      this.tail.set(data.subarray(0, take), this.tailLen);
      this.tailLen += take;
      i = take;
      if (this.tailLen < 64) return this;
      block(this.st, this.tailView, 0);
      this.tailLen = 0;
    }
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    for (; i + 64 <= n; i += 64) block(this.st, view, i);
    if (i < n) {
      this.tail.set(data.subarray(i), 0);
      this.tailLen = n - i;
    }
    return this;
  }

  /** The digest, as lowercase hex. Call once, after the last update. */
  hex() {
    const bits = this.bytes * 8;
    const pad = new Uint8Array((this.tailLen < 56 ? 64 : 128) - this.tailLen);
    pad[0] = 0x80;
    const v = new DataView(pad.buffer);
    v.setUint32(pad.length - 8, Math.floor(bits / 0x100000000), false);
    v.setUint32(pad.length - 4, bits >>> 0, false);
    this.update(pad);
    return Array.from(this.st, (x) => x.toString(16).padStart(8, '0')).join('');
  }
}
