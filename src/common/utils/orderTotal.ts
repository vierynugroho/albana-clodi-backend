// Rumus total order, dipakai create & update order agar hasilnya sama dengan total di form order.
//
// total = (Σ harga × qty − diskon produk) − diskon order + asuransi + packing + ongkir − diskon ongkir
//
// - Diskon order persen dihitung dari nilai barang setelah diskon produk, bukan dari ongkir/asuransi.
// - `weight` dari form adalah "Diskon Ongkir" (item "Ongkir 1 kg"), jadi mengurangi total.
// - Cicilan (`installments.amount`) adalah uang yang sudah dibayar, bukan biaya, jadi tidak masuk total.

export interface OrderTotalLine {
  variantId?: string | null;
  unitPrice: number;
  qty: number;
}

export interface OrderTotalFees {
  insurance?: number | null;
  packaging?: number | null;
  weight?: number | null;
  shippingCost?: { cost?: number | null } | null;
  discount?: { type?: string | null; value?: number | null } | null;
  productDiscount?:
    | {
        produkVariantId?: string | null;
        discountAmount?: number | null;
        discountType?: string | null;
      }[]
    | null;
}

const num = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function calculateOrderTotal(
  lines: readonly OrderTotalLine[],
  fees?: OrderTotalFees | null,
) {
  const productDiscounts = Array.isArray(fees?.productDiscount)
    ? fees.productDiscount
    : [];

  let subtotal = 0;
  let productDiscount = 0;
  for (const line of lines) {
    const lineTotal = num(line.unitPrice) * num(line.qty);
    subtotal += lineTotal;

    const discount = productDiscounts.find(
      (d) => d.produkVariantId && d.produkVariantId === line.variantId,
    );
    if (!discount) continue;

    const amount = num(discount.discountAmount);
    const lineDiscount =
      discount.discountType === "percent"
        ? (lineTotal * Math.min(amount, 100)) / 100
        : amount * num(line.qty);
    productDiscount += Math.min(lineDiscount, lineTotal);
  }

  const goods = subtotal - productDiscount;

  const orderDiscountValue = num(fees?.discount?.value);
  const orderDiscount = Math.min(
    fees?.discount?.type === "percent"
      ? (goods * Math.min(orderDiscountValue, 100)) / 100
      : orderDiscountValue,
    goods,
  );

  const insurance = num(fees?.insurance);
  const packaging = num(fees?.packaging);
  const shippingCost = num(fees?.shippingCost?.cost);
  const shippingDiscount = num(fees?.weight);

  const total = Math.max(
    goods - orderDiscount + insurance + packaging + shippingCost - shippingDiscount,
    0,
  );

  return {
    subtotal,
    productDiscount,
    orderDiscount,
    insurance,
    packaging,
    shippingCost,
    shippingDiscount,
    total,
  };
}
