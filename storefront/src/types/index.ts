export interface ProductVariant {
  id: string
  name: string
  priceDelta: number
}

export interface StoreSearchResult {
  name: string
  slug: string
}

export interface ProductExtra {
  id: string
  name: string
  price: number
}

export type ProductBadge = "mais_pedido" | "promocao" | "novo"

export interface Product {
  id: string
  name: string
  description: string | null
  imageUrl: string | null
  basePrice: number | null
  badge: ProductBadge | null
  // Ingredientes padrão que o cliente pode tirar. Respostas antigas podem não trazer: tratar como [].
  ingredients?: string[]
  variants: ProductVariant[]
  extras: ProductExtra[]
}

export interface CategorySize {
  id: string
  name: string
  price: number
  maxFlavors: number
}

export interface CategoryCrust {
  id: string
  name: string
  priceDelta: number
}

export interface Category {
  id: string
  name: string
  sortOrder: number
  products: Product[]
  sizes: CategorySize[]
  crusts: CategoryCrust[]
}

export interface BusinessHoursDay {
  dayOfWeek: number
  isClosed: boolean
  opensAt: string | null
  closesAt: string | null
}

export interface Tenant {
  id: string
  name: string
  slug: string
  phone: string | null
  deliveryFee: number
  logoUrl: string | null
  bannerUrl: string | null
  faviconUrl: string | null
  description: string | null
  address: string | null
  instagramUrl: string | null
  pixKey: string | null
  minimumOrderValue: number
  businessHours: BusinessHoursDay[] | null
  effectivePlan: "completo" | "basico"
  // Loja de demonstração (landing). Respostas antigas podem não trazer.
  isDemo?: boolean
}

export interface StoreMenu {
  tenant: Tenant
  categories: Category[]
}

export type PaymentMethod = "pix_manual" | "na_entrega"

export interface CartItem {
  key: string
  productId?: string
  productName?: string
  categoryName: string
  variantId?: string
  variantName?: string
  categorySizeId?: string
  categorySizeName?: string
  categoryCrustId?: string
  categoryCrustName?: string
  flavorProductIds?: string[]
  flavorProductNames?: string[]
  extraIds?: string[]
  extraNames?: string[]
  // Ingredientes que o cliente tirou, na ordem do produto. Não mudam o preço.
  removedIngredients?: string[]
  unitPrice: number
  quantity: number
  note?: string
  imageUrl: string | null
}

export type CreateOrderItemInput =
  | {
      productId: string
      variantId?: string
      extraIds?: string[]
      quantity: number
      note?: string
    }
  | {
      categorySizeId: string
      flavorProductIds: string[]
      categoryCrustId?: string
      quantity: number
      note?: string
    }

export interface CreateOrderPayload {
  customerName: string
  customerPhone: string
  address: string
  paymentMethod: PaymentMethod
  items: CreateOrderItemInput[]
}

export interface OrderItemFlavorResult {
  id: string
  productId: string
  productName: string
}

export interface OrderItemExtraResult {
  id: string
  productExtraId: string
  name: string
  price: number
}

export interface OrderItemResult {
  id: string
  quantity: number
  unitPrice: number
  note: string | null
  product: { id: string; name: string } | null
  variant: { id: string; name: string } | null
  categorySize: { id: string; name: string; category: { name: string } } | null
  categoryCrust: { id: string; name: string } | null
  flavors: OrderItemFlavorResult[]
  extras: OrderItemExtraResult[]
}

export interface Order {
  id: string
  tenantId: string
  customerId?: string | null
  customerName: string
  customerPhone: string
  address: string
  status: string
  subtotal: number
  deliveryFee: number
  total: number
  paymentMethod: PaymentMethod
  createdAt: string
  items: OrderItemResult[]
}

export interface LoyaltyInfo {
  customerPhone: string
  points: number
  updatedAt: string | null
}

export interface Customer {
  id: string
  name: string
  phone: string
  email: string | null
}

export interface Address {
  id: string
  customerId: string
  label: string | null
  street: string
  number: string
  complement: string | null
  neighborhood: string | null
  city: string | null
  isDefault: boolean
}

export interface CustomerAuthResult {
  token: string
  customer: Customer
}

export interface RegisterCustomerPayload {
  name: string
  phone: string
  email?: string
  password: string
}

export interface LoginCustomerPayload {
  phone: string
  password: string
}

export interface AddressPayload {
  label?: string
  street: string
  number: string
  complement?: string
  neighborhood?: string
  city?: string
  isDefault?: boolean
}

export type CanceledBy = "customer" | "store"

export interface CustomerOrder {
  id: string
  customerName: string
  customerPhone: string
  address: string
  status: string
  subtotal: number
  deliveryFee: number
  total: number
  paymentMethod: PaymentMethod
  cancelReason: string | null
  canceledBy: CanceledBy | null
  createdAt: string
  updatedAt: string
  items: OrderItemResult[]
}
