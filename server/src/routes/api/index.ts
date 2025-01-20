import { Router } from 'express';
import Auth from './Auth';
import Object from './Card';
import User from './User';
import Gate from './Gate';
import Reservation from './Reservation'
import Resource from './Resource'
import ResourceType from './ResourceType'
import Schedule from './Schedule'
import PricingModel from './PricingModel'
import CampingField from './CampingField'
import Stripe from './Stripe';
import Policy from './Policy';

const router = Router();

router.use('/auth', Auth);
router.use('/card', Object);
router.use('/user', User);
router.use('/gate', Gate);
router.use('/reservation', Reservation);
router.use('/resource', Resource);
router.use('/campingfield', CampingField);
router.use('/resourcetype', ResourceType);
router.use('/schedule', Schedule);
router.use('/pricingmodel', PricingModel);
router.use('/stripe', Stripe);
router.use('/policy', Policy);

export default router;