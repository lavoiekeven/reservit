import { PaymentStatus } from './../types/Reservation.d';
import { PricingModel } from "../types/PricingModel";
import { Customer, Invoice, LineItem } from "../types/Reservation";

const TPS = 0.05;
const TVQ = 0.09975;


export const createLineItems = (pricingModel: PricingModel, quantity: number) => {

    let price_without_fee = pricingModel.default_unit_price * quantity;

    let line_items: any = [];
    line_items.push({
        price_data: {
            unit_amount: pricingModel!.default_unit_price,
            currency: 'CAD',
            product_data: {
                name: pricingModel.name,
                tax_code: 'txcd_20030000'
            },
            tax_behavior: "exclusive"
        },
        quantity: quantity,
    });

    if (pricingModel.custom_fees) {
        for (let customFee of pricingModel.custom_fees) {
            let unit_amount = customFee.fixed_price ? customFee.fixed_price : Math.floor(price_without_fee * customFee.ratio_price);

            line_items.push({
                price_data: {
                    unit_amount: unit_amount,
                    currency: 'CAD',
                    product_data: {
                        name: customFee.name,
                        tax_code: 'txcd_20030000'
                    },
                    tax_behavior: "exclusive"
                },
                quantity: 1,
            });
        }
    }

    return line_items;
}

export const makeInvoice = (pricingModel: PricingModel, quantity: number, paymentStatus: PaymentStatus, paymentDeposit?: number): Invoice => {

    let amount_paid = paymentStatus === 'paid' ? pricingModel.default_unit_price * quantity : 0;
    let total_excluding_tax = pricingModel.default_unit_price * quantity;


    let status = paymentStatus;
    let lines: { data: LineItem[] } = { data: [] };

    lines.data.push({
        description: pricingModel.name,
        amount_excluding_tax: pricingModel.default_unit_price * quantity,
        unit_amount_excluding_tax: pricingModel.default_unit_price,
        quantity: quantity
    });

    if (pricingModel.custom_fees) {
        for (let customFee of pricingModel.custom_fees) {
            const price = customFee.fixed_price ? customFee.fixed_price : Math.floor(total_excluding_tax * customFee.ratio_price);
            lines.data.push({
                description: customFee.name,
                amount_excluding_tax: price,
                unit_amount_excluding_tax: price,
                quantity: 1
            });

            total_excluding_tax += price;
        }
    }

    let tax = total_excluding_tax * (TPS + TVQ);
    let total = total_excluding_tax + tax;
    let amount_remaining = paymentStatus === 'paid' ? 0 : total;

    return {
        amount_paid,
        amount_remaining,
        total_excluding_tax,
        total,
        tax,
        status,
        lines
    }

}

export const updateInvoice = (invoice: Invoice, paymentStatus: PaymentStatus, paymentDeposit?: number): Invoice => {

    let total_excluding_tax = 0

    for (let line of invoice.lines.data) {
        total_excluding_tax += line.amount_excluding_tax;
    }

    let tax = total_excluding_tax * (TPS + TVQ);
    let total = total_excluding_tax + tax;
    let amount_remaining = paymentStatus === 'paid' ? 0 : total;

    return {
        amount_paid: paymentStatus === 'paid' ? total : 0,
        amount_remaining,
        total_excluding_tax,
        total,
        tax,
        status: '',
        lines: invoice.lines
    }
}