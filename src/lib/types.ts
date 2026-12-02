export type Store = { id: string; owner_id: string; slug: string; name: string; whatsapp: string; instagram: string; logo_url: string; cover_url: string; open_text: string; info: string[]; payments: string[] };
export type Category = { id: string; store_id: string; name: string; position: number };
export type Product = { id: string; store_id: string; category_id: string | null; name: string; description: string; price: number; image_url: string; active: boolean; position: number };
