import { PaymentStatus } from './../types/Reservation.d';
import { PricingModel } from "../types/PricingModel";
import { Customer, Invoice, LineItem } from "../types/Reservation";
import moment from 'moment';

const TPS = 0.05;
const TVQ = 0.09975;

export const cleanLineItems = (line_items: any[]) => {
    return line_items.map(item => {
        return {
            price_data: {
                unit_amount: item.price_data.unit_amount,
                currency: 'CAD',
                product_data: {
                    name: item.price_data.product_data.name,
                    tax_code: 'txcd_20030000'
                },
                tax_behavior: "exclusive"
            },
            quantity: item.quantity,
        };
    });
}

export const createLineItems = (pricingModel: PricingModel, startDate: Date, quantity: number) => {

    let price_without_fee = 0;
    let line_items: any = [];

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

    price_without_fee = workingDayCount * pricingModel!.default_unit_price;

    if (workingDayCount) {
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
            description: "Journalier/Daily",
            amount_excluding_tax: workingDayCount * pricingModel!.default_unit_price,
            unit_amount_excluding_tax: pricingModel.default_unit_price,
            quantity: workingDayCount,
        });
    }

    if (weekendCount) {
        price_without_fee += weekendCount * pricingModel.weekend_price;
        line_items.push({
            price_data: {
                unit_amount: pricingModel.weekend_price,
                currency: 'CAD',
                product_data: {
                    name: pricingModel.name,
                    tax_code: 'txcd_20030000'
                },

                tax_behavior: "exclusive"
            },
            description: "Fin de semaine/Weekend",
            amount_excluding_tax: weekendCount * pricingModel.weekend_price,
            unit_amount_excluding_tax: pricingModel.weekend_price,
            quantity: weekendCount,
        });
    }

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
                description: customFee.name,
                amount_excluding_tax: unit_amount,
                unit_amount_excluding_tax: unit_amount,
                quantity: 1,
            });
        }
    }

    return line_items;
}

export const makeInvoice = (pricingModel: PricingModel, startDate: Date, quantity: number, paymentStatus: PaymentStatus, paymentDeposit?: number): Invoice => {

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