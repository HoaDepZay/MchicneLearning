const test = require('node:test');
const assert = require('node:assert/strict');
const axios = require('axios');

const BACKEND_URL = 'http://localhost:3000';
const AI_URL = 'http://localhost:8000';

test('AI FastAPI /health returns ok with 24 features', async () => {
  const res = await axios.get(`${AI_URL}/health`);
  assert.equal(res.status, 200);
  assert.equal(res.data.status, 'ok');
  assert.equal(res.data.feature_count, 24);
});

test('E2E Backend <-> SQLite <-> AI FastAPI diagnostic flow', async () => {
  let createdPatientId = null;

  try {
    // 1. Create patient
    const createRes = await axios.post(`${BACKEND_URL}/api/patients`, {
      name: 'Bệnh Nhân Kiểm Thử E2E',
      age: 59,
      gender: 'Nam',
      phone: '0909998887',
    });
    assert.equal(createRes.status, 201);
    assert.ok(createRes.data.id);
    createdPatientId = createRes.data.id;

    // 2. Get patient detail
    const detailRes = await axios.get(`${BACKEND_URL}/api/patients/${createdPatientId}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.data.name, 'Bệnh Nhân Kiểm Thử E2E');

    // 3. Diagnose CKD case via Backend -> FastAPI
    const ckdPayload = {
      age: 62,
      bp: 90,
      sg: 1.010,
      al: 3.0,
      su: 2.0,
      rbc: 'abnormal',
      pc: 'abnormal',
      pcc: 'present',
      ba: 'present',
      bgr: 260,
      bu: 88,
      sc: 4.8,
      sod: 128,
      pot: 5.6,
      hemo: 8.4,
      pcv: 26,
      wc: 11200,
      rc: 3.1,
      htn: 'yes',
      dm: 'yes',
      cad: 'yes',
      appet: 'poor',
      pe: 'yes',
      ane: 'yes',
    };

    const diagRes = await axios.post(
      `${BACKEND_URL}/api/patients/${createdPatientId}/diagnose`,
      ckdPayload
    );
    assert.equal(diagRes.status, 200);
    assert.equal(diagRes.data.prediction, 'CKD');
    assert.ok(diagRes.data.confidence_percentage >= 0 && diagRes.data.confidence_percentage <= 100);

    // Real FastAPI returns all 24 feature keys in shap_importance (fallback only returns 3)
    const shapKeys = Object.keys(diagRes.data.shap_importance || {});
    assert.equal(shapKeys.length, 24, `Expected 24 SHAP keys from real AI service, got ${shapKeys.length}`);

    // 4. Verify saved diagnosis history
    const histRes = await axios.get(`${BACKEND_URL}/api/patients/${createdPatientId}/histories`);
    assert.equal(histRes.status, 200);
    assert.equal(histRes.data.length, 1);
    assert.equal(histRes.data[0].prediction, 'CKD');
  } finally {
    // 5. Cleanup test patient
    if (createdPatientId !== null) {
      const delRes = await axios.delete(`${BACKEND_URL}/api/patients/${createdPatientId}`);
      assert.equal(delRes.status, 200);
    }
  }
});

test('Validation rejects patient creation without name', async () => {
  await assert.rejects(
    async () => {
      await axios.post(`${BACKEND_URL}/api/patients`, {
        name: '   ',
        age: 40,
      });
    },
    (err) => err.response && err.response.status === 400
  );
});
