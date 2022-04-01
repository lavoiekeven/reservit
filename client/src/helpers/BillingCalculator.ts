import moment from 'moment';
import { ITaxes, IAppliedTaxes, IBill, itemPriceLine } from './../data/IReservation';
import { ISellingModel } from './../data/ISellingModel';

const TPS: ITaxes = { name: 'TPS', ratioValue: 0.05 };
const TVQ: ITaxes = { name: 'TVQ', ratioValue: 0.09975 };

export const makeBill = (itemLabel: string, startDate: Date, duration: number, sellingModel: ISellingModel): IBill => {
    const itemLines: itemPriceLine[] = [];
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

        let price = forceNumber(sellingModel.basePrice);
        for (let dailyPrice of sellingModel.dailyPrices) {
            const dayMonth = dailyPrice.startDayMonth.split('/');
            const month = parseInt(dayMonth[0]);
            const day = parseInt(dayMonth[1]);
            if (date.month() > month || (date.month() === month && date.day() >= day))
                price = forceNumber(dailyPrice.price);
        }

        addItemPriceLine(price);
    }

    const appliedTaxes = [
        { ...TPS, price: TPS.ratioValue ? (totalPriceBeforeTaxes * TPS.ratioValue) : 0 },
        { ...TVQ, price: TVQ.ratioValue ? (totalPriceBeforeTaxes * TVQ.ratioValue) : 0 }
    ];

    let totalPrice = totalPriceBeforeTaxes;
    totalPrice += appliedTaxes[0].price;
    totalPrice += appliedTaxes[1].price;

    itemLines.forEach(item => item.sumPrice = parseFloat(item.sumPrice.toFixed(2)));
    appliedTaxes.forEach(item => item.price = parseFloat(item.price.toFixed(2)));
    totalPriceBeforeTaxes = parseFloat(totalPriceBeforeTaxes.toFixed(2));
    totalPrice = parseFloat(totalPrice.toFixed(2));

    return {
        itemLines,
        appliedTaxes,
        totalPriceBeforeTaxes,
        totalPrice
    }

}