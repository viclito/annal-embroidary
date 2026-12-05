"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  Check,
  ChevronDown,
  ClipboardList,
  ExternalLink,
  Eye,
  EyeOff,
  Images,
  Inbox,
  Layers,
  LayoutGrid,
  LogOut,
  Menu,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Store,
  Tag,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { logoutAdminAction } from "@/actions/admin-auth";
import { updateOrderStageAction } from "@/actions/orders";
import {
  createPricingItemAction,
  deletePricingItemAction,
  togglePricingItemAction,
  updatePricingItemAction,
} from "@/actions/pricing";
import { DesignsManager } from "@/components/admin/designs-manager";
import { GalleryManager } from "@/components/admin/gallery-manager";
import {
  NewOrderModal,
  OrdersManager,
  type OrderPrefill,
} from "@/components/admin/orders-manager";
import { ReviewsManager } from "@/components/admin/reviews-manager";
import { TeamManager } from "@/components/admin/team-manager";
import type {
  AdminPermission,
  AdminUser,
  DesignItem,
  GalleryItem,
  Inquiry,
  Order,
  PricingItem,
  Review,
} from "@/db/schema";
import type { AdminSessionUser } from "@/lib/auth";
import {
  formatDisplayDate,
  getPaymentSummary,
  getStageMeta,
} from "@/lib/order-utils";
import { buildWhatsAppUrl, formatInr, SHOP_INFO } from "@/lib/whatsapp";

type AdminSection =
  | "overview"
  | "orders"
  | "prices"
  | "inquiries"
  | "gallery"
  | "designs"
  | "reviews"
  | "shop"
  | "team";

const BAR_COLORS = ["#b5a4c8", "#7F629E", "#D6CBE3", "#583E74"] as const;

function PriceRowEditor({ item }: { item: PricingItem }) {
  const [isPending, startTransition] = useTransition();
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleSave(formData: FormData) {
    setError(null);
    setSavedNotice(false);
    startTransition(async () => {
      const res = await updatePricingItemAction(item.id, formData);
      if (res.ok) {
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2000);
      } else {
        setError(res.error ?? "Failed to save");
      }
    });
  }

  function handleToggle() {
    setError(null);
    startTransition(async () => {
      const res = await togglePricingItemAction(item.id, !item.isActive);
      if (!res.ok) setError(res.error ?? "Failed to update visibility");
    });
  }

  function handleDelete() {
    if (!window.confirm(`Delete "${item.workName}"?`)) return;
    setError(null);
    startTransition(async () => {
      const res = await deletePricingItemAction(item.id);
      if (!res.ok) setError(res.error ?? "Failed to delete");
    });
  }

  return (
    <form
      action={handleSave}
      className={`rounded-2xl border p-4 transition-colors ${
        item.isActive
          ? "border-[#b5a4c8]/30 bg-[#FAF8FC]"
          : "border-dashed border-[#b5a4c8]/60 bg-[#F4F1F8] opacity-75"
      }`}
    >
      <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-3">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Category
          </label>
          <input
            name="category"
            defaultValue={item.category}
            required
            className="mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-4">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Work Name
          </label>
          <input
            name="workName"
            defaultValue={item.workName}
            required
            className="mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm font-medium text-[#191421] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Price (₹)
          </label>
          <input
            name="startingPrice"
            type="number"
            min={50}
            step={10}
            defaultValue={item.startingPrice}
            required
            className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm font-semibold text-[#191421] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-3">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Unit
          </label>
          <input
            name="priceUnit"
            defaultValue={item.priceUnit}
            required
            className="mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-7">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Short Note
          </label>
          <input
            name="notes"
            defaultValue={item.notes}
            placeholder="Optional 1-line detail"
            className="mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Order
          </label>
          <input
            name="sortOrder"
            type="number"
            min={0}
            defaultValue={item.sortOrder}
            className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:col-span-3 sm:justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#583E74] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#462F5E] disabled:opacity-60"
          >
            {savedNotice ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Saved
              </>
            ) : (
              "Save"
            )}
          </button>

          <button
            type="button"
            onClick={handleToggle}
            disabled={isPending}
            title={item.isActive ? "Hide from website" : "Show on website"}
            className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-[#b5a4c8]/45 bg-white px-3 py-1.5 text-xs font-medium text-[#191421] hover:border-[#583E74]"
          >
            {item.isActive ? (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Shown
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                Hidden
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDelete}
            disabled={isPending}
            aria-label={`Delete ${item.workName}`}
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl border border-[#b5a4c8]/45 bg-white text-[#645975] hover:border-red-600 hover:text-red-600"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {error ? (
        <p className="mt-2 text-xs font-medium text-red-600">{error}</p>
      ) : null}
    </form>
  );
}

export function PriceManager({
  currentAdmin,
  adminUsers,
  items,
  inquiries,
  orders,
  nextOrderCode,
  galleryItems,
  reviews,
  designs,
  todayIso,
}: {
  currentAdmin: AdminSessionUser;
  adminUsers: AdminUser[];
  items: PricingItem[];
  inquiries: Inquiry[];
  orders: Order[];
  nextOrderCode: string;
  galleryItems: GalleryItem[];
  reviews: Review[];
  designs: DesignItem[];
  todayIso: string;
}) {
  const can = (perm: AdminPermission) =>
    currentAdmin.isSuperAdmin || currentAdmin.permissions.includes(perm);

  const initialSection: AdminSection = can("overview")
    ? "overview"
    : can("orders")
      ? "orders"
      : can("prices")
        ? "prices"
        : can("inquiries")
          ? "inquiries"
          : can("gallery")
            ? "gallery"
            : can("designs")
              ? "designs"
              : can("reviews")
                ? "reviews"
                : "shop";

  const [section, setSection] = useState<AdminSection>(initialSection);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [pricesExpanded, setPricesExpanded] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showAddPriceModal, setShowAddPriceModal] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderPrefill, setOrderPrefill] = useState<OrderPrefill | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [isPending, startTransition] = useTransition();
  const [createError, setCreateError] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  const pendingAdmins = useMemo(
    () =>
      currentAdmin.isSuperAdmin
        ? adminUsers.filter((u) => u.status === "pending")
        : [],
    [adminUsers, currentAdmin.isSuperAdmin]
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      map.set(item.category, (map.get(item.category) ?? 0) + 1);
    }
    return Array.from(map.entries());
  }, [items]);

  const activeOrders = useMemo(
    () => orders.filter((o) => o.stage !== "picked_up"),
    [orders]
  );

  const readyOrdersCount = useMemo(
    () => orders.filter((o) => o.stage === "ready_for_pickup").length,
    [orders]
  );

  const onMachineCount = useMemo(
    () => orders.filter((o) => o.stage === "on_machine").length,
    [orders]
  );

  const paymentTotals = useMemo(() => {
    let advancesCollected = 0;
    let pendingBalance = 0;
    for (const ord of orders) {
      const p = getPaymentSummary(ord.totalAmount, ord.advanceAmount);
      advancesCollected += p.advance;
      if (ord.stage !== "picked_up") {
        pendingBalance += p.balance;
      }
    }
    return { advancesCollected, pendingBalance };
  }, [orders]);

  const dueAlerts = useMemo(
    () =>
      orders.filter((ord) => {
        if (ord.stage === "picked_up" || ord.stage === "ready_for_pickup") {
          return false;
        }
        return /^\d{4}-\d{2}-\d{2}$/.test(ord.dueDate) && ord.dueDate <= todayIso;
      }),
    [orders, todayIso]
  );

  function handleMarkOrderReady(id: number) {
    startTransition(async () => {
      await updateOrderStageAction(id, "ready_for_pickup");
    });
  }

  const activeCount = useMemo(
    () => items.filter((item) => item.isActive).length,
    [items]
  );

  const priceRange = useMemo(() => {
    if (items.length === 0) return { min: 0, max: 0 };
    let min = items[0].startingPrice;
    let max = items[0].startingPrice;
    for (const item of items) {
      if (item.startingPrice < min) min = item.startingPrice;
      if (item.startingPrice > max) max = item.startingPrice;
    }
    return { min, max };
  }, [items]);

  const workOptions = useMemo(
    () => items.map((item) => `${item.category} — ${item.workName}`),
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const catMatch =
        selectedCategory === "All" || item.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.workName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, selectedCategory]);

  const filteredInquiries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return inquiries;
    return inquiries.filter(
      (inq) =>
        inq.customerName.toLowerCase().includes(q) ||
        inq.phone.toLowerCase().includes(q) ||
        inq.workType.toLowerCase().includes(q)
    );
  }, [inquiries, searchQuery]);

  function handleCreatePrice(formData: FormData) {
    setCreateError(null);
    startTransition(async () => {
      const res = await createPricingItemAction(formData);
      if (res.ok) {
        setFormKey((k) => k + 1);
        setShowAddPriceModal(false);
      } else {
        setCreateError(res.error ?? "Could not add item");
      }
    });
  }

  function navigateTo(nextSection: AdminSection, category = "All") {
    setSection(nextSection);
    setSelectedCategory(category);
    setMobileMenuOpen(false);
  }

  function openNewOrderModal(prefill: OrderPrefill | null = null) {
    setOrderPrefill(prefill);
    setOrderModalOpen(true);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-3 py-5">
      <div>
        <div
          className={`flex items-center ${
            sidebarCollapsed ? "justify-center px-0" : "gap-2.5 px-3"
          } pb-6`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#583E74] text-white">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="currentColor"
            >
              <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
            </svg>
          </span>
          {!sidebarCollapsed ? (
            <span className="text-lg font-bold tracking-[-0.04em] text-[#191421]">
              ANNAL
            </span>
          ) : null}
        </div>

        <nav aria-label="Admin navigation" className="space-y-1">
          {can("overview") ? (
            <button
              type="button"
              onClick={() => navigateTo("overview")}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                section === "overview"
                  ? "bg-[#b5a4c8]/28 text-[#191421]"
                  : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
              } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
            >
              <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!sidebarCollapsed ? <span>Dashboard</span> : null}
            </button>
          ) : null}

          {can("orders") ? (
            <button
              type="button"
              onClick={() => navigateTo("orders")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                section === "orders"
                  ? "bg-[#b5a4c8]/28 text-[#191421]"
                  : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
              } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
            >
              <span className="flex items-center gap-3">
                <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed ? <span>Orders</span> : null}
              </span>
              {!sidebarCollapsed && activeOrders.length > 0 ? (
                <span className="tabular-nums rounded-full bg-[#583E74] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {activeOrders.length}
                </span>
              ) : null}
            </button>
          ) : null}

          {can("prices") ? (
            <div>
              <button
                type="button"
                onClick={() => {
                  if (sidebarCollapsed) {
                    navigateTo("prices", "All");
                  } else {
                    setPricesExpanded((v) => !v);
                    setSection("prices");
                  }
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  section === "prices"
                    ? "bg-[#b5a4c8]/28 text-[#191421]"
                    : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
                } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
              >
                <span className="flex items-center gap-3">
                  <Tag className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!sidebarCollapsed ? <span>Starting Prices</span> : null}
                </span>
                {!sidebarCollapsed ? (
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      pricesExpanded ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                ) : null}
              </button>

              {!sidebarCollapsed && pricesExpanded ? (
                <div className="ml-5 mt-1 space-y-0.5 border-l border-[#b5a4c8]/40 pl-3">
                  <button
                    type="button"
                    onClick={() => navigateTo("prices", "All")}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      section === "prices" && selectedCategory === "All"
                        ? "text-[#191421]"
                        : "text-[#645975] hover:text-[#191421]"
                    }`}
                  >
                    <span>All categories</span>
                    <span className="tabular-nums rounded-full bg-[#583E74] px-1.5 py-0.5 text-[10px] text-white">
                      {items.length}
                    </span>
                  </button>
                  {categoryCounts.map(([cat, count]) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => navigateTo("prices", cat)}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                        section === "prices" && selectedCategory === cat
                          ? "text-[#191421]"
                          : "text-[#645975] hover:text-[#191421]"
                      }`}
                    >
                      <span className="truncate pr-2">{cat}</span>
                      <span className="tabular-nums text-[11px] text-[#8E73AC]">
                        {count}
                      </span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {can("inquiries") ? (
            <button
              type="button"
              onClick={() => navigateTo("inquiries")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                section === "inquiries"
                  ? "bg-[#b5a4c8]/28 text-[#191421]"
                  : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
              } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
            >
              <span className="flex items-center gap-3">
                <Inbox className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed ? <span>Quote Requests</span> : null}
              </span>
              {!sidebarCollapsed && inquiries.length > 0 ? (
                <span className="tabular-nums rounded-full bg-[#583E74] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {inquiries.length}
                </span>
              ) : null}
            </button>
          ) : null}

          {can("gallery") ? (
            <button
              type="button"
              onClick={() => navigateTo("gallery")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                section === "gallery"
                  ? "bg-[#b5a4c8]/28 text-[#191421]"
                  : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
              } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
            >
              <span className="flex items-center gap-3">
                <Images className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed ? <span>Gallery</span> : null}
              </span>
              {!sidebarCollapsed && galleryItems.length > 0 ? (
                <span className="tabular-nums text-[11px] text-[#8E73AC]">
                  {galleryItems.length}
                </span>
              ) : null}
            </button>
          ) : null}

          {can("designs") ? (
            <button
              type="button"
              onClick={() => navigateTo("designs")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                section === "designs"
                  ? "bg-[#b5a4c8]/28 text-[#191421]"
                  : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
              } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
            >
              <span className="flex items-center gap-3">
                <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed ? <span>Designs</span> : null}
              </span>
              {!sidebarCollapsed && designs.length > 0 ? (
                <span className="tabular-nums text-[11px] text-[#8E73AC]">
                  {designs.length}
                </span>
              ) : null}
            </button>
          ) : null}

          {can("reviews") ? (
            <button
              type="button"
              onClick={() => navigateTo("reviews")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                section === "reviews"
                  ? "bg-[#b5a4c8]/28 text-[#191421]"
                  : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
              } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
            >
              <span className="flex items-center gap-3">
                <Star className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed ? <span>Reviews</span> : null}
              </span>
              {!sidebarCollapsed && reviews.length > 0 ? (
                <span className="tabular-nums text-[11px] text-[#8E73AC]">
                  {reviews.length}
                </span>
              ) : null}
            </button>
          ) : null}

          {currentAdmin.isSuperAdmin ? (
            <button
              type="button"
              onClick={() => navigateTo("team")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                section === "team"
                  ? "bg-[#b5a4c8]/28 text-[#191421]"
                  : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
              } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
            >
              <span className="flex items-center gap-3">
                <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed ? <span>Team &amp; Access</span> : null}
              </span>
              {!sidebarCollapsed && pendingAdmins.length > 0 ? (
                <span className="tabular-nums rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {pendingAdmins.length}
                </span>
              ) : null}
            </button>
          ) : null}

          {can("overview") ? (
            <button
              type="button"
              onClick={() => navigateTo("shop")}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                section === "shop"
                  ? "bg-[#b5a4c8]/28 text-[#191421]"
                  : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
              } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
            >
              <Store className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!sidebarCollapsed ? <span>Shop Info</span> : null}
            </button>
          ) : null}

          <Link
            href="/"
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#645975] transition-colors hover:bg-[#F4F1F8] hover:text-[#191421] ${
              sidebarCollapsed ? "justify-center px-0" : ""
            }`}
          >
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed ? <span>Public Storefront</span> : null}
          </Link>
        </nav>
      </div>

      <div className="space-y-2 border-t border-[#b5a4c8]/30 pt-4">
        <form action={logoutAdminAction}>
          <button
            type="submit"
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[#645975] transition-colors hover:bg-[#F4F1F8] hover:text-[#191421] ${
              sidebarCollapsed ? "justify-center px-0" : ""
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed ? <span>Sign out</span> : null}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setSidebarCollapsed((c) => !c)}
          className={`hidden w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-[#645975] transition-colors hover:bg-[#F4F1F8] hover:text-[#191421] lg:flex ${
            sidebarCollapsed ? "justify-center px-0" : ""
          }`}
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <>
              <PanelLeftClose className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Collapse sidebar</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F1F8] text-[#191421]">
      <aside
        className={`hidden shrink-0 border-r border-[#b5a4c8]/30 bg-white transition-[width] duration-200 lg:block ${
          sidebarCollapsed ? "w-[74px]" : "w-[240px]"
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#191421]/30 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full w-64 border-r border-[#b5a4c8]/30 bg-white shadow-xl">
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-[#645975] hover:bg-[#F4F1F8]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            {sidebarContent}
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[#b5a4c8]/30 bg-[#F4F1F8]/95 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#b5a4c8]/40 bg-white text-[#191421] lg:hidden"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="relative w-full max-w-xs">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E73AC]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSearchQuery(next);
                    if (next.trim() && section === "overview" && can("orders")) {
                      setSection("orders");
                    }
                  }}
                  placeholder="Quick search orders, prices, quotes"
                  aria-label="Quick search"
                  className="w-full rounded-xl border border-[#b5a4c8]/35 bg-white py-2 pl-9 pr-3 text-sm text-[#191421] placeholder:text-[#8E73AC] focus:border-[#583E74] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              {currentAdmin.isSuperAdmin && pendingAdmins.length > 0 ? (
                <button
                  type="button"
                  onClick={() => navigateTo("team")}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
                >
                  <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {pendingAdmins.length} Admin Request
                    {pendingAdmins.length > 1 ? "s" : ""}
                  </span>
                  <span className="sm:hidden">{pendingAdmins.length}</span>
                </button>
              ) : null}

              {can("inquiries") ? (
                <button
                  type="button"
                  onClick={() => navigateTo("inquiries")}
                  aria-label="View quote requests"
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#b5a4c8]/35 bg-white text-[#191421] hover:border-[#583E74]"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {inquiries.length > 0 ? (
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#583E74]" />
                  ) : null}
                </button>
              ) : null}

              <div className="hidden items-center gap-2.5 rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-1.5 sm:flex">
                {currentAdmin.avatarUrl ? (
                  <img
                    src={currentAdmin.avatarUrl}
                    alt={currentAdmin.name}
                    className="h-7 w-7 rounded-full object-cover ring-1 ring-black/10"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#583E74] text-xs font-semibold text-white">
                    {currentAdmin.name.slice(0, 2).toUpperCase()}
                  </span>
                )}
                <div className="leading-tight">
                  <p className="max-w-[140px] truncate text-xs font-semibold text-[#191421]">
                    {currentAdmin.name}
                  </p>
                  <p className="flex items-center gap-1 text-[11px] text-[#645975]">
                    {currentAdmin.isSuperAdmin ? (
                      <ShieldCheck
                        className="h-3 w-3 text-[#583E74]"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span>{currentAdmin.roleLabel}</span>
                  </p>
                </div>
              </div>

              {can("orders") ? (
                <button
                  type="button"
                  onClick={() => openNewOrderModal(null)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#583E74] px-3.5 text-xs font-semibold text-white shadow-[0_1px_2px_rgba(88,62,116,0.12)] transition-colors hover:bg-[#462F5E] sm:px-4 sm:text-sm"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>New order</span>
                </button>
              ) : null}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <div className="grid gap-5 xl:grid-cols-12">
            <div className="space-y-5 xl:col-span-8">
              {currentAdmin.isSuperAdmin &&
              pendingAdmins.length > 0 &&
              section !== "team" ? (
                <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#583E74]/30 bg-white p-4 shadow-xs">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F4F1F8] text-[#583E74]">
                      <UserPlus className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#191421]">
                        {pendingAdmins.length} new admin registration{" "}
                        {pendingAdmins.length === 1 ? "request" : "requests"}
                      </p>
                      <p className="text-xs text-[#645975]">
                        {pendingAdmins
                          .map((u) => u.name || u.email)
                          .slice(0, 2)
                          .join(", ")}
                        {pendingAdmins.length > 2
                          ? ` +${pendingAdmins.length - 2} more`
                          : ""}{" "}
                        waiting for role assignment or approval.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo("team")}
                    className="rounded-xl bg-[#583E74] px-4 py-2 text-xs font-semibold text-white hover:bg-[#462F5E]"
                  >
                    Review &amp; Assign Role
                  </button>
                </section>
              ) : null}

              {section === "overview" && can("overview") ? (
                <>
                  {dueAlerts.length > 0 ? (
                    <section className="rounded-2xl border border-amber-300 bg-amber-50/90 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-amber-900">
                          <AlertTriangle
                            className="h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                          <h2 className="text-sm font-semibold">
                            Due Today / Overdue ({dueAlerts.length})
                          </h2>
                        </div>
                        {can("orders") ? (
                          <button
                            type="button"
                            onClick={() => navigateTo("orders")}
                            className="text-xs font-semibold text-amber-900 underline underline-offset-2"
                          >
                            View all orders
                          </button>
                        ) : null}
                      </div>

                      <div className="mt-3 divide-y divide-amber-200/80">
                        {dueAlerts.map((ord) => {
                          const isOverdue = ord.dueDate < todayIso;
                          return (
                            <div
                              key={ord.id}
                              className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                            >
                              <div>
                                <p className="text-sm font-semibold text-[#191421]">
                                  <span className="tabular-nums text-[#583E74]">
                                    #{ord.orderCode}
                                  </span>{" "}
                                  · {ord.customerName}
                                  <span
                                    className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                      isOverdue
                                        ? "bg-red-100 text-red-700"
                                        : "bg-amber-200/80 text-amber-900"
                                    }`}
                                  >
                                    {isOverdue ? "Overdue" : "Due Today"} ·{" "}
                                    {formatDisplayDate(ord.dueDate)}
                                  </span>
                                </p>
                                <p className="text-xs text-[#645975]">
                                  {ord.workType} ·{" "}
                                  {getStageMeta(ord.stage).label}
                                </p>
                              </div>

                              {can("orders") ? (
                                <button
                                  type="button"
                                  disabled={isPending}
                                  onClick={() => handleMarkOrderReady(ord.id)}
                                  className="rounded-xl bg-[#583E74] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#462F5E]"
                                >
                                  Mark Ready
                                </button>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ) : null}

                  {/* Real Order Payment Totals & Machine Queue */}
                  <section className="grid gap-4 sm:grid-cols-4">
                    <div className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-4">
                      <p className="text-[11px] font-medium text-[#645975]">
                        Advances Collected
                      </p>
                      <p className="tabular-nums mt-1 text-xl font-semibold tracking-[-0.03em] text-[#583E74]">
                        {formatInr(paymentTotals.advancesCollected)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-4">
                      <p className="text-[11px] font-medium text-[#645975]">
                        Balance to Collect
                      </p>
                      <p className="tabular-nums mt-1 text-xl font-semibold tracking-[-0.03em] text-[#191421]">
                        {formatInr(paymentTotals.pendingBalance)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-4">
                      <p className="text-[11px] font-medium text-[#645975]">
                        On Machine
                      </p>
                      <p className="tabular-nums mt-1 text-xl font-semibold tracking-[-0.03em] text-[#191421]">
                        {onMachineCount}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-4">
                      <p className="text-[11px] font-medium text-[#645975]">
                        Ready for Pickup
                      </p>
                      <p className="tabular-nums mt-1 text-xl font-semibold tracking-[-0.03em] text-[#583E74]">
                        {readyOrdersCount}
                      </p>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
                    <div className="grid gap-6 md:grid-cols-12">
                      <div className="md:col-span-8">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div>
                            <p className="tabular-nums text-3xl font-semibold tracking-[-0.04em] text-[#191421]">
                              {formatInr(priceRange.min)} –{" "}
                              {formatInr(priceRange.max)}
                            </p>
                            <p className="mt-1 text-xs text-[#645975]">
                              Published starting price range across{" "}
                              {categoryCounts.length} categories
                            </p>
                          </div>

                          <Link
                            href="/track"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#b5a4c8]/45 px-2.5 py-1 text-xs font-medium text-[#191421] hover:border-[#583E74]"
                          >
                            Track Page
                            <ExternalLink
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </Link>
                        </div>

                        <div className="mt-6">
                          <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#F4F1F8]">
                            {categoryCounts.map(([cat, count], idx) => (
                              <div
                                key={cat}
                                style={{
                                  width: `${(count / Math.max(items.length, 1)) * 100}%`,
                                  backgroundColor:
                                    BAR_COLORS[idx % BAR_COLORS.length],
                                }}
                                title={`${cat}: ${count}`}
                              />
                            ))}
                          </div>
                          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                            {categoryCounts.map(([cat, count], idx) => (
                              <span
                                key={cat}
                                className="inline-flex items-center gap-1.5 text-xs text-[#645975]"
                              >
                                <span
                                  className="h-2.5 w-2.5 rounded-sm"
                                  style={{
                                    backgroundColor:
                                      BAR_COLORS[idx % BAR_COLORS.length],
                                  }}
                                />
                                <span>{cat}</span>
                                <span className="tabular-nums font-medium text-[#191421]">
                                  ({count})
                                </span>
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3 border-t border-[#b5a4c8]/25 pt-4 md:col-span-4 md:grid-cols-1 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                        <div>
                          <p className="text-xs text-[#645975]">
                            Active Orders
                          </p>
                          <p className="tabular-nums mt-0.5 text-xl font-semibold tracking-[-0.03em] text-[#191421]">
                            {activeOrders.length}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-[#645975]">
                            Ready for Pickup
                          </p>
                          <p className="tabular-nums mt-0.5 text-xl font-semibold tracking-[-0.03em] text-[#583E74]">
                            {readyOrdersCount}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-[#645975]">
                            Shown Rates
                          </p>
                          <p className="tabular-nums mt-0.5 text-xl font-semibold tracking-[-0.03em] text-[#191421]">
                            {activeCount}
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Active Orders Snapshot */}
                  <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-semibold tracking-[-0.02em] text-[#191421]">
                          Active Shop Queue
                        </h2>
                        <p className="text-xs text-[#645975]">
                          Latest garments currently in progress
                        </p>
                      </div>
                      {can("orders") ? (
                        <button
                          type="button"
                          onClick={() => navigateTo("orders")}
                          className="rounded-xl bg-[#583E74] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#462F5E]"
                        >
                          Manage orders
                        </button>
                      ) : null}
                    </div>

                    {activeOrders.length === 0 ? (
                      <p className="mt-4 rounded-xl bg-[#F4F1F8] p-5 text-center text-xs text-[#645975]">
                        No active orders yet. Click &ldquo;+ New order&rdquo; to
                        log a garment and generate a tracking ID.
                      </p>
                    ) : (
                      <div className="mt-4 divide-y divide-[#b5a4c8]/25">
                        {activeOrders.slice(0, 4).map((ord) => (
                          <button
                            key={ord.id}
                            type="button"
                            onClick={() => navigateTo("orders")}
                            className="flex w-full items-center justify-between gap-4 py-3 text-left transition-colors hover:bg-[#FAF8FC]"
                          >
                            <div>
                              <p className="text-sm font-medium text-[#191421]">
                                <span className="tabular-nums font-semibold text-[#583E74]">
                                  #{ord.orderCode}
                                </span>{" "}
                                · {ord.customerName}
                              </p>
                              <p className="text-xs text-[#645975]">
                                {ord.workType}
                                {ord.dueDate
                                  ? ` · Due ${formatDisplayDate(ord.dueDate)}`
                                  : ""}
                              </p>
                            </div>
                            <span className="rounded-full bg-[#F4F1F8] px-2.5 py-1 text-[11px] font-semibold text-[#583E74]">
                              {getStageMeta(ord.stage).label}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Compact Rate Categories Summary */}
                  <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-semibold tracking-[-0.02em] text-[#191421]">
                          Rate Categories
                        </h2>
                        <p className="text-xs text-[#645975]">
                          Select a category to edit individual starting rates
                        </p>
                      </div>
                      {can("prices") ? (
                        <button
                          type="button"
                          onClick={() => navigateTo("prices", "All")}
                          className="rounded-xl border border-[#b5a4c8]/45 px-3.5 py-1.5 text-xs font-medium text-[#191421] hover:border-[#583E74]"
                        >
                          Manage prices
                        </button>
                      ) : null}
                    </div>

                    <div className="mt-4 divide-y divide-[#b5a4c8]/25">
                      {categoryCounts.map(([cat, count], idx) => {
                        const catItems = items.filter(
                          (item) => item.category === cat
                        );
                        const minCatPrice = Math.min(
                          ...catItems.map((i) => i.startingPrice)
                        );
                        const maxCatPrice = Math.max(
                          ...catItems.map((i) => i.startingPrice)
                        );

                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => navigateTo("prices", cat)}
                            className="flex w-full items-center justify-between gap-4 py-3.5 text-left transition-colors hover:bg-[#FAF8FC]"
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className="h-3 w-3 shrink-0 rounded-sm"
                                style={{
                                  backgroundColor:
                                    BAR_COLORS[idx % BAR_COLORS.length],
                                }}
                              />
                              <div>
                                <p className="text-sm font-medium text-[#191421]">
                                  {cat}
                                </p>
                                <p className="tabular-nums text-xs text-[#645975]">
                                  {count} {count === 1 ? "option" : "options"}
                                </p>
                              </div>
                            </div>

                            <div className="text-right">
                              <p className="tabular-nums text-sm font-semibold text-[#191421]">
                                {minCatPrice === maxCatPrice
                                  ? formatInr(minCatPrice)
                                  : `${formatInr(minCatPrice)} – ${formatInr(maxCatPrice)}`}
                              </p>
                              <p className="text-[11px] font-medium text-[#583E74]">
                                Edit →
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </>
              ) : null}

              {section === "orders" && can("orders") ? (
                <OrdersManager
                  orders={orders}
                  searchQuery={searchQuery}
                  onOpenNewOrder={() => openNewOrderModal(null)}
                />
              ) : null}

              {section === "prices" && can("prices") ? (
                <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <h1 className="text-lg font-semibold tracking-[-0.025em] text-[#191421]">
                        Starting Price List ({filteredItems.length})
                      </h1>
                      <p className="text-xs text-[#645975]">
                        Edits saved here update the public website immediately.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddPriceModal(true)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#583E74] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#462F5E]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add price
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory("All")}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                        selectedCategory === "All"
                          ? "bg-[#583E74] text-white"
                          : "bg-[#F4F1F8] text-[#645975] hover:text-[#191421]"
                      }`}
                    >
                      All
                    </button>
                    {categoryCounts.map(([cat]) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                          selectedCategory === cat
                            ? "bg-[#583E74] text-white"
                            : "bg-[#F4F1F8] text-[#645975] hover:text-[#191421]"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="mt-5 space-y-3">
                    {filteredItems.length === 0 ? (
                      <p className="rounded-xl bg-[#F4F1F8] p-6 text-center text-sm text-[#645975]">
                        No pricing items match your current filter.
                      </p>
                    ) : (
                      filteredItems.map((item) => (
                        <PriceRowEditor key={item.id} item={item} />
                      ))
                    )}
                  </div>
                </section>
              ) : null}

              {section === "inquiries" && can("inquiries") ? (
                <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
                  <h1 className="text-lg font-semibold tracking-[-0.025em] text-[#191421]">
                    Customer Quote Requests ({filteredInquiries.length})
                  </h1>
                  <p className="mt-0.5 text-xs text-[#645975]">
                    Convert confirmed requests directly into tracked orders.
                  </p>

                  {filteredInquiries.length === 0 ? (
                    <div className="mt-5 rounded-xl bg-[#F4F1F8] p-8 text-center text-sm text-[#645975]">
                      No quote requests yet. Submissions from the landing page
                      appear here automatically.
                    </div>
                  ) : (
                    <div className="mt-5 divide-y divide-[#b5a4c8]/25">
                      {filteredInquiries.map((inq) => {
                        const digits = inq.phone.replace(/\D/g, "");
                        const waTarget =
                          digits.length === 10 ? `91${digits}` : digits;
                        const waHref = `https://wa.me/${waTarget}?text=${encodeURIComponent(
                          `Hello ${inq.customerName}, thank you for contacting ${SHOP_INFO.name} regarding ${inq.workType}.`
                        )}`;

                        return (
                          <div
                            key={inq.id}
                            className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                          >
                            <div className="flex items-start gap-3.5">
                              {inq.referenceImageUrl ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={inq.referenceImageUrl}
                                  alt={`Reference from ${inq.customerName}`}
                                  className="h-14 w-14 shrink-0 rounded-xl border border-[#b5a4c8]/40 object-cover"
                                />
                              ) : null}

                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-sm font-semibold text-[#191421]">
                                    {inq.customerName}{" "}
                                    <span className="tabular-nums font-normal text-[#645975]">
                                      · {inq.phone}
                                    </span>
                                  </p>
                                  {inq.status === "converted" ? (
                                    <span className="rounded-full bg-[#b5a4c8]/30 px-2 py-0.5 text-[10px] font-semibold text-[#462F5E]">
                                      Order Created
                                    </span>
                                  ) : null}
                                </div>

                                <p className="mt-0.5 text-xs font-medium text-[#583E74]">
                                  {inq.workType}
                                  {inq.neededBy
                                    ? ` · Needed by: ${inq.neededBy}`
                                    : ""}
                                </p>
                                {inq.notes ? (
                                  <p className="mt-1 text-xs text-[#645975]">
                                    {inq.notes}
                                  </p>
                                ) : null}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {inq.status !== "converted" && can("orders") ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    openNewOrderModal({
                                      inquiryId: inq.id,
                                      customerName: inq.customerName,
                                      phone: inq.phone,
                                      workType: inq.workType,
                                      dueDate: inq.neededBy,
                                      designNotes: inq.notes,
                                      referenceImageUrl: inq.referenceImageUrl,
                                    })
                                  }
                                  className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-[#583E74] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#462F5E]"
                                >
                                  Convert to Order
                                </button>
                              ) : null}

                              <a
                                href={waHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#b5a4c8]/45 px-3.5 py-1.5 text-xs font-medium text-[#191421] hover:border-[#583E74]"
                              >
                                <MessageCircle
                                  className="h-3.5 w-3.5 text-[#583E74]"
                                  aria-hidden="true"
                                />
                                Reply
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              ) : null}

              {section === "gallery" && can("gallery") ? (
                <GalleryManager items={galleryItems} />
              ) : null}

              {section === "designs" && can("designs") ? (
                <DesignsManager items={designs} />
              ) : null}

              {section === "reviews" && can("reviews") ? (
                <ReviewsManager items={reviews} />
              ) : null}

              {section === "team" && currentAdmin.isSuperAdmin ? (
                <TeamManager users={adminUsers} />
              ) : null}

              {section === "shop" && can("overview") ? (
                <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
                  <h1 className="text-lg font-semibold tracking-[-0.025em] text-[#191421]">
                    Shop Details
                  </h1>
                  <dl className="mt-5 divide-y divide-[#b5a4c8]/25 text-sm">
                    <div className="flex justify-between py-3">
                      <dt className="text-[#645975]">Shop Name</dt>
                      <dd className="font-medium text-[#191421]">
                        {SHOP_INFO.name}
                      </dd>
                    </div>
                    <div className="flex justify-between py-3">
                      <dt className="text-[#645975]">Location</dt>
                      <dd className="font-medium text-[#191421]">
                        {SHOP_INFO.city}, {SHOP_INFO.state}
                      </dd>
                    </div>
                    <div className="flex justify-between py-3">
                      <dt className="text-[#645975]">Phone &amp; WhatsApp</dt>
                      <dd className="tabular-nums font-medium text-[#191421]">
                        +91 {SHOP_INFO.phoneDisplay}
                      </dd>
                    </div>
                    <div className="flex justify-between py-3">
                      <dt className="text-[#645975]">Machine</dt>
                      <dd className="font-medium text-[#191421]">
                        {SHOP_INFO.machineName} (12-Needle, 20×48″)
                      </dd>
                    </div>
                  </dl>
                </section>
              ) : null}
            </div>

            <aside className="space-y-5 xl:col-span-4">
              <div className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-[#191421]">
                      Shop Pass
                    </h2>
                    <p className="text-xs text-[#645975]">Quick actions</p>
                  </div>
                  {can("prices") ? (
                    <button
                      type="button"
                      onClick={() => setShowAddPriceModal(true)}
                      className="rounded-lg border border-[#b5a4c8]/45 px-2.5 py-1 text-xs font-medium text-[#191421] hover:border-[#583E74]"
                    >
                      + Add price
                    </button>
                  ) : null}
                </div>

                <div className="mt-4 rounded-2xl bg-gradient-to-br from-[#C8B9D9] via-[#b5a4c8] to-[#9882B3] p-5 text-[#191421]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] opacity-85">
                      {SHOP_INFO.city}
                    </span>
                    <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-semibold text-[#462F5E]">
                      12-Needle
                    </span>
                  </div>
                  <p className="mt-5 text-lg font-semibold tracking-[-0.025em]">
                    {SHOP_INFO.name}
                  </p>
                  <p className="tabular-nums mt-1 text-xs font-medium opacity-85">
                    +91 {SHOP_INFO.phoneDisplay} · {SHOP_INFO.machineName}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                  {can("orders") ? (
                    <button
                      type="button"
                      onClick={() => openNewOrderModal(null)}
                      className="flex flex-col items-center gap-1.5 rounded-xl bg-[#F4F1F8] p-2.5 text-[11px] font-medium text-[#191421] hover:bg-[#E8E1F0]"
                    >
                      <Plus className="h-4 w-4 text-[#583E74]" aria-hidden="true" />
                      <span>Order</span>
                    </button>
                  ) : null}

                  {can("prices") ? (
                    <button
                      type="button"
                      onClick={() => navigateTo("prices", "All")}
                      className="flex flex-col items-center gap-1.5 rounded-xl bg-[#F4F1F8] p-2.5 text-[11px] font-medium text-[#191421] hover:bg-[#E8E1F0]"
                    >
                      <Tag className="h-4 w-4 text-[#583E74]" aria-hidden="true" />
                      <span>Prices</span>
                    </button>
                  ) : null}

                  <a
                    href={buildWhatsAppUrl(
                      `Hello from ${SHOP_INFO.name} Admin.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center gap-1.5 rounded-xl bg-[#F4F1F8] p-2.5 text-[11px] font-medium text-[#191421] hover:bg-[#E8E1F0]"
                  >
                    <MessageCircle
                      className="h-4 w-4 text-[#583E74]"
                      aria-hidden="true"
                    />
                    <span>WhatsApp</span>
                  </a>

                  <Link
                    href="/track"
                    className="flex flex-col items-center gap-1.5 rounded-xl bg-[#F4F1F8] p-2.5 text-[11px] font-medium text-[#191421] hover:bg-[#E8E1F0]"
                  >
                    <ExternalLink
                      className="h-4 w-4 text-[#583E74]"
                      aria-hidden="true"
                    />
                    <span>Track</span>
                  </Link>
                </div>
              </div>

              {can("inquiries") ? (
                <div className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-[#191421]">
                      Recent Quote Requests
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigateTo("inquiries")}
                      className="text-xs font-medium text-[#645975] hover:text-[#191421]"
                    >
                      See all
                    </button>
                  </div>

                  {filteredInquiries.length === 0 ? (
                    <p className="mt-4 rounded-xl bg-[#F4F1F8] p-4 text-xs leading-relaxed text-[#645975]">
                      No quote requests yet. Customer submissions from the
                      landing page will show up here.
                    </p>
                  ) : (
                    <div className="mt-3 divide-y divide-[#b5a4c8]/25">
                      {filteredInquiries.slice(0, 5).map((inq) => (
                        <div
                          key={inq.id}
                          className="flex items-center justify-between gap-3 py-3"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F4F1F8] text-xs font-semibold text-[#583E74]">
                              {inq.customerName.slice(0, 2).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[#191421]">
                                {inq.customerName}
                              </p>
                              <p className="truncate text-[11px] text-[#645975]">
                                {inq.workType}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => navigateTo("inquiries")}
                            className="shrink-0 rounded-lg border border-[#b5a4c8]/45 px-2.5 py-1 text-[11px] font-medium text-[#191421] hover:border-[#583E74]"
                          >
                            Open
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}
            </aside>
          </div>
        </main>
      </div>

      {orderModalOpen ? (
        <NewOrderModal
          nextOrderCode={nextOrderCode}
          workOptions={workOptions}
          designs={designs}
          prefill={orderPrefill}
          onClose={() => {
            setOrderModalOpen(false);
            setOrderPrefill(null);
          }}
        />
      ) : null}

      {showAddPriceModal ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-price-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#191421]/35 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#b5a4c8]/40 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2
                id="add-price-title"
                className="text-lg font-semibold tracking-[-0.025em] text-[#191421]"
              >
                Add New Work Price
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowAddPriceModal(false)}
                className="rounded-lg p-1.5 text-[#645975] hover:bg-[#F4F1F8]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form
              key={formKey}
              action={handleCreatePrice}
              className="mt-5 space-y-4"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                    Category
                  </label>
                  <input
                    name="category"
                    required
                    placeholder="e.g. Bridal Blouses"
                    className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                    Work Name
                  </label>
                  <input
                    name="workName"
                    required
                    placeholder="e.g. Aari + Machine Bridal"
                    className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                    Starting Price (₹)
                  </label>
                  <input
                    name="startingPrice"
                    type="number"
                    min={50}
                    step={10}
                    required
                    placeholder="1500"
                    className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                    Unit
                  </label>
                  <input
                    name="priceUnit"
                    required
                    defaultValue="per blouse"
                    className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                    Order
                  </label>
                  <input
                    name="sortOrder"
                    type="number"
                    min={0}
                    defaultValue={(items[items.length - 1]?.sortOrder ?? 0) + 1}
                    className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                  Short Note (Optional)
                </label>
                <input
                  name="notes"
                  placeholder="Short 1-line detail shown on storefront"
                  className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
                />
              </div>

              {createError ? (
                <p className="text-xs font-medium text-red-600">
                  {createError}
                </p>
              ) : null}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddPriceModal(false)}
                  className="rounded-xl border border-[#b5a4c8]/40 px-4 py-2 text-sm font-medium text-[#645975] hover:text-[#191421]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-[#583E74] px-5 py-2 text-sm font-medium text-white hover:bg-[#462F5E] disabled:opacity-60"
                >
                  {isPending ? "Adding..." : "Save Price"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
