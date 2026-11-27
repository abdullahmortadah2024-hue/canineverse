import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/modules/auth/session";
import { checkRateLimit } from "@/modules/security/rateLimit";
import { uploadValidatedImage } from "@/modules/storage/objectStorage";

const UploadSchema = z.object({
  imageDataUrl: z.string().min(30),
  folder: z.enum(["scanner", "pets", "championships"]).default("scanner")
});

export async function POST(req: Request) {
  try {
    const session = await getSession();
    const rateKey = session?.userId || req.headers.get("x-forwarded-for") || "anon-upload";
    const rate = checkRateLimit(`upload:${rateKey}`, 20, 60_000);
    if (!rate.allowed) {
      return NextResponse.json({ error: "Rate limit exceeded (20 uploads/min)." }, { status: 429 });
    }

    const body = await req.json();
    const parsed = UploadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid image upload payload." }, { status: 400 });
    }

    const result = await uploadValidatedImage(parsed.data.imageDataUrl, parsed.data.folder);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload validation failed" },
      { status: 400 }
    );
  }
}
