"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { inquiries } from "@/db/schema";
import { inquirySchema } from "@/lib/validations";

export interface InquiryActionState {
  ok?: boolean;
  error?: string;
  fieldErrors?: Partial<
    Record<"customerName" | "phone" | "email" | "workType", string>
  >;
  submitted?: {
    customerName: string;
    phone: string;
    email: string;
    workType: string;
    neededBy: string;
    notes: string;
    referenceImageUrl: string;
  };
}

export async function submitInquiryAction(
  _prevState: InquiryActionState,
  formData: FormData
): Promise<InquiryActionState> {
  const raw = {
    customerName: String(formData.get("customerName") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    workType: String(formData.get("workType") ?? ""),
    neededBy: String(formData.get("neededBy") ?? ""),
    notes: String(formData.get("notes") ?? ""),
    referenceImageUrl: String(formData.get("referenceImageUrl") ?? ""),
  };

  const parsed = inquirySchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: InquiryActionState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (
        key === "customerName" ||
        key === "phone" ||
        key === "email" ||
        key === "workType"
      ) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check your details.",
      fieldErrors,
    };
  }

  await db.insert(inquiries).values(parsed.data);
  revalidatePath("/admin");
  revalidatePath("/admin/quotes");

  return {
    ok: true,
    submitted: parsed.data,
  };
}
