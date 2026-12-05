import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { uploadImageToCloudinary } from "@/lib/cloudinary";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") ?? "quotes");

    if (
      folderRaw !== "quotes" &&
      folderRaw !== "orders" &&
      folderRaw !== "gallery"
    ) {
      return NextResponse.json(
        { error: "Invalid upload folder." },
        { status: 400 }
      );
    }

    if (folderRaw === "orders" || folderRaw === "gallery") {
      const admin = await getCurrentAdmin();
      const allowed =
        admin !== null &&
        (admin.isSuperAdmin ||
          (folderRaw === "orders" && admin.permissions.includes("orders")) ||
          (folderRaw === "gallery" &&
            (admin.permissions.includes("gallery") ||
              admin.permissions.includes("designs") ||
              admin.permissions.includes("reviews"))));
      if (!allowed) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select an image file." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WebP, or AVIF images are allowed." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image must be 5 MB or smaller." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const uploaded = await uploadImageToCloudinary(buffer, folderRaw);

    return NextResponse.json({ url: uploaded.url });
  } catch (error) {
    console.error("Image upload error:", error);
    return NextResponse.json(
      { error: "Upload failed. Please try again." },
      { status: 500 }
    );
  }
}
