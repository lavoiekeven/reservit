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
import Public from './Public'
import Stripe from './Stripe';
import Policy from './Policy';
import Image from './Image';
import Configuration from './Configuration';
import Notification from './Notification';
import express from 'express';
import configs from '../../config';
import Square from './Square';

const router = Router();

router.use('/auth', Auth);
router.use('/card', Object);
router.use('/user', User);
router.use('/gate', Gate);
router.use('/reservation', Reservation);
router.use('/resource', Resource);
router.use('/resourcetype', ResourceType);
router.use('/schedule', Schedule);
router.use('/pricingmodel', PricingModel);
router.use('/stripe', Stripe);
router.use('/policy', Policy);
router.use('/public', Public);
router.use('/image', Image);
router.use('/images', express.static(configs.imageDirectory));
router.use('/configuration', Configuration);
router.use('/notification', Notification);
router.use('/square', Square);
router.use('/invoice', require('./Invoice').default);
router.use('/payment', require('./Payment').default);


export default router;