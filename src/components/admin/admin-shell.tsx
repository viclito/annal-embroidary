"use client";

import {
  createContext,
  Suspense,
  useContext,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Bell,
  ChevronDown,
  ClipboardList,
  ExternalLink,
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
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { logoutAdminAction } from "@/actions/admin-auth";
import { createPricingItemAction } from "@/actions/pricing";
import {
  NewOrderModal,
  type OrderPrefill,
} from "@/components/admin/new-order-modal";
import type {
  AdminPermission,
  DesignItem,
  Inquiry,
} from "@/db/schema";
import type { AdminSessionUser } from "@/lib/auth";
import type { CustomerSummary } from "@/lib/customers";
import type { AdminSidebarCounts } from "@/lib/orders";
import { buildWhatsAppUrl, SHOP_INFO } from "@/lib/whatsapp";

interface AdminModalContextValue {
  openNewOrderModal: (prefill?: OrderPrefill | null) => void;
  openAddPriceModal: () => void;
}

const AdminModalContext = createContext<AdminModalContextValue>({
  openNewOrderModal: () => {},
  openAddPriceModal: () => {},
});

export function useAdminModals() {
  return useContext(AdminModalContext);
}

function AdminSearchInput({ canOrders }: { canOrders: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [val, setVal] = useState(searchParams.get("q") ?? "");

  function applySearch(next: string) {
    setVal(next);
    const searchableRoute =
      pathname.startsWith("/admin/orders") ||
      pathname.startsWith("/admin/customers") ||
      pathname.startsWith("/admin/prices") ||
      pathname.startsWith("/admin/quotes");

    if (searchableRoute) {
      const params = new URLSearchParams(searchParams.toString());
      if (next.trim()) {
        params.set("q", next);
      } else {
        params.delete("q");
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && canOrders && !pathname.startsWith("/admin/orders")) {
      const q = val.trim();
      router.push(
        q ? `/admin/orders?q=${encodeURIComponent(q)}` : "/admin/orders"
      );
    }
  }

  return (
    <div className="relative flex-1 max-w-md">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E73AC]"
        aria-hidden="true"
      />
      <input
        type="search"
        value={val}
        onChange={(e) => applySearch(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Quick search orders, customers, prices, quotes"
        aria-label="Quick search"
        className="w-full rounded-xl border border-[#b5a4c8]/35 bg-white py-2 pl-9 pr-3 text-sm text-[#191421] placeholder:text-[#8E73AC] focus:border-[#583E74] focus:outline-none"
      />
    </div>
  );
}

function PricesSubNav({
  categoryCounts,
  pricesTotal,
  onNavigate,
}: {
  categoryCounts: Array<[string, number]>;
  pricesTotal: number;
  onNavigate: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeCat = searchParams.get("category") ?? "All";
  const onPrices = pathname.startsWith("/admin/prices");

  return (
    <div className="ml-5 mt-1 space-y-0.5 border-l border-[#b5a4c8]/40 pl-3">
      <Link
        href="/admin/prices"
        onClick={onNavigate}
        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
          onPrices && activeCat === "All"
            ? "text-[#191421]"
            : "text-[#645975] hover:text-[#191421]"
        }`}
      >
        <span>All categories</span>
        <span className="tabular-nums rounded-full bg-[#583E74] px-1.5 py-0.5 text-[10px] text-white">
          {pricesTotal}
        </span>
      </Link>
      {categoryCounts.map(([cat, count]) => (
        <Link
          key={cat}
          href={`/admin/prices?category=${encodeURIComponent(cat)}`}
          onClick={onNavigate}
          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
            onPrices && activeCat === cat
              ? "text-[#191421]"
              : "text-[#645975] hover:text-[#191421]"
          }`}
        >
          <span className="truncate pr-2">{cat}</span>
          <span className="tabular-nums text-[11px] text-[#8E73AC]">
            {count}
          </span>
        </Link>
      ))}
    </div>
  );
}

export function AdminShell({
  currentAdmin,
  counts,
  recentInquiries,
  nextOrderCode,
  workOptions,
  designs,
  customers,
  children,
}: {
  currentAdmin: AdminSessionUser;
  counts: AdminSidebarCounts;
  recentInquiries: Inquiry[];
  nextOrderCode: string;
  workOptions: string[];
  designs: DesignItem[];
  customers: CustomerSummary[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [pricesExpanded, setPricesExpanded] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderPrefill, setOrderPrefill] = useState<OrderPrefill | null>(null);
  const [showAddPriceModal, setShowAddPriceModal] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const can = (perm: AdminPermission) =>
    currentAdmin.isSuperAdmin || currentAdmin.permissions.includes(perm);

  const isExact = (href: string) => pathname === href;
  const isPrefix = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  function openNewOrderModal(prefill: OrderPrefill | null = null) {
    setOrderPrefill(prefill);
    setOrderModalOpen(true);
  }

  function openAddPriceModal() {
    setCreateError(null);
    setShowAddPriceModal(true);
  }

  function handleCreatePrice(formData: FormData) {
    setCreateError(null);
    startTransition(async () => {
      const res = await createPricingItemAction(formData);
      if (res.ok) {
        setFormKey((k) => k + 1);
        setShowAddPriceModal(false);
        router.refresh();
      } else {
        setCreateError(res.error ?? "Could not add item");
      }
    });
  }

  const closeMobile = () => setMobileMenuOpen(false);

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
            <Link
              href="/admin"
              onClick={closeMobile}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isExact("/admin")
                  ? "bg-[#b5a4c8]/28 text-[#191421]"
                  : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
              } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
            >
              <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!sidebarCollapsed ? <span>Dashboard</span> : null}
            </Link>
          ) : null}

          {can("orders") ? (
            <>
              <Link
                href="/admin/orders"
                onClick={closeMobile}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isPrefix("/admin/orders")
                    ? "bg-[#b5a4c8]/28 text-[#191421]"
                    : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
                } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
              >
                <span className="flex items-center gap-3">
                  <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!sidebarCollapsed ? <span>Orders</span> : null}
                </span>
                {!sidebarCollapsed && counts.activeOrdersCount > 0 ? (
                  <span className="tabular-nums rounded-full bg-[#583E74] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {counts.activeOrdersCount}
                  </span>
                ) : null}
              </Link>

              <Link
                href="/admin/customers"
                onClick={closeMobile}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isPrefix("/admin/customers")
                    ? "bg-[#b5a4c8]/28 text-[#191421]"
                    : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
                } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
              >
                <span className="flex items-center gap-3">
                  <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!sidebarCollapsed ? <span>Customers</span> : null}
                </span>
                {!sidebarCollapsed && counts.customersCount > 0 ? (
                  <span className="tabular-nums text-[11px] text-[#8E73AC]">
                    {counts.customersCount}
                  </span>
                ) : null}
              </Link>
            </>
          ) : null}

          {can("prices") ? (
            <div>
              <div className="flex items-center">
                <Link
                  href="/admin/prices"
                  onClick={closeMobile}
                  className={`flex flex-1 items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    isPrefix("/admin/prices")
                      ? "bg-[#b5a4c8]/28 text-[#191421]"
                      : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
                  } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
                >
                  <span className="flex items-center gap-3">
                    <Tag className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!sidebarCollapsed ? <span>Starting Prices</span> : null}
                  </span>
                </Link>
                {!sidebarCollapsed ? (
                  <button
                    type="button"
                    aria-label="Toggle price categories"
                    onClick={() => setPricesExpanded((v) => !v)}
                    className="rounded-lg p-1.5 text-[#645975] hover:bg-[#F4F1F8]"
                  >
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${
                        pricesExpanded ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                ) : null}
              </div>

              {!sidebarCollapsed && pricesExpanded ? (
                <Suspense fallback={null}>
                  <PricesSubNav
                    categoryCounts={counts.categoryCounts}
                    pricesTotal={counts.pricesTotal}
                    onNavigate={closeMobile}
                  />
                </Suspense>
              ) : null}
            </div>
          ) : null}

          {can("inquiries") ? (
            <Link
              href="/admin/quotes"
              onClick={closeMobile}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isPrefix("/admin/quotes")
                  ? "bg-[#b5a4c8]/28 text-[#191421]"
                  : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
              } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
            >
              <span className="flex items-center gap-3">
                <Inbox className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed ? <span>Quote Requests</span> : null}
              </span>
              {!sidebarCollapsed && counts.inquiriesCount > 0 ? (
                <span className="tabular-nums rounded-full bg-[#583E74] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {counts.inquiriesCount}
                </span>
              ) : null}
            </Link>
          ) : null}

          {can("gallery") ? (
            <Link
              href="/admin/gallery"
              onClick={closeMobile}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isPrefix("/admin/gallery")
                  ? "bg-[#b5a4c8]/28 text-[#191421]"
                  : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
              } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
            >
              <span className="flex items-center gap-3">
                <Images className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed ? <span>Gallery</span> : null}
              </span>
              {!sidebarCollapsed && counts.galleryCount > 0 ? (
                <span className="tabular-nums text-[11px] text-[#8E73AC]">
                  {counts.galleryCount}
                </span>
              ) : null}
            </Link>
          ) : null}

          {can("designs") ? (
            <Link
              href="/admin/designs"
              onClick={closeMobile}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isPrefix("/admin/designs")
                  ? "bg-[#b5a4c8]/28 text-[#191421]"
                  : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
              } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
            >
              <span className="flex items-center gap-3">
                <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed ? <span>Designs</span> : null}
              </span>
              {!sidebarCollapsed && counts.designsCount > 0 ? (
                <span className="tabular-nums text-[11px] text-[#8E73AC]">
                  {counts.designsCount}
                </span>
              ) : null}
            </Link>
          ) : null}

          {can("reviews") ? (
            <Link
              href="/admin/reviews"
              onClick={closeMobile}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isPrefix("/admin/reviews")
                  ? "bg-[#b5a4c8]/28 text-[#191421]"
                  : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
              } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
            >
              <span className="flex items-center gap-3">
                <Star className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed ? <span>Reviews</span> : null}
              </span>
              {!sidebarCollapsed && counts.reviewsCount > 0 ? (
                <span className="tabular-nums text-[11px] text-[#8E73AC]">
                  {counts.reviewsCount}
                </span>
              ) : null}
            </Link>
          ) : null}

          {currentAdmin.isSuperAdmin ? (
            <Link
              href="/admin/team"
              onClick={closeMobile}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isPrefix("/admin/team")
                  ? "bg-[#b5a4c8]/28 text-[#191421]"
                  : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
              } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
            >
              <span className="flex items-center gap-3">
                <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed ? <span>Team &amp; Access</span> : null}
              </span>
              {!sidebarCollapsed && counts.pendingAdminsCount > 0 ? (
                <span className="tabular-nums rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {counts.pendingAdminsCount}
                </span>
              ) : null}
            </Link>
          ) : null}

          {can("overview") ? (
            <Link
              href="/admin/shop"
              onClick={closeMobile}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isPrefix("/admin/shop")
                  ? "bg-[#b5a4c8]/28 text-[#191421]"
                  : "text-[#645975] hover:bg-[#F4F1F8] hover:text-[#191421]"
              } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
            >
              <Store className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!sidebarCollapsed ? <span>Shop Info</span> : null}
            </Link>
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
    <AdminModalContext.Provider
      value={{ openNewOrderModal, openAddPriceModal }}
    >
      <div className="flex min-h-screen bg-[#F4F1F8]">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden shrink-0 border-r border-[#b5a4c8]/30 bg-white transition-all duration-200 lg:block ${
            sidebarCollapsed ? "w-[74px]" : "w-60"
          }`}
        >
          <div className="sticky top-0 h-screen overflow-y-auto">
            {sidebarContent}
          </div>
        </aside>

        {/* Mobile Sidebar Drawer */}
        {mobileMenuOpen ? (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
          >
            <div
              className="fixed inset-0 bg-[#191421]/30 backdrop-blur-xs"
              onClick={closeMobile}
            />
            <div className="relative z-10 h-full w-64 border-r border-[#b5a4c8]/30 bg-white">
              {sidebarContent}
            </div>
          </div>
        ) : null}

        {/* Main Shell */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-[#b5a4c8]/30 bg-[#F4F1F8]/95 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
              <div className="flex flex-1 items-center gap-3">
                <button
                  type="button"
                  aria-label="Open navigation"
                  onClick={() => setMobileMenuOpen(true)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#b5a4c8]/35 bg-white text-[#191421] lg:hidden"
                >
                  <Menu className="h-4 w-4" aria-hidden="true" />
                </button>

                <Suspense fallback={null}>
                  <AdminSearchInput canOrders={can("orders")} />
                </Suspense>
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                {currentAdmin.isSuperAdmin && counts.pendingAdminsCount > 0 ? (
                  <Link
                    href="/admin/team"
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
                  >
                    <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">
                      {counts.pendingAdminsCount} Admin Request
                      {counts.pendingAdminsCount > 1 ? "s" : ""}
                    </span>
                    <span className="sm:hidden">{counts.pendingAdminsCount}</span>
                  </Link>
                ) : null}

                {can("inquiries") ? (
                  <Link
                    href="/admin/quotes"
                    aria-label="View quote requests"
                    className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#b5a4c8]/35 bg-white text-[#191421] hover:border-[#583E74]"
                  >
                    <Bell className="h-4 w-4" aria-hidden="true" />
                    {counts.inquiriesCount > 0 ? (
                      <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#583E74]" />
                    ) : null}
                  </Link>
                ) : null}

                <div className="hidden items-center gap-2.5 rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-1.5 sm:flex">
                  {currentAdmin.avatarUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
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
              <div className="space-y-5 xl:col-span-8">{children}</div>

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
                        onClick={openAddPriceModal}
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
                      <Link
                        href="/admin/prices"
                        className="flex flex-col items-center gap-1.5 rounded-xl bg-[#F4F1F8] p-2.5 text-[11px] font-medium text-[#191421] hover:bg-[#E8E1F0]"
                      >
                        <Tag className="h-4 w-4 text-[#583E74]" aria-hidden="true" />
                        <span>Prices</span>
                      </Link>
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
                      <Link
                        href="/admin/quotes"
                        className="text-xs font-medium text-[#645975] hover:text-[#191421]"
                      >
                        See all
                      </Link>
                    </div>

                    {recentInquiries.length === 0 ? (
                      <p className="mt-4 rounded-xl bg-[#F4F1F8] p-4 text-xs leading-relaxed text-[#645975]">
                        No quote requests yet. Customer submissions from the
                        landing page will show up here.
                      </p>
                    ) : (
                      <div className="mt-3 divide-y divide-[#b5a4c8]/25">
                        {recentInquiries.slice(0, 5).map((inq) => (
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

                            <Link
                              href="/admin/quotes"
                              className="shrink-0 rounded-lg border border-[#b5a4c8]/45 px-2.5 py-1 text-[11px] font-medium text-[#191421] hover:border-[#583E74]"
                            >
                              Open
                            </Link>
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
            customers={customers}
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
                      defaultValue={counts.pricesTotal + 1}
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
    </AdminModalContext.Provider>
  );
}
