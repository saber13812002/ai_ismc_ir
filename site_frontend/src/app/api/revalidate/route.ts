import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  const authorization = request.headers.get("authorization");

  if (!secret || authorization !== `Bearer ${secret}`) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const payload = await request.json().catch(() => null) as { paths?: unknown } | null;
  const paths = Array.isArray(payload?.paths)
    ? payload.paths.filter((path): path is string => typeof path === "string" && path.startsWith("/") && !path.startsWith("//"))
    : [];

  if (!paths.length) {
    return NextResponse.json({ message: "At least one valid path is required." }, { status: 422 });
  }

  for (const path of [...new Set(paths)]) revalidatePath(path);

  return NextResponse.json({ revalidated: true, paths });
}
