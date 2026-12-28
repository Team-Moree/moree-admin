import { useCallback, useState } from 'react';
import { Row, Col, Spin, Statistic, Typography, DatePicker } from 'antd';
import { fetchPushOpens } from '../../api/ga';
import { SoftCard, Toolbar, HintText, ErrorAlert, ReloadButton, formatNumber, useRemote } from './ui';
import { defaultRange, isAfterToday, SCOPE_HINTS } from './UsageTab';
import { HBarChart, ChartOrTable, SERIES_COLORS, NEUTRAL } from './charts';

const { Text } = Typography;
const { RangePicker } = DatePicker;

const MAX_DAYS = 92;
const STORE_CHART_LIMIT = 15;
const PUSH_TYPES = [
  { key: 'store_open_d2', name: '행사 오픈 D-2', color: SERIES_COLORS[0] },
  { key: 'store_open_today', name: '행사 오픈 당일', color: SERIES_COLORS[2] },
  { key: 'store_finish_d1', name: '행사 종료 D-1', color: SERIES_COLORS[1] },
  { key: 'store_approved', name: '행사 등록 승인', color: SERIES_COLORS[3] },
  { key: 'follow', name: '팔로우', color: SERIES_COLORS[4] },
  { key: 'bookmark_saved', name: '북마크 저장', color: SERIES_COLORS[5] },
  { key: 'review_like', name: '후기 좋아요', color: SERIES_COLORS[1] },
  { key: 'review_comment', name: '후기 댓글', color: SERIES_COLORS[0] },
  { key: 'review_reply', name: '후기 답글', color: SERIES_COLORS[2] },
  { key: 'admin_test', name: '어드민 테스트', color: NEUTRAL },
  { key: 'unknown', name: '종류 미상', color: NEUTRAL },
];
const TYPE_BY_KEY = Object.fromEntries(PUSH_TYPES.map((t) => [t.key, t]));

const typeLabel = (key) => TYPE_BY_KEY[key]?.name || key;
const typeColor = (key) => TYPE_BY_KEY[key]?.color || NEUTRAL;
const truncate = (s, max = 14) => (s.length > max ? `${s.slice(0, max)}…` : s);

export default function PushOpens() {
  const [range, setRange] = useState(defaultRange);
  const from = range[0].format('YYYY-MM-DD');
  const to = range[1].format('YYYY-MM-DD');
  const fetcher = useCallback(() => fetchPushOpens({ from, to }), [from, to]);
  const { data, loading, error, load } = useRemote(fetcher);

  const types = (data?.types || []).map((t) => ({ ...t, name: typeLabel(t.type) }));
  const stores = (data?.stores || []).map((s) => {
    const fullName = s.storeName || `store_id ${s.storeId}`;
    return { ...s.byType, storeId: s.storeId, total: s.total, fullName, name: s.storeName ? `${truncate(s.storeName)} #${s.storeId}` : fullName };
  });
  const storeTypeKeys = [...new Set((data?.stores || []).flatMap((s) => Object.keys(s.byType)))];
  const storeSeries = storeTypeKeys.map((key) => ({ key, name: typeLabel(key), color: typeColor(key) }));

  return (
    <SoftCard title="푸시 알림 열기" extra={<ReloadButton onClick={load} loading={loading} />}>
      <Toolbar>
        <RangePicker
          value={range}
          allowClear={false}
          disabledDate={isAfterToday}
          onChange={(v) => {
            if (!v) return;
            const [start, end] = v;
            setRange(end.diff(start, 'day') + 1 > MAX_DAYS ? [end.subtract(MAX_DAYS - 1, 'day'), end] : v);
          }}
        />
      </Toolbar>
      <ErrorAlert title="푸시 알림 열기 조회 실패" error={error} />
      <Spin spinning={loading}>
        {data && (
          <Row gutter={[16, 24]}>
            <Col xs={12} md={6}>
              <Statistic title="알림 열기" value={formatNumber(data.total.opens)} suffix="회" />
            </Col>
            <Col xs={12} md={18}>
              <Statistic title="연 사용자" value={formatNumber(data.total.users)} suffix="명" />
            </Col>
            <Col xs={24} xl={10}>
              <Text strong>알림 종류별</Text>
              {types.length === 0 ? (
                <div>
                  <Text type="secondary">
                    {data.types ? '기간 내 데이터 없음 (앱 1.5.0 배포 후 쌓임)' : 'GA 맞춤 측정기준 notification_type 등록 후 표시'}
                  </Text>
                </div>
              ) : (
                <ChartOrTable
                  rowKey="type"
                  dataSource={types}
                  columns={[
                    { title: '알림', dataIndex: 'name' },
                    { title: 'notification_type', dataIndex: 'type' },
                    { title: '열기', dataIndex: 'opens', align: 'right', render: formatNumber },
                    { title: '사용자', dataIndex: 'users', align: 'right', render: formatNumber },
                  ]}
                  chart={
                    <HBarChart
                      data={types}
                      categoryKey="name"
                      series={[{ key: 'opens', name: '열기', color: SERIES_COLORS[0] }]}
                      colorOf={(t) => typeColor(t.type)}
                      formatValue={formatNumber}
                      label={{ key: 'opens', format: formatNumber }}
                      tooltipExtra={(t) => `사용자 ${formatNumber(t.users)}명`}
                      categoryWidth={110}
                    />
                  }
                />
              )}
            </Col>
            <Col xs={24} xl={14}>
              <Text strong>행사별 TOP {STORE_CHART_LIMIT}</Text>
              {stores.length === 0 ? (
                <div>
                  <Text type="secondary">
                    {data.stores ? '기간 내 행사 알림 열기 없음' : 'GA 맞춤 측정기준 store_id · notification_type 등록 후 표시'}
                  </Text>
                </div>
              ) : (
                <ChartOrTable
                  rowKey="storeId"
                  dataSource={stores}
                  columns={[
                    { title: '행사', dataIndex: 'fullName' },
                    { title: 'store_id', dataIndex: 'storeId' },
                    { title: '합계', dataIndex: 'total', align: 'right', render: formatNumber },
                    ...storeSeries.map((s) => ({ title: s.name, dataIndex: s.key, align: 'right', render: (v) => formatNumber(v || 0) })),
                  ]}
                  chart={
                    <HBarChart
                      data={stores.slice(0, STORE_CHART_LIMIT)}
                      categoryKey="name"
                      series={storeSeries}
                      stacked
                      formatValue={formatNumber}
                      tooltipExtra={(s) => `합계 ${formatNumber(s.total)}회`}
                      categoryWidth={180}
                    />
                  }
                />
              )}
            </Col>
          </Row>
        )}
      </Spin>
      <HintText>
        GA4 push_open 이벤트 · {SCOPE_HINTS[data?.scope] || SCOPE_HINTS.production} · 앱 1.5.0 이상에서 알림을 눌러 연 횟수 · 종류
        미상은 GA 맞춤 측정기준 등록(2026-12-28) 전이거나 종류가 없는 알림 · 발송 수는 저장하지 않아 클릭률은 표시하지 않음
      </HintText>
    </SoftCard>
  );
}
