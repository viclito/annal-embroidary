import { count } from "drizzle-orm";
import { db } from "./index";
import { pricingItems, type NewPricingItem } from "./schema";

const STARTER_PRICING: NewPricingItem[] = [
  {
    category: "Bridal Blouses",
    workName: "Simple Neck & Sleeve Border",
    startingPrice: 650,
    priceUnit: "per blouse",
    notes: "Clean multi-thread border stitched in a single frame",
    sortOrder: 1,
    isActive: true,
  },
  {
    category: "Bridal Blouses",
    workName: "Full Bridal Back & Elbow Sleeves",
    startingPrice: 1450,
    priceUnit: "per blouse",
    notes: "Dense zari & silk threadwork across full 20x48 frame",
    sortOrder: 2,
    isActive: true,
  },
  {
    category: "Bridal Blouses",
    workName: "Heavy Zari & Sequin Bridal Work",
    startingPrice: 2400,
    priceUnit: "per blouse",
    notes: "High-stitch portrait, peacock, or custom bridal motif",
    sortOrder: 3,
    isActive: true,
  },
  {
    category: "Saree Pallu",
    workName: "Continuous Scallop Pallu Border",
    startingPrice: 950,
    priceUnit: "per pallu",
    notes: "Unbroken single-frame alignment with zero joint marks",
    sortOrder: 4,
    isActive: true,
  },
  {
    category: "Saree Pallu",
    workName: "Full Pallu & Pleat Buttis",
    startingPrice: 1850,
    priceUnit: "per saree",
    notes: "Matching border work paired with spaced body motifs",
    sortOrder: 5,
    isActive: true,
  },
  {
    category: "Kurtis & Lehengas",
    workName: "Kurti Yoke & Sleeve Motif",
    startingPrice: 550,
    priceUnit: "per kurti",
    notes: "Floral or geometric neck placket with neat backing",
    sortOrder: 6,
    isActive: true,
  },
  {
    category: "Kurtis & Lehengas",
    workName: "Lehenga Kali Panel Work",
    startingPrice: 2800,
    priceUnit: "per set",
    notes: "Repeat border and panel stitching up to 48 inches",
    sortOrder: 7,
    isActive: true,
  },
  {
    category: "Custom Logos & Portraits",
    workName: "Uniform Logo / Name Crest",
    startingPrice: 120,
    priceUnit: "per piece",
    notes: "Bulk pricing available for schools, teams & shops",
    sortOrder: 8,
    isActive: true,
  },
  {
    category: "Custom Logos & Portraits",
    workName: "Photo-to-Stitch Portrait Frame",
    startingPrice: 1600,
    priceUnit: "per portrait",
    notes: "12-needle thread shading for gifts & keepsakes",
    sortOrder: 9,
    isActive: true,
  },
];

export async function ensureStarterPricing() {
  const [{ value }] = await db.select({ value: count() }).from(pricingItems);
  if (value === 0) {
    await db.insert(pricingItems).values(STARTER_PRICING);
  }
}

async function runSeedCli() {
  await ensureStarterPricing();
  console.log("Seeded starter pricing items (if table was empty).");
  process.exit(0);
}

if (
  typeof require !== "undefined" &&
  typeof module !== "undefined" &&
  require.main === module
) {
  runSeedCli().catch((err) => {
    console.error("Failed to seed pricing items:", err);
    process.exit(1);
  });
}
