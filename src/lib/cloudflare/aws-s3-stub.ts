/**
 * Cloudflare demo build only: R2/S3 backups and recording storage are not
 * used by the read-only demo. Any real use fails with a clear message.
 */
function unavailable(): never {
  throw new Error("S3/R2 storage is not available in the Cloudflare demo build.");
}

export class S3Client {
  constructor(..._args: unknown[]) {
    unavailable();
  }
}

export class DeleteObjectCommand {
  constructor(..._args: unknown[]) {
    unavailable();
  }
}

export class GetObjectCommand {
  constructor(..._args: unknown[]) {
    unavailable();
  }
}

export class HeadObjectCommand {
  constructor(..._args: unknown[]) {
    unavailable();
  }
}

export class PutObjectCommand {
  constructor(..._args: unknown[]) {
    unavailable();
  }
}

export class HeadBucketCommand {
  constructor(..._args: unknown[]) {
    unavailable();
  }
}

export async function getSignedUrl(..._args: unknown[]): Promise<string> {
  unavailable();
}
