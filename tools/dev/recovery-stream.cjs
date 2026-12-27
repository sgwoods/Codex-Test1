// Input key is the separate 32-byte hex value stored in Apple Passwords.
const fs = require('node:fs');
const crypto = require('node:crypto');
const {once} = require('node:events');
const {finished} = require('node:stream/promises');
const path = require('node:path');

async function main() {
  const [, , mode, dir, file] = process.argv;
  if (!['seal','open'].includes(mode) || !file) throw Error('seal|open DIRECTORY KEY_FILE');
  const hex = fs.readFileSync(file,'utf8').trim();
  if (!/^[a-f0-9]{64}$/i.test(hex)) throw Error('Expected 64 hex characters');
  const seal = mode === 'seal';
  if (seal) fs.mkdirSync(dir,{mode:0o700});
  const saltFile = path.join(dir,'salt');
  const salt = seal ? crypto.randomBytes(32) : fs.readFileSync(saltFile);
  if (seal) fs.writeFileSync(saltFile,salt);
  const key = crypto.hkdfSync('sha256',Buffer.from(hex,'hex'),salt,'aurora-recovery-v1',32);
  const part = i => path.join(dir,String(i).padStart(6,'0')+'.gcm');
  function cipher(i) {
    const nonce = Buffer.alloc(12);
    nonce.writeUInt32BE(i,8);
    return (seal ? crypto.createCipheriv : crypto.createDecipheriv)('aes-256-gcm',key,nonce);
  }
  if (seal) {
    let i=0, size=0, out, enc;
    async function close() {
      out.write(enc.final());
      out.end(enc.getAuthTag());
      await finished(out);
      size=0;
    }
    for await (const chunk of process.stdin) {
      if (!size) {
        out=fs.createWriteStream(part(i),{flags:'wx',mode:0o600});
        enc=cipher(i++);
      }
      if (!out.write(enc.update(chunk))) await once(out,'drain');
      size+=chunk.length;
      if (size>=256*1024*1024) await close();
    }
    if (size) await close();
    const end=cipher(i);
    end.final();
    fs.writeFileSync(part(i),end.getAuthTag(),{flag:'wx'});
  } else {
    for (let i=0;;i++) {
      const data=fs.readFileSync(part(i));
      if (data.length<16) throw Error('Truncated part');
      const dec=cipher(i);
      dec.setAuthTag(data.subarray(-16));
      const plain=dec.update(data.subarray(0,-16));
      dec.final();
      if (!plain.length) break;
      if (!process.stdout.write(plain)) await once(process.stdout,'drain');
    }
  }
}
main().catch(err=>{console.error(err.message);process.exitCode=1;});
