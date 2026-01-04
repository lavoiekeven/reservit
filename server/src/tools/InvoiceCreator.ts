import moment from 'moment';
import configs from '../config';
import { PricingModel, Taxe } from "../types/PricingModel";
import { Customer, Invoice, LineItem } from "../types/Reservation";
import { InvoiceStatus } from './../types/Reservation.d';
import Decimal from 'decimal.js';

export const createInvoice = (params: {
    pricingModel: PricingModel,
    startDate: Date,
    quantity: number,
    adultCount?: number,
    childCount?: number,
    customer?: Customer,
    reservationSessionId?:
    string, reservationId?:
    string
}): Invoice => {

    const { pricingModel, startDate, quantity, customer } = params;

    let total_excluding_tax = new Decimal(0);
    let taxable_amount = new Decimal(0);

    let status: InvoiceStatus = "unpaid";
    let lineItems: LineItem[] = [];

    let price_without_fee = new Decimal(0);
    let weekendCount = 0;
    let workingDayCount = 0;

    if (pricingModel.weekend_price && pricingModel.weekend_price > 0) {
        for (let i = 0; i < quantity; i++) {
            let date = moment(startDate).add(i, 'days');

            if (date.day() === 6) { // Sunday
                i++; // Skip the next day
                weekendCount++;
            } else
                workingDayCount++;
        }
    }
    else
        workingDayCount = quantity;

    price_without_fee = new Decimal(workingDayCount).mul(pricingModel!.default_unit_price);

    if (workingDayCount) {
        lineItems.push({
            description: "Day",
            amount_excluding_tax: new Decimal(workingDayCount).mul(pricingModel!.default_unit_price).trunc().toNumber(),
            unit_amount_excluding_tax: pricingModel.default_unit_price,
            quantity: workingDayCount,
            taxable: true
        });
    }

    if (weekendCount) {
        price_without_fee = price_without_fee.add(new Decimal(weekendCount).mul(pricingModel.weekend_price));
        lineItems.push({
            description: "Weekend",
            amount_excluding_tax: new Decimal(weekendCount).mul(pricingModel.weekend_price).trunc().toNumber(),
            unit_amount_excluding_tax: pricingModel.weekend_price,
            quantity: weekendCount,
            taxable: true
        });
    }

    if (params.adultCount && pricingModel.included_adult_count !== undefined && pricingModel.additional_adult_price !== undefined && params.adultCount > pricingModel.included_adult_count) {
        const price = new Decimal(params.adultCount - pricingModel.included_adult_count).mul(pricingModel!.additional_adult_price).mul(quantity).trunc().toNumber();

        lineItems.push({
            description: "Additional adults",
            amount_excluding_tax: price,
            unit_amount_excluding_tax: price,
            quantity: 1,
            taxable: true
        });
    }

    if (params.childCount && pricingModel.included_child_count !== undefined && pricingModel.additional_child_price !== undefined && params.childCount > pricingModel.included_child_count) {
        const price = new Decimal(params.childCount - pricingModel.included_child_count).mul(pricingModel!.additional_child_price).mul(quantity).trunc().toNumber();
        lineItems.push({
            description: "Additional children",
            amount_excluding_tax: price,
            unit_amount_excluding_tax: price,
            quantity: 1,
            taxable: true
        });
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

    let tax_amount = new Decimal(0);
    let taxes: { taxe: Taxe, amount: number }[] = [];

    for (let taxe of configs.fromDb.payment.taxes) {
        let tax = new Decimal(0);
        if (taxe.ratio_price)
            tax = taxable_amount.mul(taxe.ratio_price);
        else if (taxe.fixed_price)
            tax = new Decimal(taxe.fixed_price);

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
    }
}

export const updateInvoice = (invoice: Invoice): Invoice => {
    let total_excluding_tax = new Decimal(0);
    let taxable_amount = new Decimal(0);

    for (let lineItem of invoice.line_items) {
        total_excluding_tax = total_excluding_tax.add(lineItem.amount_excluding_tax);
        if (lineItem.taxable !== false)
            taxable_amount = taxable_amount.add(lineItem.amount_excluding_tax);
    }

    let tax_amount = new Decimal(0);
    let taxes: { taxe: Taxe, amount: number }[] = [];

    for (let taxe of configs.fromDb.payment.taxes) {
        let tax = new Decimal(0);
        if (taxe.ratio_price)
            tax = taxable_amount.mul(taxe.ratio_price);
        else if (taxe.fixed_price)
            tax = new Decimal(taxe.fixed_price);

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

    return newInvoice;
}

export const applyPaymentToInvoice = (invoice: Invoice, paidAmount: number): Invoice => {
    const newInvoice = { ...invoice };
    newInvoice.amount_paid = new Decimal(invoice.amount_paid).add(new Decimal(paidAmount)).trunc().toNumber();
    newInvoice.amount_remaining = new Decimal(newInvoice.total).sub(new Decimal(newInvoice.amount_paid)).trunc().toNumber();

    if (newInvoice.amount_paid === 0)
        newInvoice.status = "unpaid";
    else if (newInvoice.amount_remaining <= 0)
        newInvoice.status = "paid";
    else
        newInvoice.status = "partially_paid";
    return newInvoice;
}

export const applyRefundToInvoice = (invoice: Invoice, refundAmount: number): Invoice => {
    const newInvoice = { ...invoice };
    newInvoice.amount_paid = new Decimal(invoice.amount_paid).sub(new Decimal(refundAmount)).trunc().toNumber();
    newInvoice.amount_remaining = new Decimal(newInvoice.total).sub(new Decimal(newInvoice.amount_paid)).trunc().toNumber();

    if (newInvoice.amount_paid === 0)
        newInvoice.status = "unpaid";
    else if (newInvoice.amount_remaining <= 0)
        newInvoice.status = "paid";
    else
        newInvoice.status = "partially_paid";
    return newInvoice;
}