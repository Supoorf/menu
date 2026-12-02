export type Hours = Record<string, { open: string; close: string } | null>;
export type Store = {
  id: string; owner_id: string; slug: string; name: string; whatsapp: string; instagram: string; logo_url: string; cover_url: string;
  open_text: string; info: string[]; payments: string[]; service_types: string[]; hours: Hours; min_order: number; delivery_fee: number; accepting_orders: boolean; suspended: boolean; custom_domain: string | null; domain_verified: boolean; theme: Record<string, unknown>;
};
export type Category = { id: string; store_id: string; name: string; position: number };
export type Product = { id: string; store_id: string; category_id: string | null; name: string; description: string; price: number; image_url: string; active: boolean; position: number; stock: number | null };
export type OptionGroup = { id: string; store_id: string; name: string; min_select: number; max_select: number; position: number };
export type Option = { id: string; group_id: string; name: string; price_delta: number; active: boolean; position: number };
export type Zone = { id: string; store_id: string; name: string; fee: number; position: number };
export type Coupon = { id: string; store_id: string; code: string; kind: "percent" | "fixed"; value: number; min_order: number; max_uses: number | null; used: number; active: boolean };
export type OrderItem = { id: string; name: string; unit_price: number; qty: number; options: { group: string; name: string; price: number }[]; notes: string };
export type OrderStatus = "pending" | "preparing" | "out" | "done" | "rejected";
export type Order = {
  id: string; number: number; customer_name: string; customer_phone: string; service_type: "delivery" | "pickup"; address: string; zone_name: string;
  payment_method: string; change_for: number | null; notes: string; subtotal: number; delivery_fee: number; discount: number; total: number;
  coupon_code: string; status: OrderStatus; paid: boolean; created_at: string; order_items: OrderItem[];
};
