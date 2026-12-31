import { generateKeyPairSync, randomBytes, sign } from "node:crypto";

/** One DER element: its tag, its length, its contents. */
function der(tag: number, ...contents: Buffer[]): Buffer {
  const body = Buffer.concat(contents);
  const length =
    body.length < 0x80
      ? [body.length]
      : body.length < 0x100
        ? [0x81, body.length]
        : [0x82, body.length >> 8, body.length & 0xff];
  return Buffer.concat([Buffer.from([tag, ...length]), body]);
}

const SEQUENCE = 0x30;
const oid = (...bytes: number[]) => der(0x06, Buffer.from(bytes));
const SHA256_WITH_RSA = der(
  SEQUENCE,
  oid(0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x0b),
  der(0x05),
);

/** UTCTime up to 2049 and GeneralizedTime after, as certificates write dates. */
function time(date: Date): Buffer {
  const text = date.toISOString().replace(/[-:T]|\.\d+/g, "");
  return date.getUTCFullYear() < 2050
    ? der(0x17, Buffer.from(text.slice(2)))
    : der(0x18, Buffer.from(text));
}

function certificatePem(certificate: Buffer): string {
  const lines = certificate.toString("base64").match(/.{1,64}/g) ?? [];
  return `-----BEGIN CERTIFICATE-----\n${lines.join("\n")}\n-----END CERTIFICATE-----\n`;
}

const DAY = 86_400_000;

/**
 * A throwaway RSA key and its self-signed certificate for 127.0.0.1, made for the test run that
 * asks: no key is kept in the repository. `bundle` is the certificate followed by its key, the
 * way `OBJECT_STORAGE_CERTIFICATE` holds them, after a line of text as exporting tools write.
 */
export function entraTestCertificate(): { certificate: string; bundle: string } {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const serial = randomBytes(8);
  serial[0] = (serial[0]! & 0x3f) | 0x40;
  const name = der(
    SEQUENCE,
    der(0x31, der(SEQUENCE, oid(0x55, 0x04, 0x03), der(0x0c, Buffer.from("boro-test")))),
  );
  const loopback = der(SEQUENCE, der(0x87, Buffer.from([127, 0, 0, 1])));
  const subjectAltName = der(SEQUENCE, oid(0x55, 0x1d, 0x11), der(0x04, loopback));
  const body = der(
    SEQUENCE,
    der(0xa0, der(0x02, Buffer.from([2]))),
    der(0x02, serial),
    SHA256_WITH_RSA,
    name,
    der(SEQUENCE, time(new Date(Date.now() - DAY)), time(new Date(Date.now() + DAY))),
    name,
    publicKey.export({ type: "spki", format: "der" }),
    der(0xa3, der(SEQUENCE, subjectAltName)),
  );
  const signature = der(0x03, Buffer.from([0]), sign("sha256", body, privateKey));
  const certificate = certificatePem(der(SEQUENCE, body, SHA256_WITH_RSA, signature));
  const key = privateKey.export({ type: "pkcs8", format: "pem" }) as string;
  return { certificate, bundle: `# A throwaway pair made for one test run.\n${certificate}${key}` };
}
