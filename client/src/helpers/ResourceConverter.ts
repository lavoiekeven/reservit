import { PricingModel } from './../types/PricingModel.d';
import { CampField } from '../types/CampField';
import { Resource, ResourceType } from "../types/Resource";

export const formatPrice = (price: number | null | undefined): string => {
    if (price)
        return (price / 100).toFixed(0);
    else return "";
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

    let waterSpecUid = campFieldResourceType.data_models.find(item => item.alias === 'rvWater')?.uuid;
    let electricitySpecUid = campFieldResourceType.data_models.find(item => item.alias === 'rvElectricity')?.uuid;
    let sewersSpecUid = campFieldResourceType.data_models.find(item => item.alias === 'rvSewers')?.uuid;
    let lengthSpecUid = campFieldResourceType.data_models.find(item => item.alias === 'rvLength')?.uuid;

    if (!waterSpecUid || !electricitySpecUid || !sewersSpecUid || !lengthSpecUid)
        return null;

    let waterSpec: boolean = resource.specs[waterSpecUid].value;
    let electricitySpec = getElectricityAmp(resource.specs[electricitySpecUid].value);
    let sewersSpec: boolean = resource.specs[sewersSpecUid].value;
    let lengthSpec: number = parseInt(resource.specs[lengthSpecUid].value);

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