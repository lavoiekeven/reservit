import moment from 'moment';
import { PricingModel } from './../types/PricingModel';
import { Reservation, Invoice, LineItem } from '../types/Reservation';

const TPS = 0.05;
const TVQ = 0.09975;


export const makeInvoice = (duration: number, pricingModel: PricingModel): Invoice => {
    let total_excluding_tax = pricingModel.default_unit_price * duration * 100;
    let tax = total_excluding_tax * (TPS + TVQ);
    let total = total_excluding_tax + tax;

    let lines: { data: LineItem[] } = {
        data: []
    };

    lines.data.push({
        description: pricingModel.name,
        price: {
            unit_amount: pricingModel.default_unit_price * 100
        },
        quantity: duration
    });

    return {
        total_excluding_tax,
        total,
        tax,
        status: 'draft',
        number: 'manual',
        lines,
        hosted_invoice_url: '',
        customer: ''
    };
}

/*export const makeBill = (itemLabel: string, startDate: Date, duration: number, pricingModel: PricingModel): Bill => {
    const itemLines: ItemPriceLine[] = [];
    let totalPriceBeforeTaxes = 0;

    const forceNumber = (data: any) => {
        return parseFloat(data);
    }

    const addItemPriceLine = (price: number) => {
        totalPriceBeforeTaxes += price;

        const itemLine = itemLines.find(item => item.price === price);

        if (itemLine) {
            itemLine.count++;
            itemLine.sumPrice += price;
        }
        else
            itemLines.push({ label: itemLabel, count: 1, price, sumPrice: price });
    }

    for (let i = 0; i < duration; i++) {
        const date = moment(startDate).add(i, 'days');

        let price = forceNumber(pricingModel.default_unit_price);
        for (let customPrice of pricingModel.custom_unit_prices) {

            if (moment(customPrice.start_date) <= date && moment(customPrice.end_date) >= date) {
                price = forceNumber(customPrice.unit_price);
            }
        }
        addItemPriceLine(price);
    }

    const appliedTaxes = [
        { ...TPS, price: TPS.ratio_value ? (totalPriceBeforeTaxes * TPS.ratio_value) : 0 },
        { ...TVQ, price: TVQ.ratio_value ? (totalPriceBeforeTaxes * TVQ.ratio_value) : 0 }
    ];

    let totalPrice = totalPriceBeforeTaxes;
    totalPrice += appliedTaxes[0].price;
    totalPrice += appliedTaxes[1].price;

    itemLines.forEach(item => item.sumPrice = parseFloat(item.sumPrice.toFixed(2)));
    appliedTaxes.forEach(item => item.price = parseFloat(item.price.toFixed(2)));
    totalPriceBeforeTaxes = parseFloat(totalPriceBeforeTaxes.toFixed(2));
    totalPrice = parseFloat(totalPrice.toFixed(2));

    return {
        lines: itemLines,
        applied_taxes: appliedTaxes,
        total_price_before_taxes: totalPriceBeforeTaxes,
        total_price: totalPrice
    }

}*/