import { Taxe } from "./PricingModel"
import { ResourceType } from "./Resource"

export interface Info {
    reservationType: string,
    reservationInfoMessage: string,
    reservationBackgroundImageUid: string,
    campsiteMapImageUid?: string,
    campsiteLicenceNumber?: string,
    availableResourceTypes: ResourceType[],
    companyName: string,
    companyEmail: string,
    companyWebsite: string,
    companyPhone: string
    companyLogoImageUid: string,
    paymentPlatform: 'stripe' | 'square',
    currency: 'CAD' | 'USD',
    taxes: Taxe[]
}