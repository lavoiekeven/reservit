import { Resource, ResourceType } from '../src/types/Resource';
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

let resourceType: ResourceType | null = null;
let pricingModel: PricingModel | null = null;
let resource: Resource | null = null;
let resource1: Resource | null = null;

describe('API Resource', () => {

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
          start_date: moment().startOf('d').add(12, 'h').toDate(),
          end_date: moment().startOf('d').add(100).add(12, 'h').subtract(1, 's').toDate(),
          unavailable_dates: [],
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

      }
    }
    catch (err) {
      console.log('TEST Object - ' + err.stack);
    }
  });

  ///////////////////////////////////////////////////////////////////////////////
  /// GET
  it('GET - it should get a resource by id', (done) => {
    chai.request(app)
      .get('/api/resource/' + resource?.id)
      .set({ "Authorization": `Bearer ${token}` })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        expect(res).to.be.json;
        expect(res.body).include({ id: resource?.id, name: resource?.name });
        done();
      });
  });

  it('GET - it should get all resource', (done) => {
    chai.request(app)
      .get('/api/resource')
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

  it('POST - it should create a resource', (done) => {
    chai.request(app)
      .post('/api/resource')
      .set({ "Authorization": `Bearer ${token}` })
      .set('content-type', 'application/x-www-form-urlencoded')
      .send({
        name: 'Terrain 3',
        description: 'Terrain pour VR',
        resource_type_id: resourceType!.id!,
        active: true,
        pricing_model_ids: [pricingModel!.id!],
        specs: { '1': { type: "boolean", formOperator: "=", value: true }, '2': { type: "combobox", formOperator: "=", value: '50' } }
      })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        expect(res).to.be.json;
        expect(res.body).be.a('object');
        expect(res.body).include({ name: 'Terrain 3', description: 'Terrain pour VR' });
        done();
      });
  });


  it('POST - it should update a resource', (done) => {
    chai.request(app)
      .post('/api/resource')
      .set({ "Authorization": `Bearer ${token}` })
      .set('content-type', 'application/x-www-form-urlencoded')
      .send({ ...resource, name: 'Terrain pour fifthwheel' })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        expect(res).to.be.json;
        expect(res.body).be.a('object');
        expect(res.body).include({ name: 'Terrain pour fifthwheel' });
        done();
      });
  });

  ///////////////////////////////////////////////////////////////////////////////
  /// DELETE
  it('DELETE - it should delete a resource by id', (done) => {
    chai.request(app)
      .delete('/api/resource/' + resource?.id)
      .set({ "Authorization": `Bearer ${token}` })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        done();
      });
  });

  it('DELETE - it should fails to delete a resource by an inexisting id', (done) => {
    chai.request(app)
      .delete('/api/resource/dsad1515161656165')
      .set({ "Authorization": `Bearer ${token}` })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.NOT_FOUND);
        done();
      });
  });
});
