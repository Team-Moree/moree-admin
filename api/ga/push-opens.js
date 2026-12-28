import {
  assertAuthorized,
  readGaConfig,
  getClient,
  resolveRange,
  exact,
  inList,
  report,
  optionalReport,
  sendError,
  streamScope,
} from './_lib.js';

const STORE_LIMIT = 30;
const TYPE_DIMENSION = 'customEvent:notification_type';
const STORE_DIMENSION = 'customEvent:store_id';
const STORE_NAME_DIMENSION = 'customEvent:store_name';
const PUSH_OPEN = exact('eventName', 'push_open');

const isSet = (v) => Boolean(v) && v !== '(not set)';
const typeOf = (r) => (isSet(r[TYPE_DIMENSION]) ? r[TYPE_DIMENSION] : 'unknown');

export function buildTypes(rows) {
  if (!rows) return null;
  const types = new Map();
  for (const r of rows) {
    const type = typeOf(r);
    const cur = types.get(type) || { type, opens: 0, users: 0 };
    cur.opens += r.eventCount;
    cur.users += r.totalUsers;
    types.set(type, cur);
  }
  return [...types.values()].sort((a, b) => b.opens - a.opens);
}

export function buildStores(rows) {
  if (!rows) return null;
  const stores = new Map();
  for (const r of rows) {
    const storeId = r[STORE_DIMENSION];
    if (!isSet(storeId)) continue;
    const type = typeOf(r);
    const cur = stores.get(storeId) || { storeId, total: 0, byType: {} };
    cur.total += r.eventCount;
    cur.byType[type] = (cur.byType[type] || 0) + r.eventCount;
    stores.set(storeId, cur);
  }
  return [...stores.values()].sort((a, b) => b.total - a.total).slice(0, STORE_LIMIT);
}

async function storeNames(client, property, dateRanges, storeIds) {
  if (!storeIds.length) return new Map();
  const rows = await optionalReport(
    client,
    property,
    {
      dateRanges,
      dimensions: [{ name: STORE_DIMENSION }, { name: STORE_NAME_DIMENSION }],
      metrics: [{ name: 'eventCount' }],
      filters: [inList(STORE_DIMENSION, storeIds)],
      orderBys: [{ metric: { metricName: 'eventCount' } }],
      limit: 1000,
    },
    'store_name'
  );
  return new Map(
    (rows || []).filter((r) => isSet(r[STORE_NAME_DIMENSION])).map((r) => [r[STORE_DIMENSION], r[STORE_NAME_DIMENSION]])
  );
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ code: 'METHOD_NOT_ALLOWED', message: 'GET 만 허용됩니다.' });
  }
  try {
    assertAuthorized(req);
    const range = resolveRange(req.query);
    const config = readGaConfig();
    const client = getClient(config);
    const property = `properties/${config.propertyId}`;
    const dateRanges = [{ startDate: range.from, endDate: range.to }];
    const metrics = [{ name: 'eventCount' }, { name: 'totalUsers' }];

    const [totalRows, typeRows, storeRows] = await Promise.all([
      report(client, property, { dateRanges, metrics, filters: [PUSH_OPEN] }),
      optionalReport(
        client,
        property,
        { dateRanges, dimensions: [{ name: TYPE_DIMENSION }], metrics, filters: [PUSH_OPEN], limit: 100 },
        'notification_type'
      ),
      optionalReport(
        client,
        property,
        {
          dateRanges,
          dimensions: [{ name: STORE_DIMENSION }, { name: TYPE_DIMENSION }],
          metrics: [{ name: 'eventCount' }],
          filters: [PUSH_OPEN],
          orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }],
          limit: 5000,
        },
        'store_id + notification_type'
      ),
    ]);

    const stores = buildStores(storeRows);
    const names = await storeNames(client, property, dateRanges, (stores || []).map((s) => s.storeId));

    res.setHeader('Cache-Control', 'private, max-age=300');
    return res.status(200).json({
      from: range.from,
      to: range.to,
      scope: streamScope(),
      total: { opens: totalRows[0]?.eventCount || 0, users: totalRows[0]?.totalUsers || 0 },
      types: buildTypes(typeRows),
      stores: stores && stores.map((s) => ({ ...s, storeName: names.get(s.storeId) || '' })),
    });
  } catch (e) {
    return sendError(res, e, 'push-opens');
  }
}
