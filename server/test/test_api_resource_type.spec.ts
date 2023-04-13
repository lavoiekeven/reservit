import { ResourceType } from '../src/types/Resource';
import { client, initTestHelper, token } from './test_helper.spec';
//Require the dev-dependencies
import chai from 'chai';
import chaiHttp from 'chai-http';
import { StatusCodes } from 'http-status-codes';

import app from '../src/server';
import db from '../src/db';

const expect = chai.expect;
chai.use(chaiHttp);

let resourceType: ResourceType | null = null;
let resourceType1: ResourceType | null = null;

describe('API Resourcetype', () => {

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
        await db.resourceTypes.delete({}, client);

        resourceType = {
          name: 'Terrain',
          description: 'Terrain de camping',
          data_models: [{ uuid: '1', name: 'eau', type: 'boolean' },
          { uuid: '2', name: 'électricité', type: 'combobox', values: ['N/A', '15', '30', '50'] }]
        };
        resourceType = await db.resourceTypes.insert(resourceType, client);

        resourceType1 = {
          name: 'Tente',
          description: 'Tente pour le camping',
          data_models: [{ uuid: '3', name: 'Nombre de place', type: 'number' }]
        };
        resourceType1 = await db.resourceTypes.insert(resourceType1, client);

      }
    }
    catch (err) {
      console.log('TEST Object - ' + err.stack);
    }
  });

  ///////////////////////////////////////////////////////////////////////////////
  /// GET
  it('GET - it should get a resourceType by id', (done) => {
    chai.request(app)
      .get('/api/resourcetype/' + resourceType?.id)
      .set({ "Authorization": `Bearer ${token}` })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        expect(res).to.be.json;
        expect(res.body).include({ id: resourceType?.id, name: resourceType?.name });
        done();
      });
  });

  it('GET - it should get all resourceTypes', (done) => {
    chai.request(app)
      .get('/api/resourcetype')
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

  it('POST - it should create a resourceType', (done) => {
    chai.request(app)
      .post('/api/resourcetype')
      .set({ "Authorization": `Bearer ${token}` })
      .set('content-type', 'application/x-www-form-urlencoded')
      .send({
        name: 'Voiture',
        description: 'Véhicule à gaz',
        data_models: [{ uuid: '4', name: 'Type', type: 'combobox_multiple', values: ['VUS', 'berline', 'pickup'] }]
      })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        expect(res).to.be.json;
        expect(res.body).be.a('object');
        expect(res.body).include({ name: 'Voiture', description: 'Véhicule à gaz' });
        done();
      });
  });


  it('POST - it should update a resourceType', (done) => {
    chai.request(app)
      .post('/api/resourcetype')
      .set({ "Authorization": `Bearer ${token}` })
      .set('content-type', 'application/x-www-form-urlencoded')
      .send({ ...resourceType, name: 'Terrain de luxe' })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        expect(res).to.be.json;
        expect(res.body).be.a('object');
        expect(res.body).include({ name: 'Terrain de luxe' });
        done();
      });
  });

  ///////////////////////////////////////////////////////////////////////////////
  /// DELETE
  it('DELETE - it should delete a resourceType by id', (done) => {
    chai.request(app)
      .delete('/api/resourcetype/' + resourceType?.id)
      .set({ "Authorization": `Bearer ${token}` })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        done();
      });
  });

  it('DELETE - it should fails to delete a resourceType by an inexisting id', (done) => {
    chai.request(app)
      .delete('/api/resourcetype/dsad1515161656165')
      .set({ "Authorization": `Bearer ${token}` })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.NOT_FOUND);
        done();
      });
  });
});
