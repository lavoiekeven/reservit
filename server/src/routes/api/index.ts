import { Router } from 'express';
import Auth from './Auth';
import Object from './Card';
import User from './User';
import Gate from './Gate';
import Reservation from './Reservation'
import Resource from './Resource'
import ResourceType from './ResourceType'
import Schedule from './Schedule'
import SellingModel from './SellingModel'
import FindResource from './FindResourceSchedule'

const router = Router();

router.use('/auth', Auth);
router.use('/card', Object);
router.use('/user', User);
router.use('/gate', Gate);
router.use('/reservation', Reservation);
router.use('/resource', Resource);
router.use('/findresourceschedule', FindResource);
router.use('/resourcetype', ResourceType);
router.use('/schedule', Schedule);
router.use('/sellingmodel', SellingModel);

export default router;