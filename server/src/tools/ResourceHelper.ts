import { PricingModel } from "../types/PricingModel";
import { Resource, DataModel } from "../types/Resource";

export const calculatePrice = (pricingModel: PricingModel, startDate: Date, sleepCount: number): number => {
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
