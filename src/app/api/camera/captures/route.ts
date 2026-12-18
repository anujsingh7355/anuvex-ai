import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { SavedCapture } from "@/lib/db/models/SavedCapture";

export async function GET() {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const captures = await SavedCapture.find({ userId: auth.ctx.user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return NextResponse.json({
      captures: captures.map((c) => ({
        id: c._id.toString(),
        label: c.label,
        mimeType: c.mimeType,
        imageDataUrl: c.imageDataUrl,
        analysisSummary: c.analysisSummary,
        sizeBytes: c.sizeBytes,
        createdAt: c.createdAt,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (id) {
      const deleted = await SavedCapture.findOneAndDelete({
        _id: id,
        userId: auth.ctx.user._id,
      });
      if (!deleted) {
        return NextResponse.json(
          { error: "Capture not found." },
          { status: 404 }
        );
      }
      return NextResponse.json({ ok: true, deletedCount: 1 });
    }

    const res = await SavedCapture.deleteMany({ userId: auth.ctx.user._id });
    return NextResponse.json({ ok: true, deletedCount: res.deletedCount });
  } catch (error) {
    return handleApiError(error);
  }
}
