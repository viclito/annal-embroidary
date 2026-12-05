import type { AdminPermission } from "@/db/schema";

export const ALL_ADMIN_PERMISSIONS: readonly AdminPermission[] = [
  "overview",
  "orders",
  "prices",
  "inquiries",
  "gallery",
  "designs",
  "reviews",
];

export const PERMISSION_META: Record<
  AdminPermission,
  { label: string; description: string }
> = {
  overview: {
    label: "Overview & Shop Info",
    description: "Dashboard KPIs, due alerts, and shop details",
  },
  orders: {
    label: "Orders & Billing",
    description: "Create orders, update stitch stages, payments, and print bills",
  },
  prices: {
    label: "Starting Prices",
    description: "Add, edit, hide, or delete storefront pricing rates",
  },
  inquiries: {
    label: "Quote Requests",
    description: "View customer quote requests and convert them to orders",
  },
  gallery: {
    label: "Gallery Photos",
    description: "Upload, hide, or remove recent frame showcase photos",
  },
  designs: {
    label: "Design Library",
    description: "Manage embroidery design codes and thread notes",
  },
  reviews: {
    label: "Customer Reviews",
    description: "Publish, hide, or remove customer testimonials",
  },
};

export const ROLE_PRESETS: ReadonlyArray<{
  label: string;
  description: string;
  permissions: AdminPermission[];
}> = [
  {
    label: "Shop Manager",
    description: "Full access to orders, pricing, quotes, gallery, designs, and reviews",
    permissions: [
      "overview",
      "orders",
      "prices",
      "inquiries",
      "gallery",
      "designs",
      "reviews",
    ],
  },
  {
    label: "Order Desk",
    description: "Manage customer orders, stage updates, and incoming quote requests",
    permissions: ["overview", "orders", "inquiries"],
  },
  {
    label: "Catalog & Media",
    description: "Manage starting prices, gallery photos, design library, and reviews",
    permissions: ["prices", "gallery", "designs", "reviews"],
  },
];
