import { PaymentStatus } from './../types/Reservation.d';
import { PricingModel } from "../types/PricingModel";
import { Customer, Invoice, LineItem } from "../types/Reservation";

const TPS = 0.05;
const TVQ = 0.09975;


export const createLineItems = (pricingModel: PricingModel, quantity: number) => {

    let price_without_fee = pricingModel.default_unit_price * 100 * quantity;

    let line_items: any = [];
    line_items.push({
        price_data: {
            unit_amount: pricingModel!.default_unit_price * 100,
            currency: 'CAD',
            product_data: {
                name: pricingModel.name
            },
        },
        quantity: quantity,
    });

    if (pricingModel.custom_fees) {
        for (let customFee of pricingModel.custom_fees) {
            let unit_amount = customFee.fixed_price ? customFee.fixed_price * 100 : Math.floor(price_without_fee * customFee.ratio_price);

            line_items.push({
                price_data: {
                    unit_amount: unit_amount,
                    currency: 'CAD',
                    product_data: {
                        name: customFee.name
                    },
                },
                quantity: 1,
            });
        }
    }

    return line_items;
}

export const makeInvoice = (pricingModel: PricingModel, quantity: number, paymentStatus: PaymentStatus): Invoice => {

    let amount_paid = paymentStatus === 'paid' ? pricingModel.default_unit_price * quantity : 0;
    let total_excluding_tax = pricingModel.default_unit_price * quantity * 100;


    let status = paymentStatus;
    let lines: { data: LineItem[] } = { data: [] };

    lines.data.push({
        description: pricingModel.name,
        amount_excluding_tax: pricingModel.default_unit_price * quantity * 100,
        unit_amount_excluding_tax: pricingModel.default_unit_price * 100,
        quantity: quantity
    });

    if (pricingModel.custom_fees) {
        for (let customFee of pricingModel.custom_fees) {
            const price = customFee.fixed_price ? customFee.fixed_price * 100 : Math.floor(total_excluding_tax * customFee.ratio_price);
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