import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await getSession();
  if (!user || user.role === "farmer")
    return NextResponse.json({ error: "Operator access required." }, { status: 403 });
  const form = await request.formData();
  const file = form.get("photo");
  if (!(file instanceof File) || !file.type.startsWith("image/") || file.size > 5_000_000) {
    return NextResponse.json({ error: "Choose an image under 5 MB." }, { status: 400 });
  }
  const extension =
    file.type
      .split("/")[1]
      ?.replace("jpeg", "jpg")
      .replace(/[^a-z0-9]/gi, "") || "jpg";
  const folder = path.join(process.cwd(), "public", "uploads", "jobs");
  await mkdir(folder, { recursive: true });
  const name = `${randomUUID()}.${extension}`;
  await writeFile(path.join(folder, name), Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ url: `/uploads/jobs/${name}` }, { status: 201 });
}
