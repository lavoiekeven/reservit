import { PricingModel } from '../types/PricingModel';
import { CampField } from '../types/CampField';
import { Resource, ResourceType } from "../types/Resource";
import Decimal from 'decimal.js';
import { PaymentSource } from '../types/Reservation';
import i18next from 'i18next';

export const formatPrice = (price: number | null | undefined): string => {
    if (price)
        return new Decimal(price).div(100).toFixed(0);
    else return "";
}

export const numberToPriceString = (price?: number) => {
    if (price)
        return new Decimal(price).div(100).toFixed(2).replace('.', ',') + ' $';
    return '0,00 $';
}

export const calculatePrice = (pricingModel: PricingModel, sleepCount: number): number => {
    return pricingModel.default_unit_price * sleepCount;
};

export const getElectricityAmp = (resourceValue: string): number => {
    switch (resourceValue) {
        case '50A':
            return 50;
        case '30A':
            return 30;
        case 'oui':
            return 15;
    }
    return 0;
}

export const resourceToCampfield = (resource: Resource, campFieldResourceType: ResourceType | null, pricingModel: PricingModel | null): CampField | null => {

    if (campFieldResourceType?.alias !== 'campingField' || !resource)
        return null;

    const waterSpecUid = campFieldResourceType.data_models.find(item => item.alias === 'rvWater')?.uuid;
    const electricitySpecUid = campFieldResourceType.data_models.find(item => item.alias === 'rvElectricity')?.uuid;
    const sewersSpecUid = campFieldResourceType.data_models.find(item => item.alias === 'rvSewers')?.uuid;
    const lengthSpecUid = campFieldResourceType.data_models.find(item => item.alias === 'rvLength')?.uuid;

    if (!waterSpecUid || !electricitySpecUid || !sewersSpecUid || !lengthSpecUid)
        return null;

    const waterSpec: boolean = resource.specs[waterSpecUid].value;
    const electricitySpec = getElectricityAmp(resource.specs[electricitySpecUid].value);
    const sewersSpec: boolean = resource.specs[sewersSpecUid].value;
    const lengthSpec: number = parseInt(resource.specs[lengthSpecUid].value);

    return {
        ...resource,
        water: waterSpec,
        electricity: electricitySpec,
        length: lengthSpec,
        sewers: sewersSpec,
        unitPrice: pricingModel?.default_unit_price ?? 0,
        weekendPrice: pricingModel?.weekend_price ?? 0,
        schedule_pricing_model_id: pricingModel?.id ?? "",
    }

}

export const paymentSourceToString = (source: PaymentSource): string => {

    switch (source) {
        case 'square':
            return i18next.t('PaymentSource.square');
        case 'stripe':
            return i18next.t('PaymentSource.stripe');
        case 'cash':
            return i18next.t('PaymentSource.cash');
        case 'credit_card':
            return i18next.t('PaymentSource.creditcard');
        case 'debit_card':
            return i18next.t('PaymentSource.debitcard');
        case 'paypal':
            return i18next.t('PaymentSource.paypal');
        case 'interac':
            return i18next.t('PaymentSource.interac');
        case 'cheque':
            return i18next.t('PaymentSource.cheque');
        case 'transfer':
            return i18next.t('PaymentSource.transfer');
        default:
            return i18next.t('PaymentSource.other');
    }
}

