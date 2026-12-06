import { Router } from "express";
import multer from "multer";
import uploadConfig from "./config/multer.js";
import { importUpload } from "./config/importMulter.js";

import { validateSchema } from "./middlewares/ValidateSchema.js";
import { authenticate } from "./middlewares/Authenticate.js";
import { requireTenant, requireTenantAllowWaiter } from "./middlewares/RequireTenant.js";
import { requireActiveSubscription } from "./middlewares/RequireActiveSubscription.js";
import { authorize } from "./middlewares/Authorize.js";
import { authenticateCustomer } from "./middlewares/AuthenticateCustomer.js";
import { optionalAuthenticateCustomer } from "./middlewares/OptionalAuthenticateCustomer.js";
import { authRateLimiter, customerAccountRateLimiter, productImportRateLimiter, leadRateLimiter, publicOrderRateLimiter, storeSearchRateLimiter } from "./middlewares/RateLimit.js";

import { RegisterTenantController } from "./controllers/tenant/RegisterTenantController.js";
import { LoginTenantController } from "./controllers/tenant/LoginTenantController.js";
import { ForgotPasswordController } from "./controllers/auth/ForgotPasswordController.js";
import { ResetPasswordController } from "./controllers/auth/ResetPasswordController.js";
import { GetTenantController } from "./controllers/tenant/GetTenantController.js";
import { GetMyTenantController } from "./controllers/tenant/GetMyTenantController.js";
import { UpdateMyTenantController } from "./controllers/tenant/UpdateMyTenantController.js";
import { GetStoreMenuController } from "./controllers/tenant/GetStoreMenuController.js";
import { SearchStoresController } from "./controllers/tenant/SearchStoresController.js";
import { CreateCategoryController } from "./controllers/category/CreateCategoryController.js";
import { ListCategoriesController } from "./controllers/category/ListCategoriesController.js";
import { CreateProductController } from "./controllers/product/CreateProductController.js";
import { ListProductsController } from "./controllers/product/ListProductsController.js";
import { UpdateProductController } from "./controllers/product/UpdateProductController.js";
import { DeleteProductController } from "./controllers/product/DeleteProductController.js";
import { CreateProductVariantController } from "./controllers/product/CreateProductVariantController.js";
import { CreateProductExtraController } from "./controllers/product/CreateProductExtraController.js";
import { UpdateProductExtraController } from "./controllers/product/UpdateProductExtraController.js";
import { DeleteProductExtraController } from "./controllers/product/DeleteProductExtraController.js";
import { CreateCategorySizeController } from "./controllers/category/CreateCategorySizeController.js";
import { UpdateCategorySizeController } from "./controllers/category/UpdateCategorySizeController.js";
import { DeleteCategorySizeController } from "./controllers/category/DeleteCategorySizeController.js";
import { CreateCategoryCrustController } from "./controllers/category/CreateCategoryCrustController.js";
import { UpdateCategoryCrustController } from "./controllers/category/UpdateCategoryCrustController.js";
import { DeleteCategoryCrustController } from "./controllers/category/DeleteCategoryCrustController.js";
import { CreateOrderController } from "./controllers/order/CreateOrderController.js";
import { CreateManualOrderController } from "./controllers/order/CreateManualOrderController.js";
import { ListOrdersController } from "./controllers/order/ListOrdersController.js";
import { GetOrdersSummaryController } from "./controllers/order/GetOrdersSummaryController.js";
import { GetOrderDetailController } from "./controllers/order/GetOrderDetailController.js";
import { UpdateOrderStatusController } from "./controllers/order/UpdateOrderStatusController.js";
import { CreateOrderPushSubscriptionController } from "./controllers/order/CreateOrderPushSubscriptionController.js";
import { CreatePosSaleController } from "./controllers/pos/CreatePosSaleController.js";
import { ListPosSalesController } from "./controllers/pos/ListPosSalesController.js";
import { CancelPosSaleController } from "./controllers/pos/CancelPosSaleController.js";
import { OpenPosTableController } from "./controllers/pos/OpenPosTableController.js";
import { ListPosTablesController } from "./controllers/pos/ListPosTablesController.js";
import { GetPosTableController } from "./controllers/pos/GetPosTableController.js";
import { AddPosTableItemController } from "./controllers/pos/AddPosTableItemController.js";
import { UpdatePosTableItemController } from "./controllers/pos/UpdatePosTableItemController.js";
import { RemovePosTableItemController } from "./controllers/pos/RemovePosTableItemController.js";
import { ClosePosTableController } from "./controllers/pos/ClosePosTableController.js";
import { DiscardPosTableController } from "./controllers/pos/DiscardPosTableController.js";
import { CancelPosTableController } from "./controllers/pos/CancelPosTableController.js";
import { PayPosTableItemsController } from "./controllers/pos/PayPosTableItemsController.js";
import { UndoPosPaymentController } from "./controllers/pos/UndoPosPaymentController.js";
import { AddPosRoundController } from "./controllers/pos/AddPosRoundController.js";
import { GetPosRoundController } from "./controllers/pos/GetPosRoundController.js";
import { GetDashboardRevenueController } from "./controllers/dashboard/GetDashboardRevenueController.js";
import { GetDashboardSummaryController } from "./controllers/dashboard/GetDashboardSummaryController.js";
import { GetDashboardTopProductsController } from "./controllers/dashboard/GetDashboardTopProductsController.js";
import { GetLoyaltyPointsController } from "./controllers/loyalty/GetLoyaltyPointsController.js";
import { RegisterCustomerController } from "./controllers/customer/RegisterCustomerController.js";
import { LoginCustomerController } from "./controllers/customer/LoginCustomerController.js";
import { GetCustomerMeController } from "./controllers/customer/GetCustomerMeController.js";
import { ListAddressesController } from "./controllers/customer/ListAddressesController.js";
import { CreateAddressController } from "./controllers/customer/CreateAddressController.js";
import { UpdateAddressController } from "./controllers/customer/UpdateAddressController.js";
import { DeleteAddressController } from "./controllers/customer/DeleteAddressController.js";
import { ListCustomerOrdersController } from "./controllers/customer/ListCustomerOrdersController.js";
import { CancelCustomerOrderController } from "./controllers/customer/CancelCustomerOrderController.js";
import { PreviewProductImportController } from "./controllers/product/PreviewProductImportController.js";
import { ConfirmProductImportController } from "./controllers/product/ConfirmProductImportController.js";
import { ListFavoritesController } from "./controllers/customer/ListFavoritesController.js";
import { AddFavoriteController } from "./controllers/customer/AddFavoriteController.js";
import { RemoveFavoriteController } from "./controllers/customer/RemoveFavoriteController.js";
import { MergeFavoritesController } from "./controllers/customer/MergeFavoritesController.js";
import { ListAdminTenantsController } from "./controllers/admin/ListAdminTenantsController.js";
import { GetAdminTenantDetailController } from "./controllers/admin/GetAdminTenantDetailController.js";
import { UpsertSubscriptionController } from "./controllers/admin/UpsertSubscriptionController.js";
import { ListPlatformPaymentsController } from "./controllers/admin/ListPlatformPaymentsController.js";
import { CreatePlatformPaymentController } from "./controllers/admin/CreatePlatformPaymentController.js";
import { ListPlatformExpensesController } from "./controllers/admin/ListPlatformExpensesController.js";
import { CreatePlatformExpenseController } from "./controllers/admin/CreatePlatformExpenseController.js";
import { UpdatePlatformExpenseController } from "./controllers/admin/UpdatePlatformExpenseController.js";
import { DeletePlatformExpenseController } from "./controllers/admin/DeletePlatformExpenseController.js";
import { GetAdminRevenueController } from "./controllers/admin/GetAdminRevenueController.js";
import { GetAdminSummaryController } from "./controllers/admin/GetAdminSummaryController.js";
import { CreateLeadController } from "./controllers/lead/CreateLeadController.js";
import { ListLeadsController } from "./controllers/lead/ListLeadsController.js";
import { requireLandingKey } from "./middlewares/RequireLandingKey.js";
import { createLeadSchema, listLeadsSchema } from "./schemas/leadSchema.js";

import { tenantSchema, getTenantSchema, getStoreMenuSchema, updateMyTenantSchema, searchStoresSchema } from "./schemas/tenantSchema.js";
import { loginSchema } from "./schemas/loginShema.js";
import { forgotPasswordSchema, resetPasswordSchema } from "./schemas/authSchema.js";
import {
    createCategorySchema,
    updateCategorySchema,
    deleteCategorySchema,
    createCategorySizeSchema,
    updateCategorySizeSchema,
    deleteCategorySizeSchema,
    createCategoryCrustSchema,
    updateCategoryCrustSchema,
    deleteCategoryCrustSchema
} from "./schemas/categorySchema.js";
import {
    createProductSchema,
    listProductsSchema,
    updateProductSchema,
    deleteProductSchema,
    createProductVariantSchema,
    createProductExtraSchema,
    updateProductExtraSchema,
    deleteProductExtraSchema
} from "./schemas/productSchema.js";
import {
    createOrderSchema,
    listOrdersSchema,
    getOrdersSummarySchema,
    getOrderDetailSchema,
    updateOrderStatusSchema,
    createOrderPushSubscriptionSchema,
    createManualOrderSchema
} from "./schemas/orderSchema.js";
import {
    createPosSaleSchema,
    listPosSalesSchema,
    cancelPosSaleSchema,
    openPosTableSchema,
    getPosTableSchema,
    addPosTableItemSchema,
    updatePosTableItemSchema,
    removePosTableItemSchema,
    closePosTableSchema,
    discardPosTableSchema,
    cancelPosTableSchema,
    payPosTableItemsSchema,
    undoPosPaymentSchema,
    addPosRoundSchema,
    getPosRoundSchema,
    claimPosRoundPrintSchema,
    posRoundPrintedSchema
} from "./schemas/posSchema.js";
import { createWaiterSchema, removeWaiterSchema } from "./schemas/teamSchema.js";
import { ListPosMenuController } from "./controllers/pos/ListPosMenuController.js";
import { PosPrintController } from "./controllers/pos/PosPrintController.js";
import { WaiterController } from "./controllers/team/WaiterController.js";
import {
    getDashboardRevenueSchema,
    getDashboardSummarySchema,
    getDashboardTopProductsSchema
} from "./schemas/dashboardSchema.js";
import {
    getAdminTenantDetailSchema,
    upsertSubscriptionSchema,
    listPlatformPaymentsSchema,
    createPlatformPaymentSchema,
    listPlatformExpensesSchema,
    createPlatformExpenseSchema,
    updatePlatformExpenseSchema,
    deletePlatformExpenseSchema,
    getAdminRevenueSchema
} from "./schemas/adminSchema.js";
import { getLoyaltyPointsSchema } from "./schemas/loyaltySchema.js";
import {
    registerCustomerSchema,
    loginCustomerSchema,
    getCustomerMeSchema,
    listAddressesSchema,
    createAddressSchema,
    updateAddressSchema,
    deleteAddressSchema,
    listCustomerOrdersSchema,
    cancelCustomerOrderSchema,
    listFavoritesSchema,
    addFavoriteSchema,
    removeFavoriteSchema,
    mergeFavoritesSchema
} from "./schemas/customerSchema.js";
import { previewProductImportSchema, confirmProductImportSchema } from "./schemas/productImportSchema.js";
import { DeleteCategoryController } from "./controllers/category/DeleteCategoryController.js";
import { UpdateCategoryController } from "./controllers/category/UpdateCategoryController.js";

const router = Router();
const upload = multer(uploadConfig);

/* ---------------------------------------------------------------------------
 * Autenticação
 * ------------------------------------------------------------------------ */
router.post("/register", authRateLimiter, validateSchema(tenantSchema), new RegisterTenantController().handle);
router.post("/login", authRateLimiter, validateSchema(loginSchema), new LoginTenantController().handle);
router.post("/auth/forgot-password", authRateLimiter, validateSchema(forgotPasswordSchema), new ForgotPasswordController().handle);
router.post("/auth/reset-password", validateSchema(resetPasswordSchema), new ResetPasswordController().handle);

/* ---------------------------------------------------------------------------
 * Painel do lojista — tenantId sempre vem do JWT (req.auth), nunca da request
 * ------------------------------------------------------------------------ */
router.get("/tenant/me", authenticate, requireTenant, requireActiveSubscription, new GetMyTenantController().handle);
router.put(
    "/tenant/me",
    authenticate,
    requireTenant,
    requireActiveSubscription,
    authorize("store_owner"),
    upload.fields([
        { name: "logo", maxCount: 1 },
        { name: "banner", maxCount: 1 },
        { name: "favicon", maxCount: 1 }
    ]),
    validateSchema(updateMyTenantSchema),
    new UpdateMyTenantController().handle
);

/* ---------------------------------------------------------------------------
 * Rotas públicas da loja (cliente final, sem login) — identificadas pelo slug
 * ------------------------------------------------------------------------ */
router.get("/tenant/:slug", validateSchema(getTenantSchema), new GetTenantController().handle);
router.get("/stores/search", storeSearchRateLimiter, validateSchema(searchStoresSchema), new SearchStoresController().handle);
router.get("/store/:slug/menu", validateSchema(getStoreMenuSchema), new GetStoreMenuController().handle);
router.post("/store/:slug/orders", publicOrderRateLimiter, optionalAuthenticateCustomer, validateSchema(createOrderSchema), new CreateOrderController().handle);
router.post("/store/:slug/orders/:orderId/push-subscription", validateSchema(createOrderPushSubscriptionSchema), new CreateOrderPushSubscriptionController().handle);
router.get("/store/:slug/loyalty", validateSchema(getLoyaltyPointsSchema), new GetLoyaltyPointsController().handle);

/* ---------------------------------------------------------------------------
 * Conta do cliente final — login opcional. Convidado continua pedindo sem
 * conta; quem quiser pode se cadastrar e logar para salvar endereço e ver
 * "Meus Pedidos". Tenant sempre resolvido pelo slug da URL.
 * ------------------------------------------------------------------------ */
router.post("/store/:slug/customer/register", authRateLimiter, validateSchema(registerCustomerSchema), new RegisterCustomerController().handle);
router.post("/store/:slug/customer/login", authRateLimiter, validateSchema(loginCustomerSchema), new LoginCustomerController().handle);

router.get("/store/:slug/customer/me", authenticateCustomer, validateSchema(getCustomerMeSchema), new GetCustomerMeController().handle);

router.get("/store/:slug/customer/addresses", authenticateCustomer, validateSchema(listAddressesSchema), new ListAddressesController().handle);
router.post("/store/:slug/customer/addresses", authenticateCustomer, validateSchema(createAddressSchema), new CreateAddressController().handle);
router.put("/store/:slug/customer/addresses/:id", authenticateCustomer, validateSchema(updateAddressSchema), new UpdateAddressController().handle);
router.delete("/store/:slug/customer/addresses/:id", authenticateCustomer, validateSchema(deleteAddressSchema), new DeleteAddressController().handle);

router.get("/store/:slug/customer/orders", authenticateCustomer, validateSchema(listCustomerOrdersSchema), new ListCustomerOrdersController().handle);
router.patch("/store/:slug/customer/orders/:orderId/cancel", authenticateCustomer, validateSchema(cancelCustomerOrderSchema), new CancelCustomerOrderController().handle);

// Favoritos da conta. "merge" vem antes de ":productId" para não ser lido como id.
router.get("/store/:slug/customer/favorites", customerAccountRateLimiter, authenticateCustomer, validateSchema(listFavoritesSchema), new ListFavoritesController().handle);
router.post("/store/:slug/customer/favorites/merge", customerAccountRateLimiter, authenticateCustomer, validateSchema(mergeFavoritesSchema), new MergeFavoritesController().handle);
router.post("/store/:slug/customer/favorites/:productId", customerAccountRateLimiter, authenticateCustomer, validateSchema(addFavoriteSchema), new AddFavoriteController().handle);
router.delete("/store/:slug/customer/favorites/:productId", customerAccountRateLimiter, authenticateCustomer, validateSchema(removeFavoriteSchema), new RemoveFavoriteController().handle);

/* ---------------------------------------------------------------------------
 * Painel do lojista — tenantId sempre vem do JWT (req.auth), nunca da request
 * ------------------------------------------------------------------------ */
router.post("/categories", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(createCategorySchema), new CreateCategoryController().handle);
router.get("/categories", authenticate, requireTenant, requireActiveSubscription, new ListCategoriesController().handle);
router.put("/categories/:categoryId", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(updateCategorySchema), new UpdateCategoryController().handle);
router.delete("/categories/:categoryId", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(deleteCategorySchema), new DeleteCategoryController().handle);

router.post("/categories/:id/sizes", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(createCategorySizeSchema), new CreateCategorySizeController().handle);
router.put("/categories/:id/sizes/:sizeId", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(updateCategorySizeSchema), new UpdateCategorySizeController().handle);
router.delete("/categories/:id/sizes/:sizeId", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(deleteCategorySizeSchema), new DeleteCategorySizeController().handle);

router.post("/categories/:id/crusts", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(createCategoryCrustSchema), new CreateCategoryCrustController().handle);
router.put("/categories/:id/crusts/:crustId", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(updateCategoryCrustSchema), new UpdateCategoryCrustController().handle);
router.delete("/categories/:id/crusts/:crustId", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(deleteCategoryCrustSchema), new DeleteCategoryCrustController().handle);

// Importar/atualizar cardápio com IA (plano completo). O preview chama o Gemini e compara com o
// cadastro sem gravar nada; o confirm grava em lote, sem IA.
router.post("/products/import/preview", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), productImportRateLimiter, importUpload.single("file"), validateSchema(previewProductImportSchema), new PreviewProductImportController().handle);
router.post("/products/import/confirm", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(confirmProductImportSchema), new ConfirmProductImportController().handle);

router.post("/products", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), upload.single("file"), validateSchema(createProductSchema), new CreateProductController().handle);
router.get("/products", authenticate, requireTenant, requireActiveSubscription, validateSchema(listProductsSchema), new ListProductsController().handle);
router.put("/products/:id", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), upload.single("file"), validateSchema(updateProductSchema), new UpdateProductController().handle);
router.delete("/products/:id", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(deleteProductSchema), new DeleteProductController().handle);
router.post("/products/:id/variants", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(createProductVariantSchema), new CreateProductVariantController().handle);
router.post("/products/:id/extras", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(createProductExtraSchema), new CreateProductExtraController().handle);
router.put("/products/:id/extras/:extraId", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(updateProductExtraSchema), new UpdateProductExtraController().handle);
router.delete("/products/:id/extras/:extraId", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(deleteProductExtraSchema), new DeleteProductExtraController().handle);

router.post("/orders/manual", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner", "store_staff"), validateSchema(createManualOrderSchema), new CreateManualOrderController().handle);
router.get("/orders", authenticate, requireTenant, requireActiveSubscription, validateSchema(listOrdersSchema), new ListOrdersController().handle);
router.get("/orders/summary", authenticate, requireTenant, requireActiveSubscription, validateSchema(getOrdersSummarySchema), new GetOrdersSummaryController().handle);
router.get("/orders/:id", authenticate, requireTenant, requireActiveSubscription, validateSchema(getOrderDetailSchema), new GetOrderDetailController().handle);
router.patch("/orders/:id/status", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner", "store_staff"), validateSchema(updateOrderStatusSchema), new UpdateOrderStatusController().handle);

/* ---------------------------------------------------------------------------
 * PDV de balcão — venda da loja física. Mesas e venda rápida: dono e atendente
 * (plano completo); cancelar: só o dono.
 * ------------------------------------------------------------------------ */
router.post("/pos/tables", authenticate, requireTenantAllowWaiter, requireActiveSubscription, authorize("store_owner", "store_staff", "store_waiter"), validateSchema(openPosTableSchema), new OpenPosTableController().handle);
router.get("/pos/tables", authenticate, requireTenantAllowWaiter, requireActiveSubscription, authorize("store_owner", "store_staff", "store_waiter"), new ListPosTablesController().handle);
router.get("/pos/tables/:id", authenticate, requireTenantAllowWaiter, requireActiveSubscription, authorize("store_owner", "store_staff", "store_waiter"), validateSchema(getPosTableSchema), new GetPosTableController().handle);
router.post("/pos/tables/:id/items", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner", "store_staff"), validateSchema(addPosTableItemSchema), new AddPosTableItemController().handle);
router.patch("/pos/tables/:id/items/:itemId", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner", "store_staff"), validateSchema(updatePosTableItemSchema), new UpdatePosTableItemController().handle);
router.delete("/pos/tables/:id/items/:itemId", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner", "store_staff"), validateSchema(removePosTableItemSchema), new RemovePosTableItemController().handle);
router.post("/pos/tables/:id/rounds", authenticate, requireTenantAllowWaiter, requireActiveSubscription, authorize("store_owner", "store_staff", "store_waiter"), validateSchema(addPosRoundSchema), new AddPosRoundController().handle);
router.get("/pos/tables/:id/rounds/:number", authenticate, requireTenantAllowWaiter, requireActiveSubscription, authorize("store_owner", "store_staff", "store_waiter"), validateSchema(getPosRoundSchema), new GetPosRoundController().handle);
// Garçom: além das mesas e rodadas acima, vê o cardápio do salão e pede reimpressão.
router.get("/pos/menu", authenticate, requireTenantAllowWaiter, requireActiveSubscription, authorize("store_owner", "store_staff", "store_waiter"), new ListPosMenuController().handle);
router.post("/pos/tables/:id/rounds/:number/print-request", authenticate, requireTenantAllowWaiter, requireActiveSubscription, authorize("store_owner", "store_staff", "store_waiter"), validateSchema(getPosRoundSchema), new PosPrintController().request);
// Impressão pelo computador do caixa.
router.get("/pos/print-queue", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner", "store_staff"), new PosPrintController().list);
router.post("/pos/tables/:id/rounds/:number/print-claim", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner", "store_staff"), validateSchema(claimPosRoundPrintSchema), new PosPrintController().claim);
router.post("/pos/tables/:id/rounds/:number/printed", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner", "store_staff"), validateSchema(posRoundPrintedSchema), new PosPrintController().printed);
router.post("/pos/tables/:id/rounds/:number/print-release", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner", "store_staff"), validateSchema(claimPosRoundPrintSchema), new PosPrintController().release);
router.post("/pos/tables/:id/payments", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner", "store_staff"), validateSchema(payPosTableItemsSchema), new PayPosTableItemsController().handle);
router.delete("/pos/tables/:id/payments/:paymentId", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner", "store_staff"), validateSchema(undoPosPaymentSchema), new UndoPosPaymentController().handle);
router.post("/pos/tables/:id/close", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner", "store_staff"), validateSchema(closePosTableSchema), new ClosePosTableController().handle);
router.delete("/pos/tables/:id", authenticate, requireTenantAllowWaiter, requireActiveSubscription, authorize("store_owner", "store_staff", "store_waiter"), validateSchema(discardPosTableSchema), new DiscardPosTableController().handle);
router.patch("/pos/tables/:id/cancel", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(cancelPosTableSchema), new CancelPosTableController().handle);

router.post("/pos/sales", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner", "store_staff"), validateSchema(createPosSaleSchema), new CreatePosSaleController().handle);
router.get("/pos/sales", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner", "store_staff"), validateSchema(listPosSalesSchema), new ListPosSalesController().handle);
router.patch("/pos/sales/:id/cancel", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(cancelPosSaleSchema), new CancelPosSaleController().handle);

/* ---------------------------------------------------------------------------
 * Equipe — o dono cria e remove os garçons
 * ------------------------------------------------------------------------ */
router.get("/team/waiters", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), new WaiterController().list);
router.post("/team/waiters", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(createWaiterSchema), new WaiterController().create);
router.delete("/team/waiters/:id", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(removeWaiterSchema), new WaiterController().remove);

/* ---------------------------------------------------------------------------
 * Dashboard — só store_owner (visão gerencial, não operacional)
 * ------------------------------------------------------------------------ */
router.get("/dashboard/revenue", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(getDashboardRevenueSchema), new GetDashboardRevenueController().handle);
router.get("/dashboard/summary", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(getDashboardSummarySchema), new GetDashboardSummaryController().handle);
router.get("/dashboard/top-products", authenticate, requireTenant, requireActiveSubscription, authorize("store_owner"), validateSchema(getDashboardTopProductsSchema), new GetDashboardTopProductsController().handle);

/* ---------------------------------------------------------------------------
 * Admin da plataforma — só platform_admin (não tem tenantId, sem requireTenant)
 * ------------------------------------------------------------------------ */
router.get("/admin/tenants", authenticate, authorize("platform_admin"), new ListAdminTenantsController().handle);
router.get("/admin/tenants/:id", authenticate, authorize("platform_admin"), validateSchema(getAdminTenantDetailSchema), new GetAdminTenantDetailController().handle);
router.post("/admin/tenants/:id/subscription", authenticate, authorize("platform_admin"), validateSchema(upsertSubscriptionSchema), new UpsertSubscriptionController().handle);

router.get("/admin/payments", authenticate, authorize("platform_admin"), validateSchema(listPlatformPaymentsSchema), new ListPlatformPaymentsController().handle);
router.post("/admin/payments", authenticate, authorize("platform_admin"), validateSchema(createPlatformPaymentSchema), new CreatePlatformPaymentController().handle);

router.get("/admin/expenses", authenticate, authorize("platform_admin"), validateSchema(listPlatformExpensesSchema), new ListPlatformExpensesController().handle);
router.post("/admin/expenses", authenticate, authorize("platform_admin"), validateSchema(createPlatformExpenseSchema), new CreatePlatformExpenseController().handle);
router.put("/admin/expenses/:id", authenticate, authorize("platform_admin"), validateSchema(updatePlatformExpenseSchema), new UpdatePlatformExpenseController().handle);
router.delete("/admin/expenses/:id", authenticate, authorize("platform_admin"), validateSchema(deletePlatformExpenseSchema), new DeletePlatformExpenseController().handle);

router.get("/admin/revenue", authenticate, authorize("platform_admin"), validateSchema(getAdminRevenueSchema), new GetAdminRevenueController().handle);
router.get("/admin/summary", authenticate, authorize("platform_admin"), new GetAdminSummaryController().handle);
router.get("/admin/leads", authenticate, authorize("platform_admin"), validateSchema(listLeadsSchema), new ListLeadsController().handle);

/* ---------------------------------------------------------------------------
 * Leads da landing — chamado pelo servidor da landing (segredo x-landing-key),
 * nunca pelo navegador.
 * ------------------------------------------------------------------------ */
router.post("/public/leads", requireLandingKey, leadRateLimiter, validateSchema(createLeadSchema), new CreateLeadController().handle);

export { router };
