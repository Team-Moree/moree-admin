import { Button, Table, Typography } from 'antd';
import { ExpandOutlined } from '@ant-design/icons';
import styled from 'styled-components';

const Workspace = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  align-items: flex-start;
`;

const Phone = styled.iframe`
  flex: 0 1 390px;
  width: 100%;
  max-width: 390px;
  height: min(780px, calc(100dvh - 120px));
  min-height: 560px;
  background: #17131f;
  border: 8px solid #222;
  border-radius: 32px;
`;

const Notes = styled.div`
  flex: 1 1 420px;
  min-width: 0;
`;

const COLUMNS = [
  { title: '로블록스 맵', dataIndex: 'map', width: 150 },
  { title: '장점', dataIndex: 'good' },
  { title: '단점', dataIndex: 'bad' },
  { title: '놀이터에 넣은 것', dataIndex: 'used' },
];

const REFERENCES = [
  {
    map: 'Steal an Egg',
    good: '훔쳐서 들고 튀는 긴장감',
    bad: '다른 유저가 방해하고, 맞으면 알을 잃음',
    used: '황금알 도둑: 욕심낼수록 위험하지만 모아 둔 점수는 잃지 않음',
  },
  {
    map: '+1 Speed Keyboard Escape',
    good: '움직일 때마다 숫자가 오름',
    bad: '환생 조건을 돈으로 건너뜀',
    used: '팝업 오픈런: 한 걸음마다 속도 +1. 연타 대전: 무료 환생',
  },
  {
    map: 'Anime Pixel Legends',
    good: '캐릭터가 대신 싸워 줌',
    bad: '손댈 일이 적음',
    used: '연타 대전: 몰리가 거들지만 손 연타보다 약함',
  },
  {
    map: 'Steal a Brainrot',
    good: '웃긴 캐릭터 수집',
    bad: '도박성 뽑기라는 비판',
    used: '몰리 합치기: 뽑기 없이 합쳐서 도감 채우기. 연타 대전: 무료 부화와 확률 공개',
  },
  {
    map: '99 Nights in the Forest',
    good: '갈수록 어려워짐',
    bad: '죽으면 유료 부활 안내',
    used: '네 게임 모두 갈수록 어려워지고, 져도 바로 다시 시작',
  },
];

export default function PlaygroundPreview() {
  return (
    <div>
      <Typography.Title level={4} style={{ margin: '0 0 16px' }}>놀이터</Typography.Title>
      <Workspace>
        <Phone src="/playground" title="모리 놀이터" allow="vibrate" />
        <Notes>
          <Button icon={<ExpandOutlined />} href="/playground" target="_blank">전체 화면으로 열기</Button>
          <Typography.Paragraph type="secondary" style={{ margin: '12px 0' }}>
            상대는 모두 연습 봇이고, 기록은 이 브라우저에만 저장됩니다.
          </Typography.Paragraph>
          <Table
            size="small"
            rowKey="map"
            columns={COLUMNS}
            dataSource={REFERENCES}
            pagination={false}
            scroll={{ x: 640 }}
          />
        </Notes>
      </Workspace>
    </div>
  );
}
