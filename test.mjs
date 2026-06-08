import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const C = require('./core.js');
let fails = 0;
const ok = (n, c) => { if (!c) { fails++; console.error('  FAIL: ' + n); } };
const approx = (a, b) => Math.abs(a - b) < 1e-9;

const a=Array.from({length:6000},(_,i)=>i%17); const d=C.lzwDecode(C.lzwEncode(a,8),8);ok('lzw roundtrip', d.length===a.length && d.every((v,i)=>v===a[i]));const px=new Uint8ClampedArray([255,0,0,255,0,255,0,255,0,0,255,255,255,255,0,255]); const gif=C.encode([{pixels:px,delay:100}],2,2,{loop:0});ok('GIF89a', String.fromCharCode(gif[0],gif[1],gif[2],gif[3],gif[4],gif[5])==='GIF89a'); ok('trailer', gif[gif.length-1]===0x3B);

if (fails) { console.error('media-converters/gif-maker: ' + fails + ' failed'); process.exit(1); }
else console.log('media-converters/gif-maker: ok');
