import { Reservation } from '../src/types/Reservation';
import { Resource, ResourceType } from '../src/types/Resource';
import { client, initTestHelper, token } from './test_helper.spec';
import { PricingModel } from '../src/types/PricingModel';
import { equalDateTime } from '../src/tools/compare'

import chai, { assert } from 'chai';
import db from '../src/db';
import moment from 'moment';

import * as scheduleManager from '../src/service/ScheduleManager'

const expect = chai.expect;

let resourceType: ResourceType | null = null;
let pricingModel: PricingModel | null = null;
let resource: Resource | null = null;
let resource1: Resource | null = null;
let reservation: Reservation | null = null;
let reservation1: Reservation | null = null;
let reservation2: Reservation | null = null;

describe('ScheduleManager', () => {

  before(async () => {
    try {
      await initTestHelper();
    }
    catch (err) {
      console.log(err.message);
    }
  });

  beforeEach(async () => {
    try {
      if (client) {
        await db.resources.delete({}, client);
        await db.resourceTypes.delete({}, client);
        await db.pricingModels.delete({}, client);
        await db.reservations.delete({}, client);

        resourceType = {
          name: 'Terrain',
          description: 'Terrain de camping',
          data_models: [{ uuid: '1', name: 'eau', type: 'boolean' },
          { uuid: '2', name: 'électricité', type: 'combobox', values: ['N/A', '15', '30', '50'] }]
        };
        resourceType = await db.resourceTypes.insert(resourceType, client);

        pricingModel = {
          name: 'journalier 2023',
          description: 'Modèle de location journalier 2023',
          allow_online_reservation: true,
          type: "daily",
          start_date: moment("2030-01-01T12:00:00Z").toDate(),
          end_date: moment("2030-01-31T12:00:00Z").subtract(1, 's').toDate(),
          unavailable_dates: [{
            start_date: moment("2030-01-10T12:00:00Z").toDate(),
            end_date: moment("2030-01-15T12:00:00Z").subtract(1, 's').toDate(),
          }, {
            start_date: moment("2030-01-29T12:00:00Z").toDate(),
            end_date: moment("2030-02-10T12:00:00Z").subtract(1, 's').toDate(),
          }],
          default_unit_price: 55.55,
          custom_unit_prices: [{ start_date: moment().add(30).toDate(), end_date: moment().add(60).toDate(), unit_price: 60 }],
        };
        pricingModel = await db.pricingModels.insert(pricingModel, client);

        resource = {
          name: 'Terrain 1',
          description: 'Terrain pour roulotte',
          resource_type_id: resourceType!.id!,
          active: true,
          pricing_model_ids: [pricingModel!.id!],
          specs: { '1': { type: "boolean", formOperator: "=", value: true }, '2': { type: "combobox", formOperator: "=", value: '15' } }
        };
        resource = await db.resources.insert(resource, client);

        resource1 = {
          name: 'Terrain 2',
          description: 'Terrain pour tente',
          resource_type_id: resourceType!.id!,
          active: true,
          pricing_model_ids: [pricingModel!.id!],
          specs: { '1': { type: "boolean", formOperator: "=", value: false }, '2': { type: "combobox", formOperator: "=", value: 'N/A' } }
        };
        resource1 = await db.resources.insert(resource1, client);

        reservation = {
          resource_id: resource?.id!,
          resource_type_id: resourceType?.id!,
          billing_address: {
            first_name: '',
            last_name: '',
            address1: '',
            address2: '',
            email: '',
            country: '',
            city: '',
            state: '',
            zipcode: '',
            phone: '',
          },
          payment_status: "unpaid",
          card_ids: [],
          note: '',
          bill: {
            lines: [],
            applied_taxes: [],
            total_price_before_taxes: 1,
            total_price: 1
          },
          status: 'ordered',
          start_date: moment("2030-01-02T12:00:00Z").toDate(),
          end_date: moment("2030-01-04T12:00:00Z").subtract(1, 's').toDate(),
        };
        reservation = await db.reservations.insert(reservation, client);

        reservation1 = {
          resource_id: resource?.id!,
          resource_type_id: resourceType?.id!,
          billing_address: {
            first_name: '',
            last_name: '',
            address1: '',
            address2: '',
            email: '',
            country: '',
            city: '',
            state: '',
            zipcode: '',
            phone: '',
          },
          payment_status: "unpaid",
          card_ids: [],
          note: '',
          bill: {
            lines: [],
            applied_taxes: [],
            total_price_before_taxes: 1,
            total_price: 1
          },
          status: 'ordered',
          start_date: moment("2030-01-15T12:00:00Z").toDate(),
          end_date: moment("2030-01-17T12:00:00Z").subtract(1, 's').toDate(),
        };
        reservation1 = await db.reservations.insert(reservation1, client);

        reservation2 = {
          resource_id: resource?.id!,
          resource_type_id: resourceType?.id!,
          billing_address: {
            first_name: '',
            last_name: '',
            address1: '',
            address2: '',
            email: '',
            country: '',
            city: '',
            state: '',
            zipcode: '',
            phone: '',
          },
          payment_status: "unpaid",
          card_ids: [],
          note: '',
          bill: {
            lines: [],
            applied_taxes: [],
            total_price_before_taxes: 1,
            total_price: 1
          },
          status: 'ordered',
          start_date: moment("2030-01-05T12:00:00Z").toDate(),
          end_date: moment("2030-01-09T12:00:00Z").subtract(1, 's').toDate(),
        };
        reservation2 = await db.reservations.insert(reservation2, client);

      }
    }
    catch (err) {
      console.log(err.stack);
    }
  });

  ///////////////////////////////////////////////////////////////////////////////
  /// 
  it('it should create resource schedule', async () => {
    expect(client).to.be.not.null;

    if (client) {
      await scheduleManager.updateResourceSchedules(resource?.id!, client);

      let schedules = await db.scheduleAvailabilities.find({ resource_id: resource?.id }, { start_date: 1 }, client);

      expect(schedules).to.have.lengthOf(4);
      expect(equalDateTime(schedules[0].start_date, moment("2030-01-01T12:00:00Z"))).to.be.true;
      expect(equalDateTime(schedules[0].end_date, moment("2030-01-02T12:00:00Z").subtract(1, 's'))).to.be.true;
      expect(equalDateTime(schedules[1].start_date, moment("2030-01-04T12:00:00Z"))).to.be.true;
      expect(equalDateTime(schedules[1].end_date, moment("2030-01-05T12:00:00Z").subtract(1, 's'))).to.be.true;
      expect(equalDateTime(schedules[2].start_date, moment("2030-01-09T12:00:00Z"))).to.be.true;
      expect(equalDateTime(schedules[2].end_date, moment("2030-01-10T12:00:00Z").subtract(1, 's'))).to.be.true;
      expect(equalDateTime(schedules[3].start_date, moment("2030-01-17T12:00:00Z"))).to.be.true;
      expect(equalDateTime(schedules[3].end_date, moment("2030-01-29T12:00:00Z").subtract(1, 's'))).to.be.true;
    }
  });

  ///////////////////////////////////////////////////////////////////////////////
  /// 
  it('it should restore a reservation from a schedule', async () => {
    expect(client).to.be.not.null;

    if (client) {
      await scheduleManager.updateResourceSchedules(resource?.id!, client);
      await scheduleManager.removeReservationFromSchedule(reservation!, client)

      let schedules = await db.scheduleAvailabilities.find({ resource_id: resource?.id }, { start_date: 1 }, client);

      expect(schedules).to.have.lengthOf(3);
      expect(equalDateTime(schedules[0].start_date, moment("2030-01-01T12:00:00Z"))).to.be.true;
      expect(equalDateTime(schedules[0].end_date, moment("2030-01-05T12:00:00Z").subtract(1, 's'))).to.be.true;
      expect(equalDateTime(schedules[1].start_date, moment("2030-01-09T12:00:00Z"))).to.be.true;
      expect(equalDateTime(schedules[1].end_date, moment("2030-01-10T12:00:00Z").subtract(1, 's'))).to.be.true;
      expect(equalDateTime(schedules[2].start_date, moment("2030-01-17T12:00:00Z"))).to.be.true;
      expect(equalDateTime(schedules[2].end_date, moment("2030-01-29T12:00:00Z").subtract(1, 's'))).to.be.true;
    }
  });

  ///////////////////////////////////////////////////////////////////////////////
  /// 
  it('it should add a reservation to schedule', async () => {
    expect(client).to.be.not.null;

    if (client) {
      await scheduleManager.updateResourceSchedules(resource?.id!, client);
      await scheduleManager.addReservationToSchedule({
        resource_id: resource?.id!,
        resource_type_id: resourceType?.id!,
        billing_address: {
          first_name: '',
          last_name: '',
          address1: '',
          address2: '',
          email: '',
          country: '',
          city: '',
          state: '',
          zipcode: '',
          phone: '',
        },
        payment_status: "unpaid",
        card_ids: [],
        note: '',
        bill: {
          lines: [],
          applied_taxes: [],
          total_price_before_taxes: 1,
          total_price: 1
        },
        status: 'ordered',
        start_date: moment("2030-01-19T12:00:00Z").toDate(),
        end_date: moment("2030-01-21T12:00:00Z").subtract(1, 's').toDate(),
      }, client)

      let schedules = await db.scheduleAvailabilities.find({ resource_id: resource?.id }, { start_date: 1 }, client);

      expect(schedules).to.have.lengthOf(5);
      expect(equalDateTime(schedules[0].start_date, moment("2030-01-01T12:00:00Z"))).to.be.true;
      expect(equalDateTime(schedules[0].end_date, moment("2030-01-02T12:00:00Z").subtract(1, 's'))).to.be.true;
      expect(equalDateTime(schedules[1].start_date, moment("2030-01-04T12:00:00Z"))).to.be.true;
      expect(equalDateTime(schedules[1].end_date, moment("2030-01-05T12:00:00Z").subtract(1, 's'))).to.be.true;
      expect(equalDateTime(schedules[2].start_date, moment("2030-01-09T12:00:00Z"))).to.be.true;
      expect(equalDateTime(schedules[2].end_date, moment("2030-01-10T12:00:00Z").subtract(1, 's'))).to.be.true;
      expect(equalDateTime(schedules[3].start_date, moment("2030-01-17T12:00:00Z"))).to.be.true;
      expect(equalDateTime(schedules[3].end_date, moment("2030-01-19T12:00:00Z").subtract(1, 's'))).to.be.true;
      expect(equalDateTime(schedules[4].start_date, moment("2030-01-21T12:00:00Z"))).to.be.true;
      expect(equalDateTime(schedules[4].end_date, moment("2030-01-29T12:00:00Z").subtract(1, 's'))).to.be.true;
    }
  });

  ///////////////////////////////////////////////////////////////////////////////
  /// 
  it('it should add a reservation to schedule even if it is not all available', async () => {
    expect(client).to.be.not.null;

    if (client) {
      await scheduleManager.updateResourceSchedules(resource?.id!, client);
      await scheduleManager.addReservationToSchedule({
        resource_id: resource?.id!,
        resource_type_id: resourceType?.id!,
        billing_address: {
          first_name: '',
          last_name: '',
          address1: '',
          address2: '',
          email: '',
          country: '',
          city: '',
          state: '',
          zipcode: '',
          phone: '',
        },
        payment_status: "unpaid",
        card_ids: [],
        note: '',
        bill: {
          lines: [],
          applied_taxes: [],
          total_price_before_taxes: 1,
          total_price: 1
        },
        status: 'ordered',
        start_date: moment("2030-01-01T12:00:00Z").toDate(),
        end_date: moment("2030-01-18T12:00:00Z").subtract(1, 's').toDate(),
      }, client)

      let schedules = await db.scheduleAvailabilities.find({ resource_id: resource?.id }, { start_date: 1 }, client);

      expect(schedules).to.have.lengthOf(1);
      expect(equalDateTime(schedules[0].start_date, moment("2030-01-18T12:00:00Z"))).to.be.true;
      expect(equalDateTime(schedules[0].end_date, moment("2030-01-29T12:00:00Z").subtract(1, 's'))).to.be.true;
    }
  });

});
