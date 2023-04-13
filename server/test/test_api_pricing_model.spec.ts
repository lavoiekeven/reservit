import { ResourceType } from '../src/types/Resource';
import { client, initTestHelper, token } from './test_helper.spec';
//Require the dev-dependencies
import chai from 'chai';
import chaiHttp from 'chai-http';
import { StatusCodes } from 'http-status-codes';

import app from '../src/server';
import db from '../src/db';
import { PricingModel } from '../src/types/PricingModel';
import moment from 'moment';

const expect = chai.expect;
chai.use(chaiHttp);

let pricingModel: PricingModel | null = null;
let pricingModel1: PricingModel | null = null;

describe('API PricingModel', () => {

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
        await db.pricingModels.delete({}, client);

        pricingModel = {
          name: 'journalier 2023',
          description: 'Modèle de location journalier 2023',
          allow_online_reservation: true,
          type: "daily",
          start_date: moment().startOf('d').add(12, 'h').toDate(),
          end_date: moment().startOf('d').add(100).add(12, 'h').subtract(1, 's').toDate(),
          unavailable_dates: [],
          default_unit_price: 55.55,
          custom_unit_prices: [{ start_date: moment().add(30).toDate(), end_date: moment().add(60).toDate(), unit_price: 60 }],
        };
        pricingModel = await db.pricingModels.insert(pricingModel, client);

        pricingModel1 = {
          name: 'Saisonnier 2023',
          description: 'Modèle de location saisonnier 2023',
          allow_online_reservation: true,
          type: "seasonal",
          start_date: moment().startOf('d').add(12, 'h').toDate(),
          end_date: moment().startOf('d').add(100).add(12, 'h').subtract(1, 's').toDate(),
          unavailable_dates: [],
          default_unit_price: 2500,
          custom_unit_prices: [],
        };
        pricingModel1 = await db.pricingModels.insert(pricingModel1, client);

      }
    }
    catch (err) {
      console.log('TEST Object - ' + err.stack);
    }
  });

  ///////////////////////////////////////////////////////////////////////////////
  /// GET
  it('GET - it should get a pricingModel by id', (done) => {
    chai.request(app)
      .get('/api/pricingmodel/' + pricingModel?.id)
      .set({ "Authorization": `Bearer ${token}` })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        expect(res).to.be.json;
        expect(res.body).include({ id: pricingModel?.id, name: pricingModel?.name });
        done();
      });
  });

  it('GET - it should get all pricingModels', (done) => {
    chai.request(app)
      .get('/api/pricingmodel')
      .set({ "Authorization": `Bearer ${token}` })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        expect(res.body).to.be.an('array');
        expect(res.body).to.have.lengthOf(2);
        done();
      });
  });

  ///////////////////////////////////////////////////////////////////////////////
  /// POST

  it('POST - it should create a pricingModel', (done) => {
    chai.request(app)
      .post('/api/pricingmodel')
      .set({ "Authorization": `Bearer ${token}` })
      .set('content-type', 'application/x-www-form-urlencoded')
      .send({
        name: 'Saisonnier 2024',
        description: 'Modèle de location saisonnier 2024',
        allow_online_reservation: true,
        type: "seasonal",
        start_date: moment().startOf('d').toDate(),
        end_date: moment().startOf('d').add(100).toDate(),
        unavailable_dates: [],
        default_unit_price: 2500,
        custom_unit_prices: [],
      })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        expect(res).to.be.json;
        expect(res.body).be.a('object');
        expect(res.body).include({ name: 'Saisonnier 2024', type: 'seasonal' });
        done();
      });
  });


  it('POST - it should update a pricingModel', (done) => {
    chai.request(app)
      .post('/api/pricingmodel')
      .set({ "Authorization": `Bearer ${token}` })
      .set('content-type', 'application/x-www-form-urlencoded')
      .send({ ...pricingModel, name: 'wtf123' })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        expect(res).to.be.json;
        expect(res.body).be.a('object');
        expect(res.body).include({ name: 'wtf123' });
        done();
      });
  });

  ///////////////////////////////////////////////////////////////////////////////
  /// DELETE
  it('DELETE - it should delete a pricingModel by id', (done) => {
    chai.request(app)
      .delete('/api/pricingmodel/' + pricingModel?.id)
      .set({ "Authorization": `Bearer ${token}` })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        done();
      });
  });

  it('DELETE - it should fails to delete a pricingModel by an inexisting id', (done) => {
    chai.request(app)
      .delete('/api/pricingmodel/dsad1515161656165')
      .set({ "Authorization": `Bearer ${token}` })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.NOT_FOUND);
        done();
      });
  });
});
