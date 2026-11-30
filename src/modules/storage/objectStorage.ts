// Free-Tier Cloud Object Storage Abstraction (Supabase Free Storage / S3-Ready + Safe Magic-Byte Validation)

export interface UploadValidationResult {
  valid: boolean;
  mimeType?: "image/jpeg" | "image/png" | "image/webp";
  buffer?: Buffer;
  error?: string;
}

export interface StoredUploadResult {
  url: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  bytes: number;
  storageProvider: "supabase_storage" | "local_validated_fallback";
}

/** Verify image magic bytes from base64 payload (never trust file extension alone) */
export function validateImageMagicBytes(dataUrl: string): UploadValidationResult {
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return { valid: false, error: "صيغة الملف غير مدعومة؛ يُقبل فقط JPEG أو PNG أو WebP." };
  }
  const declaredMime = match[1] as "image/jpeg" | "image/png" | "image/webp";
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length > 4 * 1024 * 1024) {
    return { valid: false, error: "حجم الصورة يتجاوز الحد الأقصى (4MB)." };
  }

  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isWebp = buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP";

  if ((declaredMime === "image/jpeg" && !isJpeg) || (declaredMime === "image/png" && !isPng) || (declaredMime === "image/webp" && !isWebp)) {
    return { valid: false, error: "محتوى الصورة الفعلي لا يطابق الصيغة المعلنة (Magic Byte Mismatch)." };
  }

  return { valid: true, mimeType: declaredMime, buffer };
}

/** Upload validated image directly to free Supabase Storage bucket when configured, or return validated inline fallback */
export async function uploadValidatedImage(
  dataUrl: string,
  folder: "scanner" | "pets" | "championships" = "scanner"
): Promise<StoredUploadResult> {
  const check = validateImageMagicBytes(dataUrl);
  if (!check.valid || !check.mimeType || !check.buffer) {
    throw new Error(check.error || "Invalid image payload");
  }

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.SUPABASE_DATABASE_URL)?.replace(/\/$/, "");
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_BUCKET || "canineverse-media";
  const ext = check.mimeType === "image/png" ? "png" : check.mimeType === "image/webp" ? "webp" : "jpg";
  const objectPath = `${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

  if (supabaseUrl && supabaseKey) {
    const endpoint = `${supabaseUrl}/storage/v1/object/${bucket}/${objectPath}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${supabaseKey}`,
        apikey: supabaseKey,
        "Content-Type": check.mimeType,
        "x-upsert": "true"
      },
      body: new Uint8Array(check.buffer)
    });

    if (res.ok) {
      return {
        url: `${supabaseUrl}/storage/v1/object/public/${bucket}/${objectPath}`,
        mimeType: check.mimeType,
        bytes: check.buffer.length,
        storageProvider: "supabase_storage"
      };
    }
  }

  return {
    url: dataUrl,
    mimeType: check.mimeType,
    bytes: check.buffer.length,
    storageProvider: "local_validated_fallback"
  };
}

export function getStorageTargetInfo() {
  const hasSupabase = Boolean((process.env.SUPABASE_URL || process.env.SUPABASE_DATABASE_URL) && process.env.SUPABASE_SERVICE_ROLE_KEY);
  const s3Bucket = process.env.S3_BUCKET_NAME;
  return {
    mode: hasSupabase ? "supabase_free_storage" : s3Bucket ? "s3_r2_configured" : "local_validated_fallback",
    bucket: process.env.SUPABASE_BUCKET || s3Bucket || "local-inline-validated"
  };
}
