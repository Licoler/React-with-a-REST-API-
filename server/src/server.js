import "dotenv/config";
import express from "express";
import cors from "cors";
import { Op, Transaction } from "sequelize";
import { sequelize } from "./db.js";
import { Category, User, Product, ProductVariant, Order, OrderItem } from "./models.js";
const app = express();
app.use(cors());
app.use(express.json());

const errorJson = (res, status, message) => res.status(status).json({ error: message });
const includeOrder = [
  { model: User, as: "user", attributes: ["id", "login", "fullName", "role"] },
  { model: OrderItem, as: "items", include: [
    { model: Product, as: "product", include: [{ model: Category, as: "category" }] },
    { model: ProductVariant, as: "variant" },
  ] },
];

function last30DaysRange() {
  return { [Op.gte]: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), [Op.lte]: new Date() };
}

async function attachPrice(product) {
  const plain = product.toJSON();
  const recentOrder = await OrderItem.findOne({
    where: { productId: product.id },
    include: [{ model: Order, as: "order", required: true, where: { status: { [Op.ne]: "cancelled" }, createdAt: last30DaysRange() }, attributes: [] }],
    attributes: ["id"],
  });
  const discountPercent = recentOrder ? 0 : 25;
  const price = Number(plain.price);
  return { ...plain, discountPercent, finalPrice: Number((price * (1 - discountPercent / 100)).toFixed(2)) };
}

async function getRequestUser(req, res, next) {
  try {
    const id = Number(req.get("x-user-id"));
    if (!Number.isInteger(id) || id < 1) return errorJson(res, 401, "Передайте корректный заголовок x-user-id.");
    const user = await User.findByPk(id);
    if (!user) return errorJson(res, 401, "Пользователь не найден.");
    req.user = user;
    return next();
  } catch (error) { return next(error); }
}

app.post("/api/auth/login", async (req, res) => {
  try {
    const login = typeof req.body?.login === "string" ? req.body.login.trim() : "";
    if (!login) return errorJson(res, 400, "Укажите логин.");
    const user = await User.findOne({ where: { login }, attributes: ["id", "login", "fullName", "role"] });
    if (!user) return errorJson(res, 404, "Пользователь не найден.");
    return res.json(user);
  } catch (error) { return errorJson(res, 500, "Не удалось выполнить вход."); }
});

app.get("/api/categories", async (_req, res) => {
  try { return res.json(await Category.findAll({ order: [["id", "ASC"]] })); }
  catch { return errorJson(res, 500, "Не удалось загрузить категории."); }
});

app.get("/api/products", async (req, res) => {
  try {
    const where = {};
    if (req.query.search !== undefined && typeof req.query.search !== "string") return errorJson(res, 400, "search должен быть строкой.");
    if (typeof req.query.search === "string" && req.query.search.trim()) where[Op.or] = [
      { name: { [Op.iLike]: `%${req.query.search.trim()}%` } },
      { description: { [Op.iLike]: `%${req.query.search.trim()}%` } },
    ];
    if (req.query.categoryId !== undefined) {
      const categoryId = Number(req.query.categoryId);
      if (!Number.isInteger(categoryId) || categoryId < 1) return errorJson(res, 400, "categoryId должен быть положительным целым числом.");
      where.categoryId = categoryId;
    }
    const order = req.query.sort === "price_asc" ? [["price", "ASC"]]
      : req.query.sort === "price_desc" ? [["price", "DESC"]] : [["id", "ASC"]];
    if (req.query.sort && !["price_asc", "price_desc"].includes(req.query.sort)) return errorJson(res, 400, "sort должен быть price_asc или price_desc.");
    const products = await Product.findAll({ where, include: [
      { model: Category, as: "category" },
      { model: ProductVariant, as: "variants", order: [["size", "ASC"]] },
    ], order });
    return res.json(await Promise.all(products.map(attachPrice)));
  } catch { return errorJson(res, 500, "Не удалось загрузить товары."); }
});

app.get("/api/products/:id", async (req, res) => {
  try {
    if (!/^[1-9]\d*$/.test(req.params.id)) return errorJson(res, 400, "ID товара должен быть положительным целым числом.");
    const product = await Product.findByPk(req.params.id, { include: [
      { model: Category, as: "category" }, { model: ProductVariant, as: "variants" },
    ] });
    if (!product) return errorJson(res, 404, "Товар не найден.");
    return res.json(await attachPrice(product));
  } catch { return errorJson(res, 500, "Не удалось загрузить товар."); }
});

app.get("/api/orders", getRequestUser, async (req, res) => {
  try {
    const where = req.user.role === "client" ? { userId: req.user.id } : undefined;
    return res.json(await Order.findAll({ where, include: includeOrder, order: [["createdAt", "DESC"], ["id", "DESC"]] }));
  } catch { return errorJson(res, 500, "Не удалось загрузить заказы."); }
});

app.post("/api/orders", getRequestUser, async (req, res) => {
  const quantity = Number(req.body?.quantity);
  const productId = Number(req.body?.productId);
  const variantId = req.body?.variantId === undefined ? null : Number(req.body.variantId);
  if (!Number.isInteger(productId) || productId < 1 || !Number.isInteger(quantity) || quantity < 1 || (variantId !== null && (!Number.isInteger(variantId) || variantId < 1))) {
    return errorJson(res, 400, "Передайте productId, quantity ≥ 1 и, при необходимости, корректный variantId.");
  }
  let transaction;
  try {
    transaction = await sequelize.transaction({ isolationLevel: Transaction.ISOLATION_LEVELS.SERIALIZABLE });
    const product = await Product.findByPk(productId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!product) { await transaction.rollback(); return errorJson(res, 400, "Товар не найден."); }
    let variants = [];
    let allocations = [];
    if (variantId !== null) {
      const variant = await ProductVariant.findOne({ where: { id: variantId, productId }, transaction, lock: transaction.LOCK.UPDATE });
      if (!variant) { await transaction.rollback(); return errorJson(res, 400, "Размер товара не найден."); }
      variants = [variant];
      if (variant.quantity < quantity) { await transaction.rollback(); return errorJson(res, 400, "Недостаточно товара выбранного размера."); }
      allocations = [{ variant, quantity }];
    } else {
      variants = await ProductVariant.findAll({ where: { productId }, order: [["id", "ASC"]], transaction, lock: transaction.LOCK.UPDATE });
      let remaining = quantity;
      for (const variant of variants) {
        const allocated = Math.min(remaining, variant.quantity);
        if (allocated > 0) allocations.push({ variant, quantity: allocated });
        remaining -= allocated;
        if (remaining === 0) break;
      }
      if (remaining > 0) { await transaction.rollback(); return errorJson(res, 400, "Недостаточно товара на складе."); }
    }
    if (product.stock < quantity) { await transaction.rollback(); return errorJson(res, 400, "Недостаточно товара на складе."); }

    const lastMonthOrder = await OrderItem.findOne({
      where: { productId },
      include: [{ model: Order, as: "order", required: true, where: { status: { [Op.ne]: "cancelled" }, createdAt: last30DaysRange() }, attributes: [] }],
      transaction,
    });
    const unitPrice = Number(product.price) * (lastMonthOrder ? 1 : 0.75);
    const order = await Order.create({
      userId: req.user.id, status: "new", createdAt: new Date(), totalPrice: unitPrice * quantity, stockDeducted: true,
    }, { transaction });
    await OrderItem.bulkCreate(allocations.map(({ variant, quantity: allocated }) => ({
      orderId: order.id, productId, variantId: variant.id, size: variant.size, quantity: allocated, unitPrice,
    })), { transaction });
    await product.update({ stock: product.stock - quantity }, { transaction });
    for (const { variant, quantity: allocated } of allocations) await variant.update({ quantity: variant.quantity - allocated }, { transaction });
    await transaction.commit();
    const created = await Order.findByPk(order.id, { include: includeOrder });
    return res.status(201).json(created);
  } catch (error) {
    if (transaction && !transaction.finished) await transaction.rollback();
    console.error(error);
    return errorJson(res, error.name === "SequelizeUniqueConstraintError" ? 400 : 500, "Не удалось создать заказ.");
  }
});

app.patch("/api/orders/:id", getRequestUser, async (req, res) => {
  const { status } = req.body || {};
  if (! ["new", "completed", "cancelled"].includes(status)) return errorJson(res, 400, "status должен быть new, completed или cancelled.");
  if (!/^[1-9]\d*$/.test(req.params.id)) return errorJson(res, 400, "ID заказа должен быть положительным целым числом.");
  let transaction;
  try {
    transaction = await sequelize.transaction();
    const order = await Order.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!order) { await transaction.rollback(); return errorJson(res, 404, "Заказ не найден."); }
    if (req.user.role === "client" && order.userId !== req.user.id) { await transaction.rollback(); return errorJson(res, 403, "Нельзя менять чужой заказ."); }
    if (order.status === "cancelled") { await transaction.rollback(); return errorJson(res, 400, "Заказ уже отменён."); }
    if (order.status === status) { await transaction.rollback(); return errorJson(res, 400, "Заказ уже имеет этот статус."); }
    if (req.user.role === "client" && status !== "cancelled") { await transaction.rollback(); return errorJson(res, 403, "Клиент может только отменить свой заказ."); }
    if (order.status === "completed" && status === "new") { await transaction.rollback(); return errorJson(res, 400, "Нельзя вернуть завершённый заказ в статус new."); }
    if (status === "cancelled") {
      if (order.stockDeducted) {
        const items = await OrderItem.findAll({ where: { orderId: order.id }, transaction, lock: transaction.LOCK.UPDATE });
        for (const item of items) {
          const product = await Product.findByPk(item.productId, { transaction, lock: transaction.LOCK.UPDATE });
          if (product) await product.update({ stock: product.stock + item.quantity }, { transaction });
          if (item.variantId) {
            const variant = await ProductVariant.findByPk(item.variantId, { transaction, lock: transaction.LOCK.UPDATE });
            if (variant) await variant.update({ quantity: variant.quantity + item.quantity }, { transaction });
          }
        }
      }
      await order.update({ status, stockDeducted: false }, { transaction });
    } else {
      await order.update({ status }, { transaction });
    }
    await transaction.commit();
    return res.json(await Order.findByPk(order.id, { include: includeOrder }));
  } catch (error) {
    if (transaction && !transaction.finished) await transaction.rollback();
    console.error(error);
    return errorJson(res, 500, "Не удалось обновить заказ.");
  }
});

app.delete("/api/orders/:id", getRequestUser, async (req, res) => {
  if (req.user.role !== "admin") return errorJson(res, 403, "Удалять заказы может только администратор.");
  if (!/^[1-9]\d*$/.test(req.params.id)) return errorJson(res, 400, "ID заказа должен быть положительным целым числом.");
  let transaction;
  try {
    transaction = await sequelize.transaction();
    const order = await Order.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!order) { await transaction.rollback(); return errorJson(res, 404, "Заказ не найден."); }
    const items = await OrderItem.findAll({
      where: { orderId: order.id },
      transaction,
    });
    if (order.stockDeducted && order.status !== "cancelled") {
      for (const item of items) {
        const product = await Product.findByPk(item.productId, { transaction, lock: transaction.LOCK.UPDATE });
        if (product) await product.update({ stock: product.stock + item.quantity }, { transaction });
        if (item.variantId) {
          const variant = await ProductVariant.findByPk(item.variantId, { transaction, lock: transaction.LOCK.UPDATE });
          if (variant) await variant.update({ quantity: variant.quantity + item.quantity }, { transaction });
        }
      }
    }
    await order.destroy({ transaction });
    await transaction.commit();
    return res.json({ message: "Заказ удалён." });
  } catch (error) {
    if (transaction && !transaction.finished) await transaction.rollback();
    console.error(error);
    return errorJson(res, 500, "Не удалось удалить заказ.");
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  return errorJson(res, 500, "Внутренняя ошибка сервера.");
});

const port = Number(process.env.PORT) || 5001;
try {
  await sequelize.authenticate();
  app.listen(port, () => console.log(`StepMarket API слушает http://localhost:${port}`));
} catch (error) {
  console.error("Не удалось подключиться к PostgreSQL:", error.message);
  process.exitCode = 1;
}
