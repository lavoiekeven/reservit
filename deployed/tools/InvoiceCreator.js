"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.applyRefundToInvoice = exports.applyPaymentToInvoice = exports.updateInvoice = exports.createInvoice = void 0;
const moment_1 = __importDefault(require("moment"));
const config_1 = __importDefault(require("../config"));
const decimal_js_1 = __importDefault(require("decimal.js"));
const createInvoice = (params) => {
    const { pricingModel, startDate, quantity, customer } = params;
    let total_excluding_tax = new decimal_js_1.default(0);
    let taxable_amount = new decimal_js_1.default(0);
    let status = "unpaid";
    let lineItems = [];
    let price_without_fee = new decimal_js_1.default(0);
    let weekendCount = 0;
    let workingDayCount = 0;
    if (pricingModel.weekend_price && pricingModel.weekend_price > 0) {
        for (let i = 0; i < quantity; i++) {
            let date = (0, moment_1.default)(startDate).add(i, 'days');
            if (date.day() === 6) { // Sunday
                i++; // Skip the next day
                weekendCount++;
            }
            else
                workingDayCount++;
        }
    }
    else
        workingDayCount = quantity;
    if (workingDayCount) {
        price_without_fee = new decimal_js_1.default(workingDayCount).mul(pricingModel.default_unit_price);
        lineItems.push({
            description: "Day",
            amount_excluding_tax: new decimal_js_1.default(workingDayCount).mul(pricingModel.default_unit_price).trunc().toNumber(),
            unit_amount_excluding_tax: pricingModel.default_unit_price,
            quantity: workingDayCount,
            taxable: true
        });
    }
    if (weekendCount && pricingModel.weekend_price) {
        price_without_fee = price_without_fee.add(new decimal_js_1.default(weekendCount).mul(pricingModel.weekend_price));
        lineItems.push({
            description: "Weekend",
            amount_excluding_tax: new decimal_js_1.default(weekendCount).mul(pricingModel.weekend_price).trunc().toNumber(),
            unit_amount_excluding_tax: pricingModel.weekend_price,
            quantity: weekendCount,
            taxable: true
        });
    }
    if (params.adultCount && pricingModel.included_adult_count !== undefined && pricingModel.additional_adult_price !== undefined && params.adultCount > pricingModel.included_adult_count) {
        const price = new decimal_js_1.default(params.adultCount - pricingModel.included_adult_count).mul(pricingModel.additional_adult_price).mul(quantity).trunc().toNumber();
        lineItems.push({
            description: "Additional adults",
            amount_excluding_tax: price,
            unit_amount_excluding_tax: price,
            quantity: 1,
            taxable: true
        });
        taxable_amount = taxable_amount.add(price);
        total_excluding_tax = total_excluding_tax.add(price);
    }
    if (params.childCount && pricingModel.included_child_count !== undefined && pricingModel.additional_child_price !== undefined && params.childCount > pricingModel.included_child_count) {
        const price = new decimal_js_1.default(params.childCount - pricingModel.included_child_count).mul(pricingModel.additional_child_price).mul(quantity).trunc().toNumber();
        lineItems.push({
            description: "Additional children",
            amount_excluding_tax: price,
            unit_amount_excluding_tax: price,
            quantity: 1,
            taxable: true
        });
        taxable_amount = taxable_amount.add(price);
        total_excluding_tax = total_excluding_tax.add(price);
    }
    taxable_amount = taxable_amount.add(price_without_fee);
    total_excluding_tax = total_excluding_tax.add(price_without_fee);
    if (pricingModel.custom_fees) {
        for (let customFee of pricingModel.custom_fees) {
            let unit_amount = customFee.fixed_price ? customFee.fixed_price : price_without_fee.mul(customFee.ratio_price).trunc().toNumber();
            lineItems.push({
                description: customFee.name,
                amount_excluding_tax: unit_amount,
                unit_amount_excluding_tax: unit_amount,
                quantity: 1,
            });
            if (customFee.taxable !== false)
                taxable_amount = taxable_amount.add(unit_amount);
            total_excluding_tax = total_excluding_tax.add(unit_amount);
        }
    }
    let tax_amount = new decimal_js_1.default(0);
    let taxes = [];
    for (let taxe of config_1.default.fromDb.payment.taxes) {
        let tax = new decimal_js_1.default(0);
        if (taxe.ratio_price)
            tax = taxable_amount.mul(taxe.ratio_price);
        else if (taxe.fixed_price)
            tax = new decimal_js_1.default(taxe.fixed_price);
        taxes.push({ taxe, amount: tax.trunc().toNumber() });
        tax_amount = tax_amount.add(tax);
    }
    let total = total_excluding_tax.add(tax_amount);
    let amount_remaining = total;
    return {
        customer,
        reservation_session_id: params.reservationSessionId,
        reservation_id: params.reservationId,
        discount: 0,
        amount_paid: 0,
        amount_remaining: amount_remaining.trunc().toNumber(),
        total_excluding_tax: total_excluding_tax.trunc().toNumber(),
        total: total.trunc().toNumber(),
        tax: tax_amount.trunc().toNumber(),
        taxes,
        status,
        line_items: lineItems
    };
};
exports.createInvoice = createInvoice;
const updateInvoice = (invoice) => {
    let total_excluding_tax = new decimal_js_1.default(0);
    let taxable_amount = new decimal_js_1.default(0);
    for (let lineItem of invoice.line_items) {
        total_excluding_tax = total_excluding_tax.add(lineItem.amount_excluding_tax);
        if (lineItem.taxable !== false)
            taxable_amount = taxable_amount.add(lineItem.amount_excluding_tax);
    }
    let tax_amount = new decimal_js_1.default(0);
    let taxes = [];
    for (let taxe of config_1.default.fromDb.payment.taxes) {
        let tax = new decimal_js_1.default(0);
        if (taxe.ratio_price)
            tax = taxable_amount.mul(taxe.ratio_price);
        else if (taxe.fixed_price)
            tax = new decimal_js_1.default(taxe.fixed_price);
        taxes.push({ taxe, amount: tax.trunc().toNumber() });
        tax_amount = tax_amount.add(tax);
    }
    let total = total_excluding_tax.add(tax_amount);
    let amount_remaining = total.sub(invoice.amount_paid);
    const newInvoice = { ...invoice };
    newInvoice.total_excluding_tax = total_excluding_tax.trunc().toNumber();
    newInvoice.tax = tax_amount.trunc().toNumber();
    newInvoice.taxes = taxes;
    newInvoice.total = total.trunc().toNumber();
    newInvoice.amount_remaining = amount_remaining.trunc().toNumber();
    if (newInvoice.amount_paid === 0)
        newInvoice.status = "unpaid";
    else if (newInvoice.amount_remaining <= 0)
        newInvoice.status = "paid";
    else
        newInvoice.status = "partially_paid";
    return newInvoice;
};
exports.updateInvoice = updateInvoice;
const applyPaymentToInvoice = (invoice, paidAmount) => {
    const newInvoice = { ...invoice };
    newInvoice.amount_paid = new decimal_js_1.default(invoice.amount_paid).add(new decimal_js_1.default(paidAmount)).trunc().toNumber();
    newInvoice.amount_remaining = new decimal_js_1.default(newInvoice.total).sub(new decimal_js_1.default(newInvoice.amount_paid)).trunc().toNumber();
    if (newInvoice.amount_paid === 0)
        newInvoice.status = "unpaid";
    else if (newInvoice.amount_remaining <= 0)
        newInvoice.status = "paid";
    else
        newInvoice.status = "partially_paid";
    return newInvoice;
};
exports.applyPaymentToInvoice = applyPaymentToInvoice;
const applyRefundToInvoice = (invoice, refundAmount) => {
    const newInvoice = { ...invoice };
    newInvoice.amount_paid = new decimal_js_1.default(invoice.amount_paid).sub(new decimal_js_1.default(refundAmount)).trunc().toNumber();
    newInvoice.amount_remaining = new decimal_js_1.default(newInvoice.total).sub(new decimal_js_1.default(newInvoice.amount_paid)).trunc().toNumber();
    if (newInvoice.amount_paid === 0)
        newInvoice.status = "unpaid";
    else if (newInvoice.amount_remaining <= 0)
        newInvoice.status = "paid";
    else
        newInvoice.status = "partially_paid";
    return newInvoice;
};
exports.applyRefundToInvoice = applyRefundToInvoice;
//# sourceMappingURL=InvoiceCreator.js.map